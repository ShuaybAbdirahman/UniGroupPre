import type {
  ActivityAction,
  ActivityEvent,
  ActivityOverview,
  AssignmentQuestion,
  CountdownParts,
  ElectionSummary,
  GroupCode,
  GroupData,
  LoginMode,
  QuestionPractice,
  ReadinessSummary,
  Student,
  StudentActivityStats,
} from '../types/unigroup';
import { GROUP_CODES } from '../types/unigroup';

export const AUTO_LEADER_VOTE_THRESHOLD = 6;

export function isGroupLocked(
  groupData: Pick<GroupData, 'groupAccessLocked'> | undefined,
): boolean {
  return Boolean(groupData?.groupAccessLocked);
}

export function normalizeText(value: string): string {
  return value.trim().replace(/\s+/g, ' ').toLowerCase();
}

export function matchStudentByMode(
  roster: Student[],
  mode: LoginMode,
  rawValue: string,
): Student | null {
  const normalized = normalizeText(rawValue);
  if (!normalized) {
    return null;
  }

  if (mode === 'id') {
    return roster.find((s) => normalizeText(s.studentId) === normalized) ?? null;
  }

  return roster.find((s) => normalizeText(s.fullName) === normalized) ?? null;
}

export function matchStudentLogin(roster: Student[], rawQuery: string): Student | null {
  const normalized = normalizeText(rawQuery);
  if (!normalized) {
    return null;
  }

  const byId = roster.find((s) => normalizeText(s.studentId) === normalized);
  if (byId) {
    return byId;
  }

  const byExactName = roster.find((s) => normalizeText(s.fullName) === normalized);
  if (byExactName) {
    return byExactName;
  }

  return null;
}

export function searchRosterSuggestions(
  roster: Student[],
  rawQuery: string,
  limit = 6,
): Student[] {
  const normalized = normalizeText(rawQuery);
  if (!normalized) {
    return [];
  }

  const matches = roster.filter((student) => {
    const idMatch = normalizeText(student.studentId).includes(normalized);
    const nameMatch = normalizeText(student.fullName).includes(normalized);
    return idMatch || nameMatch;
  });

  return matches.slice(0, limit);
}

export function isDeadlinePassed(deadlineIso: string, nowMs = Date.now()): boolean {
  const targetMs = Date.parse(deadlineIso);
  if (Number.isNaN(targetMs)) {
    return false;
  }
  return nowMs >= targetMs;
}

export function formatCountdown(deadlineIso: string, nowMs = Date.now()): CountdownParts {
  const targetMs = Date.parse(deadlineIso);
  if (Number.isNaN(targetMs)) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      expired: true,
      totalSeconds: 0,
    };
  }

  const diffMs = targetMs - nowMs;
  if (diffMs <= 0) {
    return {
      days: 0,
      hours: 0,
      minutes: 0,
      seconds: 0,
      expired: true,
      totalSeconds: 0,
    };
  }

  const totalSeconds = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSeconds / 86400);
  const hours = Math.floor((totalSeconds % 86400) / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return {
    days,
    hours,
    minutes,
    seconds,
    expired: false,
    totalSeconds,
  };
}

