import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import { createInitialState } from './src/seed/initialState.ts';
import type {
  ActivityAction,
  ActivityEvent,
  AppState,
  AssignmentQuestion,
  GroupCode,
  LoginMode,
  QuestionPractice,
  Student,
  StudentWorkspace,
} from './src/types/unigroup.ts';
import { GROUP_CODES } from './src/types/unigroup.ts';
import {
  AUTO_LEADER_VOTE_THRESHOLD,
  isDeadlinePassed,
  isGroupLocked,
  matchStudentByMode,
  matchStudentLogin,
} from './src/utils/groupLogic.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const DATA_DIR = path.resolve(__dirname, 'data');
const DATA_FILE = path.join(DATA_DIR, 'unigroup-store.json');
const DEFAULT_ADMIN_PIN = process.env.UNIGROUP_ADMIN_PIN || '2026';

interface PersistedBundle {
  adminPin: string;
  state: AppState;
}

function loadStore(): PersistedBundle {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (fs.existsSync(DATA_FILE)) {
    try {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw) as PersistedBundle;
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
        saveStore({
          adminPin: parsed.adminPin || DEFAULT_ADMIN_PIN,
          state: parsed.state,
        });
        return {
          adminPin: parsed.adminPin || DEFAULT_ADMIN_PIN,
          state: parsed.state,
        };
      }
    } catch {
      // Fall back to fresh seed state
    }
  }
  const initial: PersistedBundle = {
    adminPin: DEFAULT_ADMIN_PIN,
    state: createInitialState(),
  };
  saveStore(initial);
  return initial;
}

