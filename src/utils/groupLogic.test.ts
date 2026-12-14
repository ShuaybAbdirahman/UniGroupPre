import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeActivityOverview,
  computeLeaderElection,
  computeReadinessProgress,
  exportRosterCsv,
  formatCountdown,
  isDeadlinePassed,
  isGroupLocked,
  matchStudentByMode,
  matchStudentLogin,
  parseRosterCsv,
  searchRosterSuggestions,
} from './groupLogic';
import { createInitialState } from '../seed/initialState';
import { GROUP_CODES } from '../types/unigroup';
import type { ActivityEvent, AssignmentQuestion, GroupCode, GroupData, Student } from '../types/unigroup';

const sampleRoster: Student[] = [
  { studentId: 'B00021236', fullName: 'Cabduqaadir Yaxye Cabdullaahi', group: 'A', batch: 'B11-A' },
  { studentId: 'B00021235', fullName: 'Sakariye Abukar Ciise', group: 'A', batch: 'B11-A' },
  { studentId: 'B00021234', fullName: 'Maxamed Xasan Ibraahim', group: 'A', batch: 'B11-A' },
  { studentId: 'B00021226', fullName: 'Axmed Cismaan Maxamed Kaarshee', group: 'B', batch: 'B11-A' },
];

test('matchStudentByMode enforces strict ID-only or Name-only login', () => {
  assert.equal(matchStudentByMode(sampleRoster, 'id', 'b00021236')?.studentId, 'B00021236');
  assert.equal(matchStudentByMode(sampleRoster, 'id', 'Sakariye Abukar Ciise'), null);
  assert.equal(matchStudentByMode(sampleRoster, 'name', '  sakariye   abukar ciise ')?.studentId, 'B00021235');
  assert.equal(matchStudentByMode(sampleRoster, 'name', 'B00021235'), null);
});

test('matchStudentLogin matches by studentId or fullName case-insensitively', () => {
  assert.equal(matchStudentLogin(sampleRoster, 'b00021236')?.fullName, 'Cabduqaadir Yaxye Cabdullaahi');
  assert.equal(matchStudentLogin(sampleRoster, '  sakariye   abukar ciise '), sampleRoster[1]);
  assert.equal(matchStudentLogin(sampleRoster, 'unknown'), null);
  assert.equal(matchStudentLogin(sampleRoster, '   '), null);
});

test('searchRosterSuggestions returns partial matches bounded by limit', () => {
  const results = searchRosterSuggestions(sampleRoster, 'maxamed', 2);
  assert.equal(results.length, 2);
  assert.equal(searchRosterSuggestions(sampleRoster, '').length, 0);
});

test('formatCountdown and isDeadlinePassed handle future and past timestamps', () => {
  const now = Date.UTC(2026, 11, 13, 12, 0, 0);
  const future = new Date(now + 2 * 86400_000 + 3 * 3600_000 + 15 * 60_000 + 42_000).toISOString();
  const countdown = formatCountdown(future, now);

  assert.equal(countdown.expired, false);
  assert.equal(countdown.days, 2);
  assert.equal(countdown.hours, 3);
  assert.equal(countdown.minutes, 15);
  assert.equal(countdown.seconds, 42);
  assert.equal(isDeadlinePassed(future, now), false);

  const past = new Date(now - 5000).toISOString();
  assert.equal(formatCountdown(past, now).expired, true);
  assert.equal(isDeadlinePassed(past, now), true);
});

