import type {
  ActivityAction,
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
import { localFallbackStore } from './localFallbackStore';

const SESSION_KEY = 'unigroup_session_student_id';
const ADMIN_PIN_KEY = 'unigroup_admin_pin_session';

class BackendUnavailableError extends Error {}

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

let staticModeDetected =
  typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io');

async function fetchJsonApi<T>(url: string, init?: RequestInit): Promise<T> {
  if (staticModeDetected) {
    throw new BackendUnavailableError('Static GitHub Pages hosting.');
  }

  let res: Response;
  try {
    res = await fetch(url, init);
  } catch {
    throw new BackendUnavailableError('Backend server unreachable.');
  }

  const contentType = res.headers.get('content-type') || '';
  if (!contentType.includes('application/json')) {
    staticModeDetected = true;
    throw new BackendUnavailableError('Static hosting detected without API backend.');
  }

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error || `Request failed (${res.status})`);
  }
  return data as T;
}

async function withStaticFallback<T>(
  request: () => Promise<T>,
  fallback: () => T,
): Promise<T> {
  try {
    return await request();
  } catch (err) {
    if (err instanceof BackendUnavailableError) {
      return fallback();
    }
    throw err;
  }
}

export async function fetchPublicInfo(): Promise<PublicAppInfo> {
  return withStaticFallback(
    () => fetchJsonApi<PublicAppInfo>('./api/public'),
    () => localFallbackStore.getPublicInfo(),
  );
}

export async function loginStudentByModeApi(
  mode: LoginMode,
  value: string,
): Promise<{ student: Student; workspace: StudentWorkspace }> {
  return withStaticFallback(
    () =>
      fetchJsonApi<{ student: Student; workspace: StudentWorkspace }>('./api/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ mode, value }),
      }),
    () => localFallbackStore.loginByMode(mode, value),
  );
}

export async function fetchStudentWorkspaceApi(
  studentId: string,
): Promise<StudentWorkspace> {
  return withStaticFallback(
    () => fetchJsonApi<StudentWorkspace>(`./api/workspace/${encodeURIComponent(studentId)}`),
    () => localFallbackStore.getStudentWorkspace(studentId),
  );
}

export async function castLeaderVoteApi(
  voterId: string,
  candidateId: string,
): Promise<GroupData> {
  return withStaticFallback(
    async () => {
      const data = await fetchJsonApi<{ group: GroupData }>('./api/votes', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ voterId, candidateId }),
      });
      return data.group;
    },
    () => localFallbackStore.castVote(voterId, candidateId),
  );
}

export async function savePracticeApi(
  studentId: string,
  questionId: string,
  practice: Partial<QuestionPractice>,
): Promise<{ studentId: string; questionId: string; practice: QuestionPractice }> {
  return withStaticFallback(
    () =>
      fetchJsonApi<{ studentId: string; questionId: string; practice: QuestionPractice }>(
        './api/practice',
        {
          method: 'PUT',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ studentId, questionId, practice }),
        },
      ),
    () => localFallbackStore.savePractice(studentId, questionId, practice),
  );
}

export async function verifyAdminPinApi(pin: string): Promise<{ verified: boolean; state: AppState }> {
  return withStaticFallback(
    () =>
      fetchJsonApi<{ verified: boolean; state: AppState }>('./api/admin/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ pin }),
      }),
    () => localFallbackStore.verifyAdminPin(pin),
  );
}

export async function fetchAdminStateApi(pin: string): Promise<AppState> {
  return withStaticFallback(
    () =>
      fetchJsonApi<AppState>('./api/admin/state', {
        headers: { 'x-admin-pin': pin },
      }),
    () => localFallbackStore.getAdminState(pin),
  );
}

export async function updateAdminSettingsApi(
  pin: string,
  payload: { deadlineIso?: string; courseInfo?: CourseInfo; newPin?: string; appClosed?: boolean },
): Promise<AppState> {
  return withStaticFallback(
    () =>
      fetchJsonApi<AppState>('./api/admin/settings', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': pin,
        },
        body: JSON.stringify(payload),
      }),
    () => localFallbackStore.updateAdminSettings(pin, payload),
  );
}

export async function updateGroupQuestionsApi(
  pin: string,
  group: GroupCode,
  questions: AssignmentQuestion[],
): Promise<GroupData> {
  return withStaticFallback(
    async () => {
      const data = await fetchJsonApi<{ group: GroupData }>(`./api/admin/questions/${group}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': pin,
        },
        body: JSON.stringify({ questions }),
      });
      return data.group;
    },
    () => localFallbackStore.updateGroupQuestions(pin, group, questions),
  );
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
  return withStaticFallback(
    async () => {
      const data = await fetchJsonApi<{ group: GroupData }>(`./api/admin/leader/${group}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': pin,
        },
        body: JSON.stringify(payload),
      });
      return data.group;
    },
    () => localFallbackStore.updateGroupLeader(pin, group, payload),
  );
}

export async function updateRosterApi(
  pin: string,
  roster: Student[],
): Promise<{ roster: Student[]; groups: AppState['groups'] }> {
  return withStaticFallback(
    () =>
      fetchJsonApi<{ roster: Student[]; groups: AppState['groups'] }>('./api/admin/roster', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': pin,
        },
        body: JSON.stringify({ roster }),
      }),
    () => localFallbackStore.updateRoster(pin, roster),
  );
}

export async function trackActivityApi(
  studentId: string,
  action: ActivityAction,
  detail?: string,
): Promise<void> {
  try {
    await withStaticFallback(
      () =>
        fetchJsonApi<{ ok: boolean }>('./api/activity', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ studentId, action, detail }),
        }),
      () => {
        localFallbackStore.trackActivity(studentId, action, detail);
        return { ok: true };
      },
    );
  } catch {
    // Telemetry should never interrupt student study flow
  }
}

export async function clearAdminActivityApi(pin: string): Promise<AppState> {
  return withStaticFallback(
    () =>
      fetchJsonApi<AppState>('./api/admin/activity', {
        method: 'DELETE',
        headers: { 'x-admin-pin': pin },
      }),
    () => localFallbackStore.clearActivity(pin),
  );
}

export async function resetSeedApi(pin: string): Promise<AppState> {
  return withStaticFallback(
    () =>
      fetchJsonApi<AppState>('./api/admin/reset-seed', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-admin-pin': pin,
        },
      }),
    () => localFallbackStore.resetSeed(pin),
  );
}