function saveStore(bundle: PersistedBundle): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpPath = `${DATA_FILE}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(bundle, null, 2), 'utf-8');
  fs.renameSync(tmpPath, DATA_FILE);
}

let store = loadStore();

function requireAdminPin(req: express.Request, res: express.Response): boolean {
  const pinHeader = String(req.headers['x-admin-pin'] || '');
  if (!pinHeader || pinHeader !== store.adminPin) {
    res.status(401).json({ error: 'Invalid or missing Instructor PIN.' });
    return false;
  }
  return true;
}

const ALLOWED_CLIENT_ACTIONS: ActivityAction[] = ['questions_visit', 'election_visit'];

function recordActivity(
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

function buildStudentWorkspace(student: Student): StudentWorkspace {
  const groupMembers = store.state.roster.filter((s) => s.group === student.group);
  const groupData = store.state.groups[student.group];
  const practiceMap = store.state.practiceProgress[student.studentId] ?? {};
  return {
    courseInfo: store.state.courseInfo,
    deadlineIso: store.state.deadlineIso,
    student,
    groupMembers,
    groupData,
    practiceMap,
  };
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // Public Phase-1 endpoint: ONLY Assignment Helper overview & target deadline (zero student PII)
  app.get('/api/public', (_req, res) => {
    res.json({
      courseInfo: store.state.courseInfo,
      deadlineIso: store.state.deadlineIso,
      appClosed: Boolean(store.state.appClosed),
    });
  });

  // Private Student Login: strictly verifies ID OR Full Name and returns ONLY that student's scoped group
  app.post('/api/login', (req, res) => {
    if (store.state.appClosed) {
      res.status(403).json({ error: 'The application is currently closed.' });
      return;
    }

    const mode = req.body?.mode as LoginMode | undefined;
    const value = typeof req.body?.value === 'string' ? req.body.value : '';
    const legacyQuery = typeof req.body?.query === 'string' ? req.body.query : '';

    let student: Student | null = null;
    if (mode === 'id' || mode === 'name') {
      student = matchStudentByMode(store.state.roster, mode, value);
    } else if (legacyQuery) {
      student = matchStudentLogin(store.state.roster, legacyQuery);
    }

    if (!student) {
      const hint =
        mode === 'id'
          ? 'No matching Student ID was found. Please check your assigned ID and try again.'
          : mode === 'name'
            ? 'No matching Full Name was found. Please check your registered full name and try again.'
            : 'No matching student record found.';
      res.status(404).json({ error: hint });
      return;
    }

    if (isGroupLocked(store.state.groups[student.group])) {
      res.status(403).json({
        error: 'Access is currently closed for your group.',
      });
      return;
    }

    recordActivity(store.state, student, 'login', mode === 'name' ? 'Full Name' : 'Student ID');
    saveStore(store);

    res.json({
      student,
      workspace: buildStudentWorkspace(student),
    });
  });

  // Scoped session workspace restore for already-signed-in student
  app.get('/api/workspace/:studentId', (req, res) => {
    if (store.state.appClosed) {
      res.status(403).json({ error: 'The application is currently closed.' });
      return;
    }
    const studentId = String(req.params.studentId || '').trim().toUpperCase();
    const student = store.state.roster.find(
      (s) => s.studentId.toUpperCase() === studentId,
    );
    if (!student) {
      res.status(404).json({ error: 'Session student record not found.' });
      return;
    }
    if (isGroupLocked(store.state.groups[student.group])) {
      res.status(403).json({
        error: 'Access is currently closed for your group.',
      });
      return;
    }
    res.json(buildStudentWorkspace(student));
  });

  // Cast or change leader vote within student's group
  app.post('/api/votes', (req, res) => {
    if (store.state.appClosed) {
      res.status(403).json({ error: 'The application is currently closed.' });
      return;
    }
    const voterId = String(req.body?.voterId || '').trim().toUpperCase();
    const candidateId = String(req.body?.candidateId || '').trim().toUpperCase();

    const voter = store.state.roster.find((s) => s.studentId.toUpperCase() === voterId);
    const candidate = store.state.roster.find((s) => s.studentId.toUpperCase() === candidateId);

    if (!voter || !candidate) {
      res.status(404).json({ error: 'Voter or candidate was not found on the class roster.' });
      return;
    }

    if (voter.group !== candidate.group) {
      res.status(400).json({ error: 'Students may only vote for members within their own group.' });
      return;
    }

    const groupData = store.state.groups[voter.group];
    if (isGroupLocked(groupData)) {
      res.status(403).json({
        error: 'Access is currently closed for your group.',
      });
      return;
    }
    if (groupData.votes[voter.studentId]) {
      res.status(403).json({
        error: 'You have already voted. Each student can vote only once.',
      });
      return;
    }
    if (groupData.electionLocked || isDeadlinePassed(store.state.deadlineIso)) {
      res.status(403).json({
        error: 'Leader voting is locked because the assignment target date has passed or the election is closed.',
      });
      return;
    }

    groupData.votes[voter.studentId] = candidate.studentId;
    const candidateVotes = Object.values(groupData.votes).filter(
      (id) => id === candidate.studentId,
    ).length;
    if (candidateVotes >= AUTO_LEADER_VOTE_THRESHOLD) {
      groupData.electionLocked = true;
    }
    recordActivity(store.state, voter, 'vote_cast', candidate.fullName);
    saveStore(store);
    res.json({ group: groupData });
  });

  // Save student practice draft & self-test readiness
  app.put('/api/practice', (req, res) => {
    if (store.state.appClosed) {
      res.status(403).json({ error: 'The application is currently closed.' });
      return;
    }
    const studentId = String(req.body?.studentId || '').trim().toUpperCase();
    const questionId = String(req.body?.questionId || '').trim();
    const practice = req.body?.practice as Partial<QuestionPractice> | undefined;

    const student = store.state.roster.find((s) => s.studentId.toUpperCase() === studentId);
    if (!student) {
      res.status(404).json({ error: 'Student not found on the roster.' });
      return;
    }

    const groupData = store.state.groups[student.group];
    if (isGroupLocked(groupData)) {
      res.status(403).json({
        error: `Group ${student.group} is currently locked until further notice. Only Group A is active right now.`,
      });
      return;
    }

    const groupQuestions = groupData?.questions ?? [];
    const targetQuestion = groupQuestions.find((q) => q.id === questionId);
    if (!targetQuestion) {
      res.status(404).json({ error: 'Question not found for this group.' });
      return;
    }

    if (!store.state.practiceProgress[student.studentId]) {
      store.state.practiceProgress[student.studentId] = {};
    }

    const existing = store.state.practiceProgress[student.studentId][questionId];
    const checklistLength = targetQuestion.checklistItems.length;
    const incomingChecks = Array.isArray(practice?.checkedRubric)
      ? practice.checkedRubric.slice(0, checklistLength).map(Boolean)
      : existing?.checkedRubric ?? Array.from({ length: checklistLength }, () => false);

    while (incomingChecks.length < checklistLength) {
      incomingChecks.push(false);
    }

    const updated: QuestionPractice = {
      draftAnswer:
        typeof practice?.draftAnswer === 'string'
          ? practice.draftAnswer.slice(0, 4000)
          : existing?.draftAnswer ?? '',
      selfEvalNote:
        typeof practice?.selfEvalNote === 'string'
          ? practice.selfEvalNote.slice(0, 1500)
          : existing?.selfEvalNote ?? '',
      checkedRubric: incomingChecks,
      isReady:
        typeof practice?.isReady === 'boolean'
          ? practice.isReady
          : existing?.isReady ?? false,
      updatedAt: new Date().toISOString(),
    };

    store.state.practiceProgress[student.studentId][questionId] = updated;
    recordActivity(store.state, student, 'practice_save', questionId);
    saveStore(store);
    res.json({
      studentId: student.studentId,
      questionId,
      practice: updated,
    });
  });

  // Record page visit activity (Questions or Leader Election)
  app.post('/api/activity', (req, res) => {
    const studentId = String(req.body?.studentId || '').trim().toUpperCase();
    const action = req.body?.action as ActivityAction | undefined;
    const detail = typeof req.body?.detail === 'string' ? req.body.detail.slice(0, 120) : undefined;

    if (!action || !ALLOWED_CLIENT_ACTIONS.includes(action)) {
      res.status(400).json({ error: 'Invalid activity action.' });
      return;
    }

    const student = store.state.roster.find((s) => s.studentId.toUpperCase() === studentId);
    if (!student || isGroupLocked(store.state.groups[student.group])) {
      res.json({ ok: false });
      return;
    }

    recordActivity(store.state, student, action, detail);
    saveStore(store);
    res.json({ ok: true });
  });

  // Verify Instructor PIN
  app.post('/api/admin/verify', (req, res) => {
    const pin = String(req.body?.pin || '');
    if (pin !== store.adminPin) {
      res.status(401).json({ error: 'Incorrect Instructor PIN.' });
      return;
    }
    res.json({ verified: true, state: store.state });
  });

  // Full Admin State (PIN protected)
  app.get('/api/admin/state', (req, res) => {
    if (!requireAdminPin(req, res)) return;
    res.json(store.state);
  });

  // Update course info, deadline, appClosed, or PIN
  app.put('/api/admin/settings', (req, res) => {
    if (!requireAdminPin(req, res)) return;

    const { deadlineIso, courseInfo, newPin, appClosed } = req.body ?? {};
    if (typeof deadlineIso === 'string' && !Number.isNaN(Date.parse(deadlineIso))) {
      store.state.deadlineIso = new Date(deadlineIso).toISOString();
    }
    if (typeof appClosed === 'boolean') {
      store.state.appClosed = appClosed;
    }
    if (courseInfo && typeof courseInfo === 'object') {
      store.state.courseInfo = {
        title: String(courseInfo.title || store.state.courseInfo.title).trim(),
        assignmentTitle: String(courseInfo.assignmentTitle || store.state.courseInfo.assignmentTitle).trim(),
        instructions:
          typeof courseInfo.instructions === 'string'
            ? courseInfo.instructions.trim()
            : store.state.courseInfo.instructions,
      };
    }
    if (typeof newPin === 'string' && newPin.trim().length >= 4) {
      store.adminPin = newPin.trim();
    }
    saveStore(store);
    res.json(store.state);
  });

  // Update 4 assignment questions for a group
  app.put('/api/admin/questions/:group', (req, res) => {
    if (!requireAdminPin(req, res)) return;

    const groupCode = String(req.params.group || '').toUpperCase() as GroupCode;
    if (!GROUP_CODES.includes(groupCode)) {
      res.status(400).json({ error: 'Invalid group code.' });
      return;
    }

    const incomingQuestions = req.body?.questions as AssignmentQuestion[] | undefined;
    if (!Array.isArray(incomingQuestions) || incomingQuestions.length === 0) {
      res.status(400).json({ error: 'Questions array is required.' });
      return;
    }

    store.state.groups[groupCode].questions = incomingQuestions.slice(0, 8).map((q, idx) => ({
      id: q.id || `${groupCode}-Q${idx + 1}`,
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

    saveStore(store);
    res.json({ group: store.state.groups[groupCode] });
  });

  // Update manual leader override, election lock, or group access lock
  app.put('/api/admin/leader/:group', (req, res) => {
    if (!requireAdminPin(req, res)) return;

    const groupCode = String(req.params.group || '').toUpperCase() as GroupCode;
    if (!GROUP_CODES.includes(groupCode)) {
      res.status(400).json({ error: 'Invalid group code.' });
      return;
    }

    const { manualLeaderId, electionLocked, groupAccessLocked, resetVotes } = req.body ?? {};
    const groupData = store.state.groups[groupCode];

    if (manualLeaderId === null || manualLeaderId === '') {
      groupData.manualLeaderId = null;
    } else if (typeof manualLeaderId === 'string') {
      const existsInGroup = store.state.roster.some(
        (s) => s.group === groupCode && s.studentId.toUpperCase() === manualLeaderId.trim().toUpperCase(),
      );
      if (!existsInGroup) {
        res.status(400).json({ error: 'Selected leader is not a member of this group.' });
        return;
      }
      groupData.manualLeaderId = manualLeaderId.trim().toUpperCase();
    }

    if (typeof electionLocked === 'boolean') {
      groupData.electionLocked = electionLocked;
    }

    if (typeof groupAccessLocked === 'boolean') {
      groupData.groupAccessLocked = groupAccessLocked;
    }

    if (resetVotes === true) {
      groupData.votes = {};
      if (typeof electionLocked !== 'boolean') {
        groupData.electionLocked = false;
      }
    }

    saveStore(store);
    res.json({ group: groupData });
  });

  // Replace or update class roster
  app.put('/api/admin/roster', (req, res) => {
    if (!requireAdminPin(req, res)) return;

    const incomingRoster = req.body?.roster as Student[] | undefined;
    if (!Array.isArray(incomingRoster) || incomingRoster.length === 0) {
      res.status(400).json({ error: 'Roster array must contain at least one student.' });
      return;
    }

    const normalizedRoster: Student[] = [];
    const seenIds = new Set<string>();
    for (const row of incomingRoster) {
      const studentId = String(row.studentId || '').trim().toUpperCase();
      const fullName = String(row.fullName || '').trim().replace(/\s+/g, ' ');
      const group = String(row.group || '').trim().toUpperCase() as GroupCode;
      const batch = String(row.batch || 'B11-A').trim() || 'B11-A';

      if (!studentId || !fullName || !GROUP_CODES.includes(group) || seenIds.has(studentId)) {
        res.status(400).json({ error: `Invalid or duplicate roster row for "${studentId || fullName}".` });
        return;
      }
      seenIds.add(studentId);
      normalizedRoster.push({ studentId, fullName, group, batch });
    }

    store.state.roster = normalizedRoster;
    for (const code of GROUP_CODES) {
      const groupMemberIds = new Set(
        normalizedRoster.filter((s) => s.group === code).map((s) => s.studentId),
      );
      const groupData = store.state.groups[code];
      if (groupData.manualLeaderId && !groupMemberIds.has(groupData.manualLeaderId)) {
        groupData.manualLeaderId = null;
      }
      for (const [voterId, candidateId] of Object.entries(groupData.votes)) {
        if (!groupMemberIds.has(voterId) || !groupMemberIds.has(candidateId)) {
          delete groupData.votes[voterId];
        }
      }
    }

    saveStore(store);
    res.json({ roster: store.state.roster, groups: store.state.groups });
  });

  // Clear student activity log (PIN protected)
  app.delete('/api/admin/activity', (req, res) => {
    if (!requireAdminPin(req, res)) return;
    store.state.activityLog = [];
    saveStore(store);
    res.json(store.state);
  });

  // Reset to initial class roster & assignment seed
  app.post('/api/admin/reset-seed', (req, res) => {
    if (!requireAdminPin(req, res)) return;
    store.state = createInitialState();
    saveStore(store);
    res.json(store.state);
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  const port = Number(process.env.PORT || 3000);
  app.listen(port, '0.0.0.0', () => {
    console.log(`UniGroup Prep server listening on http://localhost:${port}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start UniGroup Prep server:', err);
  process.exit(1);
});