test('computeLeaderElection tallies votes, handles ties, manual override, and deadline lock', () => {
  const groupA = sampleRoster.filter((s) => s.group === 'A');
  const future = new Date(Date.now() + 86400_000).toISOString();
  const past = new Date(Date.now() - 86400_000).toISOString();

  // Clear leader by votes
  const res1 = computeLeaderElection(
    groupA,
    { B00021236: 'B00021235', B00021234: 'B00021235' },
    null,
    future,
    false,
  );
  assert.equal(res1.leader?.studentId, 'B00021235');
  assert.equal(res1.leaderSource, 'votes');
  assert.equal(res1.hasTie, false);
  assert.equal(res1.totalVotesCast, 2);
  assert.equal(res1.isLocked, false);

  // Tie detection
  const resTie = computeLeaderElection(
    groupA,
    { B00021236: 'B00021235', B00021235: 'B00021234' },
    null,
    future,
    false,
  );
  assert.equal(resTie.hasTie, true);
  assert.equal(resTie.tiedCandidateIds.length, 2);

  // Admin override breaks tie and deadline locks voting
  const resOverride = computeLeaderElection(
    groupA,
    { B00021236: 'B00021235', B00021235: 'B00021234' },
    'B00021236',
    past,
    false,
  );
  assert.equal(resOverride.leader?.studentId, 'B00021236');
  assert.equal(resOverride.leaderSource, 'admin');
  assert.equal(resOverride.hasTie, false);
  assert.equal(resOverride.isLocked, true);
});

test('computeReadinessProgress calculates practiced and ready percentages', () => {
  const questions: AssignmentQuestion[] = [
    { id: 'q1', number: 1, prompt: 'Q1', rubricPrompt: 'R1', checklistItems: ['a'] },
    { id: 'q2', number: 2, prompt: 'Q2', rubricPrompt: 'R2', checklistItems: ['a'] },
    { id: 'q3', number: 3, prompt: 'Q3', rubricPrompt: 'R3', checklistItems: ['a'] },
    { id: 'q4', number: 4, prompt: 'Q4', rubricPrompt: 'R4', checklistItems: ['a'] },
  ];
  const progress = computeReadinessProgress(questions, {
    q1: { draftAnswer: 'A computer is...', selfEvalNote: '', checkedRubric: [true], isReady: true, updatedAt: '' },
    q2: { draftAnswer: 'Internet is...', selfEvalNote: '', checkedRubric: [false], isReady: false, updatedAt: '' },
    q3: { draftAnswer: 'Laptop...', selfEvalNote: '', checkedRubric: [true], isReady: true, updatedAt: '' },
  });
  assert.equal(progress.readyCount, 2);
  assert.equal(progress.draftedCount, 3);
  assert.equal(progress.totalQuestions, 4);
  assert.equal(progress.percentage, 50);
});

test('parseRosterCsv parses valid rows and reports errors cleanly', () => {
  const csv = [
    'studentId,fullName,group,batch',
    'B00021236,Cabduqaadir Yaxye Cabdullaahi,A,B11-A',
    'B00021226,Axmed Cismaan Maxamed Kaarshee,Group B,B11-A',
    'B00021236,Duplicate ID,C,B11-A',
    'B00099999,Invalid Group,Z,B11-A',
  ].join('\n');

  const parsed = parseRosterCsv(csv);
  assert.equal(parsed.students.length, 2);
  assert.equal(parsed.students[1].group, 'B');
  assert.equal(parsed.errors.length, 2);

  const exported = exportRosterCsv(parsed.students);
  assert.match(exported, /B00021236,"Cabduqaadir Yaxye Cabdullaahi",A,B11-A/);
});

test('isGroupLocked keeps Group A active and locks Groups B-H by policy', () => {
  assert.equal(isGroupLocked({ groupAccessLocked: false }), false);
  assert.equal(isGroupLocked({ groupAccessLocked: true }), true);
  assert.equal(isGroupLocked(undefined), false);
});

