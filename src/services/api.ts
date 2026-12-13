import type {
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

const SESSION_KEY = 'unigroup_session_student_id';
const ADMIN_PIN_KEY = 'unigroup_admin_pin_session';

export function getSavedStudentId(): string | null {
  try {
    return localStorage.getItem(SESSION_KEY);
  } catch {
    return null;
  }
}

export function saveStudentId(studentId: string): void {
  try {
    localStorage.setItem(SESSION_KEY, studentId);
  } catch {
    // Ignore storage issues
  }
}

export function clearStudentId(): void {
  try {
    localStorage.removeItem(SESSION_KEY);
  } catch {
    // Ignore
  }
}

export function getSavedAdminPin(): string | null {
  try {
    return sessionStorage.getItem(ADMIN_PIN_KEY);
  } catch {
    return null;
  }
}

export function saveAdminPin(pin: string): void {
  try {
    sessionStorage.setItem(ADMIN_PIN_KEY, pin);
  } catch {
    // Ignore
  }
}

export function clearAdminPin(): void {
  try {
    sessionStorage.removeItem(ADMIN_PIN_KEY);
  } catch {
    // Ignore
  }
}

async function handleJson<T>(res: Response): Promise<T> {
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

export async function fetchPublicInfo(): Promise<PublicAppInfo> {
  const res = await fetch('/api/public');
  return handleJson<PublicAppInfo>(res);
}

export async function loginStudentByModeApi(
  mode: LoginMode,
  value: string,
): Promise<{ student: Student; workspace: StudentWorkspace }> {
  const res = await fetch('/api/login', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ mode, value }),
  });
  return handleJson<{ student: Student; workspace: StudentWorkspace }>(res);
}

export async function fetchStudentWorkspaceApi(
  studentId: string,
): Promise<StudentWorkspace> {
  const res = await fetch(`/api/workspace/${encodeURIComponent(studentId)}`);
  return handleJson<StudentWorkspace>(res);
}

export async function castLeaderVoteApi(
  voterId: string,
  candidateId: string,
): Promise<GroupData> {
  const res = await fetch('/api/votes', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ voterId, candidateId }),
  });
  const data = await handleJson<{ group: GroupData }>(res);
  return data.group;
}

export async function savePracticeApi(
  studentId: string,
  questionId: string,
  practice: Partial<QuestionPractice>,
): Promise<{ studentId: string; questionId: string; practice: QuestionPractice }> {
  const res = await fetch('/api/practice', {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ studentId, questionId, practice }),
  });
  return handleJson<{ studentId: string; questionId: string; practice: QuestionPractice }>(res);
}

export async function verifyAdminPinApi(pin: string): Promise<{ verified: boolean; state: AppState }> {
  const res = await fetch('/api/admin/verify', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ pin }),
  });
  return handleJson<{ verified: boolean; state: AppState }>(res);
}

export async function fetchAdminStateApi(pin: string): Promise<AppState> {
  const res = await fetch('/api/admin/state', {
    headers: { 'x-admin-pin': pin },
  });
  return handleJson<AppState>(res);
}

export async function updateAdminSettingsApi(
  pin: string,
  payload: { deadlineIso?: string; courseInfo?: CourseInfo; newPin?: string },
): Promise<AppState> {
  const res = await fetch('/api/admin/settings', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pin': pin,
    },
    body: JSON.stringify(payload),
  });
  return handleJson<AppState>(res);
}

export async function updateGroupQuestionsApi(
  pin: string,
  group: GroupCode,
  questions: AssignmentQuestion[],
): Promise<GroupData> {
  const res = await fetch(`/api/admin/questions/${group}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pin': pin,
    },
    body: JSON.stringify({ questions }),
  });
  const data = await handleJson<{ group: GroupData }>(res);
  return data.group;
}

export async function updateGroupLeaderApi(
  pin: string,
  group: GroupCode,
  payload: {
    manualLeaderId?: string | null;
    electionLocked?: boolean;
    groupAccessLocked?: boolean;
    resetVotes?: boolean;
  },
): Promise<GroupData> {
  const res = await fetch(`/api/admin/leader/${group}`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pin': pin,
    },
    body: JSON.stringify(payload),
  });
  const data = await handleJson<{ group: GroupData }>(res);
  return data.group;
}

export async function updateRosterApi(
  pin: string,
  roster: Student[],
): Promise<{ roster: Student[]; groups: AppState['groups'] }> {
  const res = await fetch('/api/admin/roster', {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pin': pin,
    },
    body: JSON.stringify({ roster }),
  });
  return handleJson<{ roster: Student[]; groups: AppState['groups'] }>(res);
}

export async function resetSeedApi(pin: string): Promise<AppState> {
  const res = await fetch('/api/admin/reset-seed', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-admin-pin': pin,
    },
  });
  return handleJson<AppState>(res);
}
