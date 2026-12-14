import { createInitialState } from '../seed/initialState';
import type {
  ActivityAction,
  ActivityEvent,
  AppState,
  AssignmentQuestion,
  CourseInfo,
  GroupCode,
  GroupData,
  LoginMode,
  PublicAppInfo,
  QuestionPractice,
  Student,
  StudentWorkspace,
} from '../types/unigroup';
import { GROUP_CODES } from '../types/unigroup';
import {
  AUTO_LEADER_VOTE_THRESHOLD,
  isDeadlinePassed,
  isGroupLocked,
  matchStudentByMode,
} from '../utils/groupLogic';

const STATIC_BUNDLE_KEY = 'unigroup_static_bundle_v1';
const DEFAULT_ADMIN_PIN = '2026';

interface StaticBundle {
  adminPin: string;
  state: AppState;
}

function loadStaticBundle(): StaticBundle {
  try {
    const raw = localStorage.getItem(STATIC_BUNDLE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as StaticBundle;
      if (parsed && parsed.state && parsed.state.groups && Array.isArray(parsed.state.roster)) {
        const seed = createInitialState();
        for (const code of GROUP_CODES) {
          const existingGroup = parsed.state.groups[code];
          const seedGroup = seed.groups[code];
          if (!existingGroup) {
            parsed.state.groups[code] = seedGroup;
          } else {
            if (typeof existingGroup.groupAccessLocked !== 'boolean') {
              existingGroup.groupAccessLocked = seedGroup.groupAccessLocked;
            }
            existingGroup.questions = existingGroup.questions.map((q, idx) => {
              const seedQ = seedGroup.questions[idx];
              const { modelAnswer: _removedModelAnswer, ...cleanQuestion } = q;
              void _removedModelAnswer;
              return {
                ...cleanQuestion,
                ...(seedQ
                  ? {
                      rubricPrompt: seedQ.rubricPrompt,
                      checklistItems: seedQ.checklistItems,
                    }
                  : {}),
              };
            });
          }
        }
        if (typeof parsed.state.appClosed !== 'boolean') {
          parsed.state.appClosed = true;
          for (const code of GROUP_CODES) {
            parsed.state.groups[code].groupAccessLocked = true;
            parsed.state.groups[code].electionLocked = true;
          }
        }
        if (!Array.isArray(parsed.state.activityLog)) {
          parsed.state.activityLog = [];
        }
        const migrated: StaticBundle = {
          adminPin: parsed.adminPin || DEFAULT_ADMIN_PIN,
          state: parsed.state,
        };
        saveStaticBundle(migrated);
        return migrated;
      }
    }
  } catch {
    // Ignore storage read issues and fall back to fresh seed state
  }

  const initial: StaticBundle = {
    adminPin: DEFAULT_ADMIN_PIN,
    state: createInitialState(),
  };
  saveStaticBundle(initial);
  return initial;
}

function saveStaticBundle(bundle: StaticBundle): void {
  try {
    localStorage.setItem(STATIC_BUNDLE_KEY, JSON.stringify(bundle));
  } catch {
    // Ignore storage quota errors
  }
}

function assertAdminPin(bundle: StaticBundle, pin: string): void {
  if (!pin || pin !== bundle.adminPin) {
    throw new Error('Invalid or missing Instructor PIN.');
  }
}

function buildWorkspace(state: AppState, student: Student): StudentWorkspace {
  const groupMembers = state.roster.filter((s) => s.group === student.group);
  const groupData = state.groups[student.group];
  const practiceMap = state.practiceProgress[student.studentId] ?? {};
  return {
    courseInfo: state.courseInfo,
    deadlineIso: state.deadlineIso,
    student,
    groupMembers,
    groupData,
    practiceMap,
  };
}

function recordStaticActivity(
  state: AppState,
  student: Student,
  action: ActivityAction,
  detail?: string,
): void {
  if (!Array.isArray(state.activityLog)) {
    state.activityLog = [];
  }
  const event: ActivityEvent = {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    studentId: student.studentId,
    fullName: student.fullName,
    group: student.group,
    action,
    ...(detail ? { detail } : {}),
    timestamp: new Date().toISOString(),
  };
  state.activityLog.push(event);
  if (state.activityLog.length > 500) {
    state.activityLog = state.activityLog.slice(-500);
  }
}