test('computeLeaderElection automatically elects leader and locks voting at 6 votes', () => {
  const tenMembers: Student[] = Array.from({ length: 10 }, (_, idx) => ({
    studentId: `B0002123${idx}`,
    fullName: `Student ${idx}`,
    group: 'A',
    batch: 'B11-A',
  }));
  const future = new Date(Date.now() + 86400_000).toISOString();

  // 5 votes: leading, still open
  const votes5: Record<string, string> = {};
  for (let i = 0; i < 5; i++) {
    votes5[tenMembers[i].studentId] = tenMembers[0].studentId;
  }
  const at5 = computeLeaderElection(tenMembers, votes5, null, future, false);
  assert.equal(at5.leader?.studentId, tenMembers[0].studentId);
  assert.equal(at5.isLocked, false);

  // 6 votes: automatic leader and locked
  const votes6: Record<string, string> = {
    ...votes5,
    [tenMembers[5].studentId]: tenMembers[0].studentId,
  };
  const at6 = computeLeaderElection(tenMembers, votes6, null, future, false);
  assert.equal(at6.leader?.studentId, tenMembers[0].studentId);
  assert.equal(at6.leaderSource, 'votes');
  assert.equal(at6.hasTie, false);
  assert.equal(at6.isLocked, true);
});

test('computeActivityOverview tallies unique users, questions visits, and sorts active students first', () => {
  const groups = {
    A: { code: 'A', questions: [], votes: { B00021236: 'B00021235' }, manualLeaderId: null, electionLocked: false, groupAccessLocked: false },
    B: { code: 'B', questions: [], votes: {}, manualLeaderId: null, electionLocked: false, groupAccessLocked: true },
  } as unknown as Record<GroupCode, GroupData>;

  const events: ActivityEvent[] = [
    { id: '1', studentId: 'B00021236', fullName: 'Cabduqaadir Yaxye Cabdullaahi', group: 'A', action: 'login', timestamp: '2026-12-13T10:00:00.000Z' },
    { id: '2', studentId: 'B00021236', fullName: 'Cabduqaadir Yaxye Cabdullaahi', group: 'A', action: 'questions_visit', timestamp: '2026-12-13T10:01:00.000Z' },
    { id: '3', studentId: 'B00021235', fullName: 'Sakariye Abukar Ciise', group: 'A', action: 'login', timestamp: '2026-12-13T10:05:00.000Z' },
    { id: '4', studentId: 'B00021235', fullName: 'Sakariye Abukar Ciise', group: 'A', action: 'election_visit', timestamp: '2026-12-13T10:06:00.000Z' },
    { id: '5', studentId: 'B00021236', fullName: 'Cabduqaadir Yaxye Cabdullaahi', group: 'A', action: 'questions_visit', timestamp: '2026-12-13T10:02:00.000Z' },
  ];

  const overview = computeActivityOverview(
    sampleRoster,
    groups,
    { B00021236: { 'A-Q1': { draftAnswer: 'ans', selfEvalNote: '', checkedRubric: [true], isReady: true, updatedAt: '' } } },
    events,
  );

  assert.equal(overview.uniqueUsersLoggedIn, 2);
  assert.equal(overview.totalLogins, 2);
  assert.equal(overview.uniqueQuestionsVisitors, 1);
  assert.equal(overview.totalQuestionsVisits, 2);
  assert.equal(overview.uniqueElectionVisitors, 1);
  assert.equal(overview.totalEvents, 5);
  assert.equal(overview.studentStats[0].student.studentId, 'B00021235');
  assert.equal(overview.studentStats[1].student.studentId, 'B00021236');
  assert.equal(overview.studentStats[1].readyCount, 1);
  assert.equal(overview.studentStats[1].hasVoted, true);
  assert.equal(overview.recentEvents[0].id, '4');
});

test('createInitialState closes app, locks all groups A-H, and has zero copyrighted modelAnswer entries', () => {
  const initial = createInitialState();
  assert.equal(initial.appClosed, true);
  for (const code of GROUP_CODES) {
    assert.equal(initial.groups[code].groupAccessLocked, true);
    assert.equal(initial.groups[code].electionLocked, true);
    for (const q of initial.groups[code].questions) {
      assert.equal(q.modelAnswer, undefined);
      assert.equal(q.rubricPrompt, 'Write your own answer.');
    }
  }
});