export function computeLeaderElection(
  members: Student[],
  votes: Record<string, string>,
  manualLeaderId: string | null,
  deadlineIso: string,
  adminLocked: boolean,
  nowMs = Date.now(),
): ElectionSummary {
  const memberIds = new Set(members.map((m) => m.studentId));
  const voteCounts = new Map<string, number>();

  for (const member of members) {
    voteCounts.set(member.studentId, 0);
  }

  let totalVotesCast = 0;
  for (const [voterId, candidateId] of Object.entries(votes)) {
    if (memberIds.has(voterId) && memberIds.has(candidateId)) {
      totalVotesCast += 1;
      voteCounts.set(candidateId, (voteCounts.get(candidateId) ?? 0) + 1);
    }
  }

  let maxVotes = 0;
  for (const count of voteCounts.values()) {
    if (count > maxVotes) {
      maxVotes = count;
    }
  }

  const tiedCandidateIds =
    maxVotes > 0
      ? members
          .filter((m) => (voteCounts.get(m.studentId) ?? 0) === maxVotes)
          .map((m) => m.studentId)
      : [];

  const manualLeader =
    manualLeaderId && memberIds.has(manualLeaderId)
      ? members.find((m) => m.studentId === manualLeaderId) ?? null
      : null;

  let leader: Student | null = null;
  let leaderSource: 'admin' | 'votes' | 'none' = 'none';

  if (manualLeader) {
    leader = manualLeader;
    leaderSource = 'admin';
  } else if (tiedCandidateIds.length > 0) {
    leader = members.find((m) => m.studentId === tiedCandidateIds[0]) ?? null;
    leaderSource = 'votes';
  }

  const hasTie = !manualLeader && tiedCandidateIds.length > 1;
  const thresholdReached = !manualLeader && maxVotes >= AUTO_LEADER_VOTE_THRESHOLD;
  const isLocked =
    adminLocked || thresholdReached || isDeadlinePassed(deadlineIso, nowMs);

  const standings = [...members]
    .map((student) => {
      const count = voteCounts.get(student.studentId) ?? 0;
      const isLeader = leader?.studentId === student.studentId;
      const isTied = hasTie && tiedCandidateIds.includes(student.studentId);
      return {
        student,
        votes: count,
        isLeader,
        isTied,
      };
    })
    .sort((a, b) => {
      if (a.isLeader !== b.isLeader) {
        return a.isLeader ? -1 : 1;
      }
      if (b.votes !== a.votes) {
        return b.votes - a.votes;
      }
      return a.student.fullName.localeCompare(b.student.fullName);
    });

  return {
    totalMembers: members.length,
    totalVotesCast,
    isLocked,
    hasTie,
    tiedCandidateIds,
    leader,
    leaderSource,
    standings,
  };
}

export function computeReadinessProgress(
  questions: AssignmentQuestion[],
  studentProgress: Record<string, QuestionPractice> | undefined,
): ReadinessSummary {
  const totalQuestions = questions.length;
  if (totalQuestions === 0) {
    return {
      readyCount: 0,
      draftedCount: 0,
      totalQuestions: 0,
      percentage: 0,
    };
  }

  let readyCount = 0;
  let draftedCount = 0;

  for (const question of questions) {
    const entry = studentProgress?.[question.id];
    if (entry?.isReady) {
      readyCount += 1;
    }
    if (entry?.draftAnswer && entry.draftAnswer.trim().length > 0) {
      draftedCount += 1;
    }
  }

  const percentage = Math.round((readyCount / totalQuestions) * 100);
  return {
    readyCount,
    draftedCount,
    totalQuestions,
    percentage,
  };
}

export interface ParsedCsvResult {
  students: Student[];
  errors: string[];
}

export function parseRosterCsv(csvText: string, defaultBatch = 'B11-A'): ParsedCsvResult {
  const lines = csvText
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter((line) => line.length > 0);

  const students: Student[] = [];
  const errors: string[] = [];
  const seenIds = new Set<string>();

  lines.forEach((line, index) => {
    const parts = line.includes('\t')
      ? line.split('\t').map((p) => p.trim())
      : line.split(',').map((p) => p.trim().replace(/^"|"$/g, ''));

    // Skip header line if detected
    if (
      index === 0 &&
      parts[0]?.toLowerCase().includes('id') &&
      parts[1]?.toLowerCase().includes('name')
    ) {
      return;
    }

    if (parts.length < 3) {
      errors.push(`Line ${index + 1}: Expected at least 3 columns (studentId, fullName, group).`);
      return;
    }

    const [rawId, rawName, rawGroup, rawBatch] = parts;
    const studentId = rawId.trim().toUpperCase();
    const fullName = rawName.trim().replace(/\s+/g, ' ');
    const groupNormalized = rawGroup.trim().toUpperCase().replace(/^GROUP\s+/i, '') as GroupCode;
    const batch = rawBatch?.trim() || defaultBatch;

    if (!studentId) {
      errors.push(`Line ${index + 1}: Missing Student ID.`);
      return;
    }
    if (!fullName) {
      errors.push(`Line ${index + 1}: Missing Full Name for ${studentId}.`);
      return;
    }
    if (!GROUP_CODES.includes(groupNormalized)) {
      errors.push(`Line ${index + 1}: Invalid group "${rawGroup}" (must be A-H).`);
      return;
    }
    if (seenIds.has(studentId)) {
      errors.push(`Line ${index + 1}: Duplicate Student ID "${studentId}".`);
      return;
    }

    seenIds.add(studentId);
    students.push({
      studentId,
      fullName,
      group: groupNormalized,
      batch,
    });
  });

  return { students, errors };
}