export const localFallbackStore = {
  getPublicInfo(): PublicAppInfo {
    const bundle = loadStaticBundle();
    return {
      courseInfo: bundle.state.courseInfo,
      deadlineIso: bundle.state.deadlineIso,
      appClosed: Boolean(bundle.state.appClosed),
    };
  },

  loginByMode(mode: LoginMode, value: string): { student: Student; workspace: StudentWorkspace } {
    const bundle = loadStaticBundle();
    if (bundle.state.appClosed) {
      throw new Error('The application is currently closed.');
    }
    const student = matchStudentByMode(bundle.state.roster, mode, value);
    if (!student) {
      throw new Error(
        mode === 'id'
          ? 'No matching Student ID was found. Please check your assigned ID and try again.'
          : 'No matching Full Name was found. Please check your registered full name and try again.',
      );
    }
    if (isGroupLocked(bundle.state.groups[student.group])) {
      throw new Error('Access is currently closed for your group.');
    }
    recordStaticActivity(bundle.state, student, 'login', mode === 'name' ? 'Full Name' : 'Student ID');
    saveStaticBundle(bundle);
    return {
      student,
      workspace: buildWorkspace(bundle.state, student),
    };
  },

  getStudentWorkspace(studentId: string): StudentWorkspace {
    const bundle = loadStaticBundle();
    if (bundle.state.appClosed) {
      throw new Error('The application is currently closed.');
    }
    const normalizedId = studentId.trim().toUpperCase();
    const student = bundle.state.roster.find((s) => s.studentId.toUpperCase() === normalizedId);
    if (!student) {
      throw new Error('Session student record not found.');
    }
    if (isGroupLocked(bundle.state.groups[student.group])) {
      throw new Error('Access is currently closed for your group.');
    }
    return buildWorkspace(bundle.state, student);
  },

  castVote(voterIdRaw: string, candidateIdRaw: string): GroupData {
    const bundle = loadStaticBundle();
    if (bundle.state.appClosed) {
      throw new Error('The application is currently closed.');
    }
    const voterId = voterIdRaw.trim().toUpperCase();
    const candidateId = candidateIdRaw.trim().toUpperCase();
    const voter = bundle.state.roster.find((s) => s.studentId.toUpperCase() === voterId);
    const candidate = bundle.state.roster.find((s) => s.studentId.toUpperCase() === candidateId);

    if (!voter || !candidate) {
      throw new Error('Voter or candidate was not found on the class roster.');
    }
    if (voter.group !== candidate.group) {
      throw new Error('Students may only vote for members within their own group.');
    }

    const groupData = bundle.state.groups[voter.group];
    if (isGroupLocked(groupData)) {
      throw new Error('Access is currently closed for your group.');
    }
    if (groupData.votes[voter.studentId]) {
      throw new Error('You have already voted. Each student can vote only once.');
    }
    if (groupData.electionLocked || isDeadlinePassed(bundle.state.deadlineIso)) {
      throw new Error(
        'Leader voting is locked because the assignment target date has passed or the election is closed.',
      );
    }

    groupData.votes[voter.studentId] = candidate.studentId;
    const candidateVotes = Object.values(groupData.votes).filter(
      (id) => id === candidate.studentId,
    ).length;
    if (candidateVotes >= AUTO_LEADER_VOTE_THRESHOLD) {
      groupData.electionLocked = true;
    }

    recordStaticActivity(bundle.state, voter, 'vote_cast', candidate.fullName);
    saveStaticBundle(bundle);
    return groupData;
  },

  savePractice(
    studentIdRaw: string,
    questionId: string,
    practice: Partial<QuestionPractice>,
  ): { studentId: string; questionId: string; practice: QuestionPractice } {
    const bundle = loadStaticBundle();
    if (bundle.state.appClosed) {
      throw new Error('The application is currently closed.');
    }
    const studentId = studentIdRaw.trim().toUpperCase();
    const student = bundle.state.roster.find((s) => s.studentId.toUpperCase() === studentId);
    if (!student) {
      throw new Error('Student not found on the roster.');
    }

    const groupData = bundle.state.groups[student.group];
    if (isGroupLocked(groupData)) {
      throw new Error('Access is currently closed for your group.');
    }

    const targetQuestion = groupData?.questions.find((q) => q.id === questionId);
    if (!targetQuestion) {
      throw new Error('Question not found for this group.');
    }

    if (!bundle.state.practiceProgress[student.studentId]) {
      bundle.state.practiceProgress[student.studentId] = {};
    }

    const existing = bundle.state.practiceProgress[student.studentId][questionId];
    const checklistLength = targetQuestion.checklistItems.length;
    const incomingChecks = Array.isArray(practice.checkedRubric)
      ? practice.checkedRubric.slice(0, checklistLength).map(Boolean)
      : existing?.checkedRubric ?? Array.from({ length: checklistLength }, () => false);
    while (incomingChecks.length < checklistLength) {
      incomingChecks.push(false);
    }

    const updated: QuestionPractice = {
      draftAnswer:
        typeof practice.draftAnswer === 'string'
          ? practice.draftAnswer.slice(0, 4000)
          : existing?.draftAnswer ?? '',
      selfEvalNote:
        typeof practice.selfEvalNote === 'string'
          ? practice.selfEvalNote.slice(0, 1500)
          : existing?.selfEvalNote ?? '',
      checkedRubric: incomingChecks,
      isReady:
        typeof practice.isReady === 'boolean'
          ? practice.isReady
          : existing?.isReady ?? false,
      updatedAt: new Date().toISOString(),
    };

    bundle.state.practiceProgress[student.studentId][questionId] = updated;
    recordStaticActivity(bundle.state, student, 'practice_save', questionId);
    saveStaticBundle(bundle);
    return {
      studentId: student.studentId,
      questionId,
      practice: updated,
    };
  },

  trackActivity(studentIdRaw: string, action: ActivityAction, detail?: string): void {
    if (action !== 'questions_visit' && action !== 'election_visit') return;
    const bundle = loadStaticBundle();
    const studentId = studentIdRaw.trim().toUpperCase();
    const student = bundle.state.roster.find((s) => s.studentId.toUpperCase() === studentId);
    if (!student || isGroupLocked(bundle.state.groups[student.group])) return;
    recordStaticActivity(bundle.state, student, action, detail);
    saveStaticBundle(bundle);
  },

  verifyAdminPin(pin: string): { verified: boolean; state: AppState } {
    const bundle = loadStaticBundle();
    if (pin !== bundle.adminPin) {
      throw new Error('Incorrect Instructor PIN.');
    }
    return { verified: true, state: bundle.state };
  },

  getAdminState(pin: string): AppState {
    const bundle = loadStaticBundle();
    assertAdminPin(bundle, pin);
    return bundle.state;
  },

  updateAdminSettings(
    pin: string,
    payload: { deadlineIso?: string; courseInfo?: CourseInfo; newPin?: string; appClosed?: boolean },
  ): AppState {
    const bundle = loadStaticBundle();
    assertAdminPin(bundle, pin);
    if (payload.deadlineIso && !Number.isNaN(Date.parse(payload.deadlineIso))) {
      bundle.state.deadlineIso = new Date(payload.deadlineIso).toISOString();
    }
    if (typeof payload.appClosed === 'boolean') {
      bundle.state.appClosed = payload.appClosed;
    }
    if (payload.courseInfo) {
      bundle.state.courseInfo = {
        title: String(payload.courseInfo.title || bundle.state.courseInfo.title).trim(),
        assignmentTitle: String(
          payload.courseInfo.assignmentTitle || bundle.state.courseInfo.assignmentTitle,
        ).trim(),
        instructions:
          typeof payload.courseInfo.instructions === 'string'
            ? payload.courseInfo.instructions.trim()
            : bundle.state.courseInfo.instructions,
      };
    }
    if (payload.newPin && payload.newPin.trim().length >= 4) {
      bundle.adminPin = payload.newPin.trim();
    }
    saveStaticBundle(bundle);
    return bundle.state;
  },

  updateGroupQuestions(
    pin: string,
    group: GroupCode,
    questions: AssignmentQuestion[],
  ): GroupData {
    const bundle = loadStaticBundle();
    assertAdminPin(bundle, pin);
    bundle.state.groups[group].questions = questions.slice(0, 8).map((q, idx) => ({
      id: q.id || `${group}-Q${idx + 1}`,
      number: idx + 1,
      prompt: String(q.prompt || '').trim() || `Question ${idx + 1}`,
      rubricPrompt: String(q.rubricPrompt || '').trim(),
      checklistItems: Array.isArray(q.checklistItems)
        ? q.checklistItems.map((c) => String(c).trim()).filter(Boolean)
        : ['Clear definition', 'Concrete example'],
      ...(typeof q.modelAnswer === 'string' && q.modelAnswer.trim()
        ? { modelAnswer: q.modelAnswer.trim() }
        : {}),
    }));
    saveStaticBundle(bundle);
    return bundle.state.groups[group];
  },

  updateGroupLeader(
    pin: string,
    group: GroupCode,
    payload: {
      manualLeaderId?: string | null;
      electionLocked?: boolean;
      groupAccessLocked?: boolean;
      resetVotes?: boolean;
    },
  ): GroupData {
    const bundle = loadStaticBundle();
    assertAdminPin(bundle, pin);
    const groupData = bundle.state.groups[group];

    if (payload.manualLeaderId === null || payload.manualLeaderId === '') {
      groupData.manualLeaderId = null;
    } else if (typeof payload.manualLeaderId === 'string') {
      const targetId = payload.manualLeaderId.trim().toUpperCase();
      const existsInGroup = bundle.state.roster.some(
        (s) => s.group === group && s.studentId.toUpperCase() === targetId,
      );
      if (!existsInGroup) {
        throw new Error('Selected leader is not a member of this group.');
      }
      groupData.manualLeaderId = targetId;
    }

    if (typeof payload.electionLocked === 'boolean') {
      groupData.electionLocked = payload.electionLocked;
    }
    if (typeof payload.groupAccessLocked === 'boolean') {
      groupData.groupAccessLocked = payload.groupAccessLocked;
    }
    if (payload.resetVotes === true) {
      groupData.votes = {};
      if (typeof payload.electionLocked !== 'boolean') {
        groupData.electionLocked = false;
      }
    }

    saveStaticBundle(bundle);
    return groupData;
  },

  updateRoster(
    pin: string,
    roster: Student[],
  ): { roster: Student[]; groups: AppState['groups'] } {
    const bundle = loadStaticBundle();
    assertAdminPin(bundle, pin);

    const normalizedRoster: Student[] = [];
    const seenIds = new Set<string>();
    for (const row of roster) {
      const studentId = String(row.studentId || '').trim().toUpperCase();
      const fullName = String(row.fullName || '').trim().replace(/\s+/g, ' ');
      const group = String(row.group || '').trim().toUpperCase() as GroupCode;
      const batch = String(row.batch || 'B11-A').trim() || 'B11-A';
      if (!studentId || !fullName || !GROUP_CODES.includes(group) || seenIds.has(studentId)) {
        throw new Error(`Invalid or duplicate roster row for "${studentId || fullName}".`);
      }
      seenIds.add(studentId);
      normalizedRoster.push({ studentId, fullName, group, batch });
    }

    bundle.state.roster = normalizedRoster;
    for (const code of GROUP_CODES) {
      const memberIds = new Set(
        normalizedRoster.filter((s) => s.group === code).map((s) => s.studentId),
      );
      const groupData = bundle.state.groups[code];
      if (groupData.manualLeaderId && !memberIds.has(groupData.manualLeaderId)) {
        groupData.manualLeaderId = null;
      }
      for (const [voterId, candidateId] of Object.entries(groupData.votes)) {
        if (!memberIds.has(voterId) || !memberIds.has(candidateId)) {
          delete groupData.votes[voterId];
        }
      }
    }

    saveStaticBundle(bundle);
    return { roster: bundle.state.roster, groups: bundle.state.groups };
  },

  clearActivity(pin: string): AppState {
    const bundle = loadStaticBundle();
    assertAdminPin(bundle, pin);
    bundle.state.activityLog = [];
    saveStaticBundle(bundle);
    return bundle.state;
  },

  resetSeed(pin: string): AppState {
    const bundle = loadStaticBundle();
    assertAdminPin(bundle, pin);
    bundle.state = createInitialState();
    saveStaticBundle(bundle);
    return bundle.state;
  },
};