export function exportRosterCsv(roster: Student[]): string {
  const header = 'studentId,fullName,group,batch';
  const rows = roster.map(
    (s) => `${s.studentId},"${s.fullName.replace(/"/g, '""')}",${s.group},${s.batch}`,
  );
  return [header, ...rows].join('\n');
}

export function computeActivityOverview(
  roster: Student[],
  groups: Record<GroupCode, GroupData>,
  practiceProgress: Record<string, Record<string, QuestionPractice>>,
  activityLog: ActivityEvent[] | undefined,
): ActivityOverview {
  const events = Array.isArray(activityLog) ? activityLog : [];
  const statsMap = new Map<string, StudentActivityStats>();

  for (const student of roster) {
    const groupData = groups[student.group];
    const hasVoted = Boolean(groupData?.votes?.[student.studentId]);
    const progress = practiceProgress[student.studentId] ?? {};
    const readyCount = Object.values(progress).filter((p) => p?.isReady).length;

    statsMap.set(student.studentId, {
      student,
      loginCount: 0,
      questionsVisits: 0,
      electionVisits: 0,
      practiceSaves: 0,
      hasVoted,
      readyCount,
      lastAction: null,
      lastActiveAt: null,
    });
  }

  let totalLogins = 0;
  let totalQuestionsVisits = 0;
  const uniqueLoggedInIds = new Set<string>();
  const uniqueQuestionsIds = new Set<string>();
  const uniqueElectionIds = new Set<string>();

  for (const event of events) {
    const stat = statsMap.get(event.studentId);
    if (event.action === 'login') {
      totalLogins += 1;
      uniqueLoggedInIds.add(event.studentId);
    } else if (event.action === 'questions_visit') {
      totalQuestionsVisits += 1;
      uniqueQuestionsIds.add(event.studentId);
    } else if (event.action === 'election_visit') {
      uniqueElectionIds.add(event.studentId);
    }

    if (!stat) continue;

    if (event.action === 'login') {
      stat.loginCount += 1;
    } else if (event.action === 'questions_visit') {
      stat.questionsVisits += 1;
    } else if (event.action === 'election_visit') {
      stat.electionVisits += 1;
    } else if (event.action === 'practice_save') {
      stat.practiceSaves += 1;
    } else if (event.action === 'vote_cast') {
      stat.hasVoted = true;
    }

    const currentLastMs = stat.lastActiveAt ? Date.parse(stat.lastActiveAt) : -1;
    const eventMs = Date.parse(event.timestamp);
    if (Number.isNaN(currentLastMs) || (!Number.isNaN(eventMs) && eventMs >= currentLastMs)) {
      stat.lastActiveAt = event.timestamp;
      stat.lastAction = event.action as ActivityAction;
    }
  }

  const studentStats = Array.from(statsMap.values()).sort((a, b) => {
    const aMs = a.lastActiveAt ? Date.parse(a.lastActiveAt) : -1;
    const bMs = b.lastActiveAt ? Date.parse(b.lastActiveAt) : -1;
    if (aMs !== bMs) {
      return bMs - aMs;
    }
    if (a.hasVoted !== b.hasVoted) {
      return a.hasVoted ? -1 : 1;
    }
    return a.student.fullName.localeCompare(b.student.fullName);
  });

  const recentEvents = [...events]
    .sort((a, b) => Date.parse(b.timestamp) - Date.parse(a.timestamp))
    .slice(0, 100);

  return {
    uniqueUsersLoggedIn: uniqueLoggedInIds.size,
    totalLogins,
    uniqueQuestionsVisitors: uniqueQuestionsIds.size,
    totalQuestionsVisits,
    uniqueElectionVisitors: uniqueElectionIds.size,
    totalEvents: events.length,
    studentStats,
    recentEvents,
  };
}
