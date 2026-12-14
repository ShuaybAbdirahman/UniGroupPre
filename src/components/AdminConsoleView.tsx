import {
  Activity,
  ArrowLeft,
  BookOpenCheck,
  CalendarClock,
  CheckCircle2,
  Download,
  FileUp,
  KeyRound,
  Lock,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Trash2,
  Unlock,
  Users,
  Vote,
} from 'lucide-react';
import { useEffect, useMemo, useState } from 'react';
import {
  clearAdminActivityApi,
  clearAdminPin,
  fetchAdminStateApi,
  resetSeedApi,
  updateAdminSettingsApi,
  updateGroupLeaderApi,
  updateGroupQuestionsApi,
  updateRosterApi,
  verifyAdminPinApi,
} from '../services/api';
import type {
  ActivityAction,
  AppState,
  AssignmentQuestion,
  GroupCode,
  Student,
} from '../types/unigroup';
import { GROUP_CODES } from '../types/unigroup';
import {
  computeActivityOverview,
  computeLeaderElection,
  exportRosterCsv,
  parseRosterCsv,
} from '../utils/groupLogic';

interface AdminConsoleViewProps {
  onWorkspaceRefresh: () => Promise<void>;
  onExitAdmin: () => void;
}

type AdminTab = 'activity' | 'deadline' | 'questions' | 'roster';

function formatActionLabel(action: ActivityAction): string {
  switch (action) {
    case 'login':
      return 'Signed In';
    case 'questions_visit':
      return 'Opened Questions';
    case 'election_visit':
      return 'Opened Voting';
    case 'vote_cast':
      return 'Cast Vote';
    case 'practice_save':
      return 'Saved Practice';
  }
}

function formatShortTime(iso: string | null): string {
  if (!iso) return 'Never';
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Never';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function toLocalDateTimeInput(isoString: string): string {
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) {
    return '';
  }
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(
    date.getDate(),
  )}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function AdminConsoleView({
  onWorkspaceRefresh,
  onExitAdmin,
}: AdminConsoleViewProps) {
  const [adminPin, setAdminPin] = useState<string | null>(null);
  const [adminState, setAdminState] = useState<AppState | null>(null);
  const [loadingAdminState, setLoadingAdminState] = useState(false);

  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState<string | null>(null);
  const [verifying, setVerifying] = useState(false);

  const [activeTab, setActiveTab] = useState<AdminTab>('activity');
  const [activityFilterGroup, setActivityFilterGroup] = useState<'ALL' | GroupCode>('A');
  const [activityOnlyActive, setActivityOnlyActive] = useState(false);
  const [confirmClearActivity, setConfirmClearActivity] = useState(false);
  const [refreshingActivity, setRefreshingActivity] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [courseTitle, setCourseTitle] = useState('');
  const [assignmentTitle, setAssignmentTitle] = useState('');
  const [instructions, setInstructions] = useState('');
  const [deadlineLocal, setDeadlineLocal] = useState('');
  const [appClosed, setAppClosed] = useState(true);
  const [newPin, setNewPin] = useState('');

  const [selectedQuestionGroup, setSelectedQuestionGroup] = useState<GroupCode>('A');
  const [editingQuestions, setEditingQuestions] = useState<AssignmentQuestion[]>([]);

  const [rosterFilterGroup, setRosterFilterGroup] = useState<'ALL' | GroupCode>('ALL');
  const [rosterSearch, setRosterSearch] = useState('');
  const [newStudentId, setNewStudentId] = useState('');
  const [newStudentName, setNewStudentName] = useState('');
  const [newStudentGroup, setNewStudentGroup] = useState<GroupCode>('A');
  const [newStudentBatch, setNewStudentBatch] = useState('B11-A');
  const [csvText, setCsvText] = useState('');
  const [confirmReset, setConfirmReset] = useState(false);

  function hydrateFormsFromState(next: AppState) {
    setAdminState(next);
    setCourseTitle(next.courseInfo.title);
    setAssignmentTitle(next.courseInfo.assignmentTitle);
    setInstructions(next.courseInfo.instructions);
    setDeadlineLocal(toLocalDateTimeInput(next.deadlineIso));
    setAppClosed(Boolean(next.appClosed));
    setEditingQuestions(
      next.groups[selectedQuestionGroup].questions.map((q) => ({ ...q })),
    );
  }

  useEffect(() => {
    clearAdminPin();
    return () => {
      clearAdminPin();
    };
  }, []);

  useEffect(() => {
    if (!adminPin) return;
    setLoadingAdminState(true);
    fetchAdminStateApi(adminPin)
      .then((state) => {
        hydrateFormsFromState(state);
      })
      .catch(() => {
        clearAdminPin();
        setAdminPin(null);
      })
      .finally(() => {
        setLoadingAdminState(false);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [adminPin]);

  const filteredRoster = useMemo(() => {
    if (!adminState) return [];
    const q = rosterSearch.trim().toLowerCase();
    return adminState.roster.filter((s) => {
      if (rosterFilterGroup !== 'ALL' && s.group !== rosterFilterGroup) {
        return false;
      }
      if (!q) return true;
      return (
        s.studentId.toLowerCase().includes(q) ||
        s.fullName.toLowerCase().includes(q)
      );
    });
  }, [adminState, rosterFilterGroup, rosterSearch]);

  const activityOverview = useMemo(() => {
    if (!adminState) return null;
    return computeActivityOverview(
      adminState.roster,
      adminState.groups,
      adminState.practiceProgress,
      adminState.activityLog,
    );
  }, [adminState]);

  const filteredActivityStats = useMemo(() => {
    if (!activityOverview) return [];
    return activityOverview.studentStats.filter((item) => {
      if (activityFilterGroup !== 'ALL' && item.student.group !== activityFilterGroup) {
        return false;
      }
      if (activityOnlyActive && !item.lastActiveAt && !item.hasVoted && item.readyCount === 0) {
        return false;
      }
      return true;
    });
  }, [activityOverview, activityFilterGroup, activityOnlyActive]);

  function notify(msg: string) {
    setErrorMessage(null);
    setStatusMessage(msg);
    window.setTimeout(() => setStatusMessage(null), 3500);
  }

  function notifyError(err: unknown) {
    setStatusMessage(null);
    setErrorMessage(err instanceof Error ? err.message : 'Operation failed.');
  }

  async function handleUnlock(e: React.FormEvent) {
    e.preventDefault();
    setPinError(null);
    setVerifying(true);
    try {
      const res = await verifyAdminPinApi(pinInput.trim());
      if (res.verified) {
        setAdminPin(pinInput.trim());
        hydrateFormsFromState(res.state);
        setPinInput('');
      }
    } catch (err) {
      setPinError(err instanceof Error ? err.message : 'Incorrect PIN.');
    } finally {
      setVerifying(false);
    }
  }

  function handleSelectQuestionGroup(code: GroupCode) {
    setSelectedQuestionGroup(code);
    if (adminState) {
      setEditingQuestions(adminState.groups[code].questions.map((q) => ({ ...q })));
    }
  }

  async function handleSaveSettings(e: React.FormEvent) {
    e.preventDefault();
    if (!adminPin || !adminState) return;
    try {
      const isoDeadline = deadlineLocal
        ? new Date(deadlineLocal).toISOString()
        : adminState.deadlineIso;
      const updated = await updateAdminSettingsApi(adminPin, {
        deadlineIso: isoDeadline,
        appClosed,
        courseInfo: {
          title: courseTitle,
          assignmentTitle,
          instructions,
        },
        ...(newPin.trim().length >= 4 ? { newPin: newPin.trim() } : {}),
      });
      if (newPin.trim().length >= 4) {
        setAdminPin(newPin.trim());
        setNewPin('');
      }
      hydrateFormsFromState(updated);
      await onWorkspaceRefresh();
      notify('Settings saved.');
    } catch (err) {
      notifyError(err);
    }
  }

  async function handleSaveQuestions(e: React.FormEvent) {
    e.preventDefault();
    if (!adminPin || !adminState) return;
    try {
      const updatedGroup = await updateGroupQuestionsApi(
        adminPin,
        selectedQuestionGroup,
        editingQuestions,
      );
      setAdminState({
        ...adminState,
        groups: {
          ...adminState.groups,
          [selectedQuestionGroup]: updatedGroup,
        },
      });
      await onWorkspaceRefresh();
      notify(`Saved Group ${selectedQuestionGroup} questions.`);
    } catch (err) {
      notifyError(err);
    }
  }

  async function handleLeaderControl(
    group: GroupCode,
    payload: {
      manualLeaderId?: string | null;
      electionLocked?: boolean;
      groupAccessLocked?: boolean;
      resetVotes?: boolean;
    },
  ) {
    if (!adminPin || !adminState) return;
    try {
      const updatedGroup = await updateGroupLeaderApi(adminPin, group, payload);
      setAdminState({
        ...adminState,
        groups: {
          ...adminState.groups,
          [group]: updatedGroup,
        },
      });
      await onWorkspaceRefresh();
      notify(`Updated Group ${group}.`);
    } catch (err) {
      notifyError(err);
    }
  }

  async function handleAddStudent(e: React.FormEvent) {
    e.preventDefault();
    if (!adminPin || !adminState) return;
    const studentId = newStudentId.trim().toUpperCase();
    const fullName = newStudentName.trim().replace(/\s+/g, ' ');
    if (!studentId || !fullName) {
      notifyError(new Error('Student ID and Full Name are required.'));
      return;
    }
    const nextRoster: Student[] = [
      ...adminState.roster,
      {
        studentId,
        fullName,
        group: newStudentGroup,
        batch: newStudentBatch.trim() || 'B11-A',
      },
    ];
    try {
      const res = await updateRosterApi(adminPin, nextRoster);
      setAdminState({ ...adminState, roster: res.roster, groups: res.groups });
      setNewStudentId('');
      setNewStudentName('');
      await onWorkspaceRefresh();
      notify(`Added ${fullName}.`);
    } catch (err) {
      notifyError(err);
    }
  }

  async function handleDeleteStudent(studentId: string) {
    if (!adminPin || !adminState) return;
    const nextRoster = adminState.roster.filter((s) => s.studentId !== studentId);
    try {
      const res = await updateRosterApi(adminPin, nextRoster);
      setAdminState({ ...adminState, roster: res.roster, groups: res.groups });
      await onWorkspaceRefresh();
      notify(`Removed ${studentId}.`);
    } catch (err) {
      notifyError(err);
    }
  }

  async function handleApplyCsv() {
    if (!adminPin || !adminState) return;
    const parsed = parseRosterCsv(csvText);
    if (parsed.errors.length > 0) {
      notifyError(new Error(parsed.errors.slice(0, 3).join(' ')));
      return;
    }
    if (parsed.students.length === 0) {
      notifyError(new Error('No valid student rows found.'));
      return;
    }
    try {
      const res = await updateRosterApi(adminPin, parsed.students);
      setAdminState({ ...adminState, roster: res.roster, groups: res.groups });
      setCsvText('');
      await onWorkspaceRefresh();
      notify(`Imported ${res.roster.length} students.`);
    } catch (err) {
      notifyError(err);
    }
  }

  function handleCsvFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
      }
    };
    reader.readAsText(file);
  }

  function handleExportCsv() {
    if (!adminState) return;
    const csv = exportRosterCsv(adminState.roster);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'unigroup-class-roster.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }

  async function handleRefreshActivity() {
    if (!adminPin) return;
    setRefreshingActivity(true);
    try {
      const freshState = await fetchAdminStateApi(adminPin);
      hydrateFormsFromState(freshState);
      notify('Activity refreshed.');
    } catch (err) {
      notifyError(err);
    } finally {
      setRefreshingActivity(false);
    }
  }

  async function handleClearActivity() {
    if (!adminPin) return;
    try {
      const updated = await clearAdminActivityApi(adminPin);
      hydrateFormsFromState(updated);
      setConfirmClearActivity(false);
      notify('Activity log cleared.');
    } catch (err) {
      notifyError(err);
    }
  }

  async function handleResetSeed() {
    if (!adminPin) return;
    try {
      const resetState = await resetSeedApi(adminPin);
      hydrateFormsFromState(resetState);
      setConfirmReset(false);
      await onWorkspaceRefresh();
      notify('Default class data restored.');
    } catch (err) {
      notifyError(err);
    }
  }

  if (!adminPin) {
    return (
      <main className="max-w-md mx-auto px-4 py-14">
        <div className="bg-white border-2 border-blue-200 rounded-2xl p-6 sm:p-8 space-y-5 shadow-sm">
          <button
            type="button"
            onClick={onExitAdmin}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1D4ED8] hover:text-blue-800"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2">
            <KeyRound className="w-5 h-5 text-[#DC2626]" aria-hidden="true" />
            <h1 className="font-display text-2xl font-bold text-slate-950">
              Admin Login
            </h1>
          </div>

          <form onSubmit={handleUnlock} className="space-y-4">
            <div>
              <label
                htmlFor="admin-pin-input"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Admin PIN
              </label>
              <input
                id="admin-pin-input"
                type="password"
                value={pinInput}
                onChange={(e) => setPinInput(e.target.value)}
                placeholder="PIN"
                className="w-full px-3.5 py-2.5 text-sm bg-blue-50/40 border-2 border-blue-200 rounded-xl focus:bg-white focus:outline-none focus:border-[#4189DD] min-h-[44px]"
              />
            </div>

            {pinError && (
              <div
                role="alert"
                className="text-sm font-semibold text-white bg-[#DC2626] rounded-xl px-3.5 py-2.5"
              >
                {pinError}
              </div>
            )}

            <button
              type="submit"
              disabled={verifying}
              className="w-full px-4 py-3 text-sm font-bold text-white bg-[#4189DD] hover:bg-blue-700 rounded-xl transition-colors min-h-[44px]"
            >
              {verifying ? 'Checking...' : 'Unlock'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  if (loadingAdminState || !adminState) {
    return (
      <main className="max-w-7xl mx-auto px-4 py-16 text-center text-sm font-semibold text-[#1D4ED8]">
        Loading...
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <div className="somalia-hero-surface rounded-2xl p-6 text-white flex flex-wrap items-center justify-between gap-4 shadow-sm">
        <div>
          <div className="flex items-center gap-3 text-xs font-bold text-blue-100">
            <span>Admin Console</span>
            <span className="tabular-nums text-yellow-300">
              {adminState.roster.length} Students
            </span>
            <span>Groups A-H</span>
          </div>
          <h1 className="font-display text-2xl font-bold text-white mt-1">
            Roster, Questions & Deadline
          </h1>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={() => {
              clearAdminPin();
              setAdminPin(null);
              setAdminState(null);
            }}
            className="px-3.5 py-2 text-xs font-bold text-white bg-[#DC2626] hover:bg-red-700 rounded-xl transition-colors whitespace-nowrap min-h-[40px]"
          >
            Lock
          </button>
          <button
            type="button"
            onClick={() => {
              clearAdminPin();
              setAdminPin(null);
              setAdminState(null);
              onExitAdmin();
            }}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-bold text-slate-950 bg-yellow-300 hover:bg-yellow-200 rounded-xl transition-colors whitespace-nowrap min-h-[40px]"
          >
            <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Exit</span>
          </button>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="flex items-center gap-2 text-sm font-bold text-emerald-800 bg-emerald-50 border border-emerald-300 rounded-xl px-4 py-3"
        >
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{statusMessage}</span>
        </div>
      )}
      {errorMessage && (
        <div
          role="alert"
          className="text-sm font-bold text-white bg-[#DC2626] rounded-xl px-4 py-3"
        >
          {errorMessage}
        </div>
      )}

      {/* Admin Tabs */}
      <div
        role="tablist"
        aria-label="Admin sections"
        className="flex flex-wrap sm:inline-flex items-center gap-1 p-1 bg-blue-100/80 border border-blue-200 rounded-xl"
      >
        {[
          { id: 'activity' as AdminTab, label: 'Student Activity' },
          { id: 'deadline' as AdminTab, label: 'Deadline & Elections' },
          { id: 'questions' as AdminTab, label: 'Questions (A-H)' },
          { id: 'roster' as AdminTab, label: 'Roster & CSV' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            role="tab"
            aria-selected={activeTab === tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`px-4 py-2 text-xs sm:text-sm font-bold rounded-lg transition-colors whitespace-nowrap min-h-[40px] ${
              activeTab === tab.id
                ? 'bg-[#4189DD] text-white shadow-xs'
                : 'text-slate-700 hover:text-[#1D4ED8]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Tab 0: Student Activity Monitor */}
      {activeTab === 'activity' && activityOverview && (
        <div className="space-y-6">
          {/* KPI Summary Row */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="bg-white border-2 border-blue-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-1">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#1D4ED8]">
                <Users className="w-4 h-4 text-[#4189DD]" aria-hidden="true" />
                <span>Users Logged In</span>
              </div>
              <div className="font-mono text-2xl sm:text-3xl font-extrabold text-slate-950 tabular-nums">
                {activityOverview.uniqueUsersLoggedIn}
              </div>
              <div className="text-xs font-bold text-slate-600 tabular-nums">
                {activityOverview.totalLogins} total logins
              </div>
            </div>

            <div className="bg-white border-2 border-blue-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-1">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#1D4ED8]">
                <BookOpenCheck className="w-4 h-4 text-[#4189DD]" aria-hidden="true" />
                <span>Questions Visitors</span>
              </div>
              <div className="font-mono text-2xl sm:text-3xl font-extrabold text-slate-950 tabular-nums">
                {activityOverview.uniqueQuestionsVisitors}
              </div>
              <div className="text-xs font-bold text-slate-600 tabular-nums">
                {activityOverview.totalQuestionsVisits} page visits
              </div>
            </div>

            <div className="bg-white border-2 border-blue-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-1">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#1D4ED8]">
                <Vote className="w-4 h-4 text-[#4189DD]" aria-hidden="true" />
                <span>Voting Visitors</span>
              </div>
              <div className="font-mono text-2xl sm:text-3xl font-extrabold text-slate-950 tabular-nums">
                {activityOverview.uniqueElectionVisitors}
              </div>
              <div className="text-xs font-bold text-slate-600 tabular-nums">
                {Object.keys(adminState.groups.A?.votes ?? {}).length} votes in Group A
              </div>
            </div>

            <div className="bg-white border-2 border-blue-200 rounded-2xl p-4 sm:p-5 shadow-xs space-y-1">
              <div className="flex items-center gap-2 text-xs font-extrabold text-[#1D4ED8]">
                <Activity className="w-4 h-4 text-[#4189DD]" aria-hidden="true" />
                <span>Total Events</span>
              </div>
              <div className="font-mono text-2xl sm:text-3xl font-extrabold text-slate-950 tabular-nums">
                {activityOverview.totalEvents}
              </div>
              <div className="text-xs font-bold text-slate-600">Tracked actions</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* Per-Student Participation Table */}
            <div className="lg:col-span-8 bg-white border-2 border-blue-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="font-display text-lg font-extrabold text-slate-950">
                  Student Activity ({filteredActivityStats.length})
                </h2>

                <div className="flex flex-wrap items-center gap-2">
                  <select
                    aria-label="Filter activity by group"
                    value={activityFilterGroup}
                    onChange={(e) =>
                      setActivityFilterGroup(e.target.value as 'ALL' | GroupCode)
                    }
                    className="px-3 py-1.5 text-xs font-bold bg-white border border-blue-200 rounded-lg min-h-[36px]"
                  >
                    <option value="ALL">All Groups (A-H)</option>
                    {GROUP_CODES.map((c) => (
                      <option key={c} value={c}>
                        Group {c}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => setActivityOnlyActive((prev) => !prev)}
                    className={`px-3 py-1.5 text-xs font-extrabold rounded-lg min-h-[36px] ${
                      activityOnlyActive
                        ? 'bg-[#4189DD] text-white'
                        : 'bg-blue-50 text-[#1D4ED8] hover:bg-blue-100'
                    }`}
                  >
                    {activityOnlyActive ? 'Active Only' : 'Show Active Only'}
                  </button>

                  <button
                    type="button"
                    onClick={handleRefreshActivity}
                    disabled={refreshingActivity}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-extrabold text-white bg-[#4189DD] hover:bg-blue-700 rounded-lg min-h-[36px]"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${refreshingActivity ? 'animate-spin' : ''}`}
                      aria-hidden="true"
                    />
                    <span>Refresh</span>
                  </button>
                </div>
              </div>

              <div className="overflow-x-auto border border-blue-200 rounded-xl">
                <table className="w-full text-left border-collapse text-xs sm:text-sm">
                  <thead>
                    <tr className="bg-blue-50 text-[#1D4ED8] font-extrabold border-b border-blue-200">
                      <th className="py-2.5 px-3">Student</th>
                      <th className="py-2.5 px-2 text-center">Grp</th>
                      <th className="py-2.5 px-2 text-center">Logins</th>
                      <th className="py-2.5 px-2 text-center">Questions</th>
                      <th className="py-2.5 px-2 text-center">Voting</th>
                      <th className="py-2.5 px-2 text-center">Ready</th>
                      <th className="py-2.5 px-3 text-right">Last Seen</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-blue-100">
                    {filteredActivityStats.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-6 text-center text-sm font-semibold text-slate-500">
                          No student activity recorded yet.
                        </td>
                      </tr>
                    ) : (
                      filteredActivityStats.map((item) => {
                        const isActive = Boolean(item.lastActiveAt);
                        return (
                          <tr
                            key={item.student.studentId}
                            className={isActive ? 'bg-blue-50/30 font-semibold' : 'text-slate-500'}
                          >
                            <td className="py-2.5 px-3">
                              <div className="font-extrabold text-slate-950">
                                {item.student.fullName}
                              </div>
                              <div className="font-mono text-xs font-bold text-[#1D4ED8] tabular-nums">
                                {item.student.studentId}
                              </div>
                            </td>
                            <td className="py-2.5 px-2 text-center font-extrabold text-slate-800">
                              {item.student.group}
                            </td>
                            <td className="py-2.5 px-2 text-center font-mono font-bold tabular-nums text-slate-900">
                              {item.loginCount}
                            </td>
                            <td className="py-2.5 px-2 text-center font-mono font-bold tabular-nums text-slate-900">
                              {item.questionsVisits}
                            </td>
                            <td className="py-2.5 px-2 text-center font-mono font-bold tabular-nums text-slate-900">
                              {item.hasVoted ? (
                                <span className="inline-block px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 text-xs font-extrabold">
                                  Voted
                                </span>
                              ) : (
                                item.electionVisits
                              )}
                            </td>
                            <td className="py-2.5 px-2 text-center font-mono font-bold tabular-nums text-slate-900">
                              {item.readyCount}/4
                            </td>
                            <td className="py-2.5 px-3 text-right text-xs font-bold text-slate-700 whitespace-nowrap">
                              {formatShortTime(item.lastActiveAt)}
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Recent Events Feed */}
            <div className="lg:col-span-4 bg-white border-2 border-blue-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
              <div className="flex items-center justify-between gap-2">
                <h2 className="font-display text-lg font-extrabold text-slate-950">
                  Recent Activity
                </h2>

                {activityOverview.recentEvents.length > 0 &&
                  (confirmClearActivity ? (
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={handleClearActivity}
                        className="px-2.5 py-1 text-xs font-extrabold text-white bg-[#DC2626] rounded-lg"
                      >
                        Confirm
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmClearActivity(false)}
                        className="px-2.5 py-1 text-xs font-bold text-slate-700 bg-slate-100 rounded-lg"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmClearActivity(true)}
                      className="px-2.5 py-1 text-xs font-extrabold text-[#DC2626] bg-red-50 hover:bg-red-100 rounded-lg"
                    >
                      Clear Log
                    </button>
                  ))}
              </div>

              <div className="divide-y divide-blue-100 max-h-[440px] overflow-y-auto">
                {activityOverview.recentEvents.length === 0 ? (
                  <p className="py-6 text-center text-sm font-semibold text-slate-500">
                    No activity recorded yet.
                  </p>
                ) : (
                  activityOverview.recentEvents.map((event) => (
                    <div key={event.id} className="py-2.5 space-y-0.5">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-extrabold text-slate-950 truncate">
                          {event.fullName}
                        </span>
                        <span className="font-mono text-[11px] font-bold text-[#1D4ED8] shrink-0">
                          {event.studentId}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 text-xs font-bold">
                        <span className="text-[#1D4ED8]">
                          {formatActionLabel(event.action)}
                          {event.detail ? ` (${event.detail})` : ''}
                        </span>
                        <span className="text-slate-500 shrink-0">
                          {formatShortTime(event.timestamp)}
                        </span>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Tab 1 */}
      {activeTab === 'deadline' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <form
            onSubmit={handleSaveSettings}
            className="lg:col-span-5 bg-white border-2 border-blue-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs"
          >
            <div className="flex items-center justify-between gap-2 text-sm font-bold text-slate-950">
              <div className="flex items-center gap-2">
                <CalendarClock className="w-4 h-4 text-[#4189DD]" aria-hidden="true" />
                <h2>Target Date & Settings</h2>
              </div>
              <span
                className={`text-xs font-extrabold px-2.5 py-1 rounded-lg ${
                  appClosed
                    ? 'bg-red-100 text-[#DC2626]'
                    : 'bg-emerald-100 text-emerald-800'
                }`}
              >
                {appClosed ? 'App Closed' : 'App Open'}
              </span>
            </div>

            <div>
              <span className="block text-xs font-bold text-slate-700 mb-1.5">
                App Status
              </span>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setAppClosed(true)}
                  aria-pressed={appClosed}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-extrabold rounded-xl border transition-colors min-h-[40px] ${
                    appClosed
                      ? 'bg-[#DC2626] border-[#DC2626] text-white'
                      : 'bg-white border-blue-200 text-slate-700 hover:border-[#DC2626]'
                  }`}
                >
                  <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Closed</span>
                </button>
                <button
                  type="button"
                  onClick={() => setAppClosed(false)}
                  aria-pressed={!appClosed}
                  className={`inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-extrabold rounded-xl border transition-colors min-h-[40px] ${
                    !appClosed
                      ? 'bg-emerald-600 border-emerald-600 text-white'
                      : 'bg-white border-blue-200 text-slate-700 hover:border-emerald-500'
                  }`}
                >
                  <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Open</span>
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="admin-deadline-input"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Target Date
              </label>
              <input
                id="admin-deadline-input"
                type="datetime-local"
                value={deadlineLocal}
                onChange={(e) => setDeadlineLocal(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-blue-200 rounded-xl min-h-[40px]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-course-title"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Course Title
              </label>
              <input
                id="admin-course-title"
                type="text"
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-blue-200 rounded-xl min-h-[40px]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-assignment-title"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Assignment Title
              </label>
              <input
                id="admin-assignment-title"
                type="text"
                value={assignmentTitle}
                onChange={(e) => setAssignmentTitle(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-blue-200 rounded-xl min-h-[40px]"
              />
            </div>

            <div>
              <label
                htmlFor="admin-instructions"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                Instructions
              </label>
              <textarea
                id="admin-instructions"
                rows={3}
                value={instructions}
                onChange={(e) => setInstructions(e.target.value)}
                className="w-full px-3 py-2 text-sm bg-white border border-blue-200 rounded-xl"
              />
            </div>

            <div>
              <label
                htmlFor="admin-new-pin"
                className="block text-xs font-bold text-slate-700 mb-1.5"
              >
                New Admin PIN
              </label>
              <input
                id="admin-new-pin"
                type="password"
                value={newPin}
                onChange={(e) => setNewPin(e.target.value)}
                placeholder="Optional (min 4 chars)"
                className="w-full px-3 py-2 text-sm bg-white border border-blue-200 rounded-xl min-h-[40px]"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-bold text-white bg-[#4189DD] hover:bg-blue-700 rounded-xl transition-colors min-h-[44px]"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Save Settings</span>
            </button>
          </form>

          <div className="lg:col-span-7 bg-white border-2 border-blue-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
            <h2 className="font-display text-base font-bold text-slate-950">
              Group Leader Controls (A-H)
            </h2>

            <div className="divide-y divide-blue-100">
              {GROUP_CODES.map((code) => {
                const members = adminState.roster.filter((s) => s.group === code);
                const groupData = adminState.groups[code];
                const summary = computeLeaderElection(
                  members,
                  groupData.votes,
                  groupData.manualLeaderId,
                  adminState.deadlineIso,
                  groupData.electionLocked,
                );

                const accessLocked = Boolean(groupData.groupAccessLocked);

                return (
                  <div
                    key={code}
                    className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                  >
                    <div className="min-w-0 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-sm font-extrabold text-slate-950">
                        <span>Group {code}</span>
                        <span
                          className={`text-xs font-extrabold px-2 py-0.5 rounded-md ${
                            accessLocked
                              ? 'bg-red-100 text-[#DC2626]'
                              : 'bg-emerald-100 text-emerald-800'
                          }`}
                        >
                          {accessLocked ? 'Group Locked' : 'Active'}
                        </span>
                        <span className="text-xs font-mono font-bold text-[#1D4ED8] tabular-nums">
                          {summary.totalVotesCast}/{summary.totalMembers}
                        </span>
                        {groupData.electionLocked && (
                          <span className="text-xs font-bold text-[#DC2626]">
                            Vote Locked
                          </span>
                        )}
                      </div>
                      <div className="text-xs font-semibold text-slate-700">
                        Leader:{' '}
                        <span className="font-extrabold text-slate-950">
                          {summary.leader ? summary.leader.fullName : 'None'}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          handleLeaderControl(code, {
                            groupAccessLocked: !accessLocked,
                          })
                        }
                        className={`inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-extrabold rounded-lg min-h-[36px] ${
                          accessLocked
                            ? 'bg-emerald-600 hover:bg-emerald-700 text-white'
                            : 'bg-red-100 hover:bg-red-200 text-[#DC2626]'
                        }`}
                      >
                        {accessLocked ? (
                          <>
                            <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Activate Group</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Lock Group</span>
                          </>
                        )}
                      </button>

                      <select
                        aria-label={`Assign leader for Group ${code}`}
                        value={groupData.manualLeaderId ?? ''}
                        onChange={(e) =>
                          handleLeaderControl(code, {
                            manualLeaderId: e.target.value || null,
                          })
                        }
                        className="px-2.5 py-1.5 text-xs font-bold bg-white border border-blue-200 rounded-lg max-w-[180px] min-h-[36px]"
                      >
                        <option value="">Auto (Votes)</option>
                        {members.map((m) => (
                          <option key={m.studentId} value={m.studentId}>
                            {m.fullName}
                          </option>
                        ))}
                      </select>

                      <button
                        type="button"
                        onClick={() =>
                          handleLeaderControl(code, {
                            electionLocked: !groupData.electionLocked,
                          })
                        }
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-extrabold bg-blue-50 hover:bg-blue-100 text-[#1D4ED8] rounded-lg min-h-[36px]"
                      >
                        {groupData.electionLocked ? (
                          <>
                            <Unlock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Unlock Vote</span>
                          </>
                        ) : (
                          <>
                            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
                            <span>Lock Vote</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => handleLeaderControl(code, { resetVotes: true })}
                        className="px-2.5 py-1.5 text-xs font-extrabold text-white bg-[#DC2626] hover:bg-red-700 rounded-lg min-h-[36px]"
                      >
                        Reset
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* Tab 2 */}
      {activeTab === 'questions' && (
        <div className="bg-white border-2 border-blue-200 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-lg font-bold text-slate-950">
              Group {selectedQuestionGroup} Questions
            </h2>

            <div
              role="tablist"
              aria-label="Select group to edit questions"
              className="flex flex-wrap gap-1 p-1 bg-blue-50 rounded-xl"
            >
              {GROUP_CODES.map((code) => (
                <button
                  key={code}
                  type="button"
                  role="tab"
                  aria-selected={selectedQuestionGroup === code}
                  onClick={() => handleSelectQuestionGroup(code)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-lg transition-colors ${
                    selectedQuestionGroup === code
                      ? 'bg-[#4189DD] text-white shadow-xs'
                      : 'text-slate-700 hover:text-[#1D4ED8]'
                  }`}
                >
                  {code}
                </button>
              ))}
            </div>
          </div>

          <form onSubmit={handleSaveQuestions} className="space-y-4">
            {editingQuestions.map((q, idx) => (
              <div
                key={q.id}
                className="bg-blue-50/50 border border-blue-100 rounded-xl p-4 space-y-3"
              >
                <div className="font-mono text-xs font-bold text-[#1D4ED8]">
                  Question {idx + 1}
                </div>

                <input
                  id={`q-prompt-${idx}`}
                  aria-label={`Question ${idx + 1} Prompt`}
                  type="text"
                  value={q.prompt}
                  onChange={(e) => {
                    const next = [...editingQuestions];
                    next[idx] = { ...q, prompt: e.target.value };
                    setEditingQuestions(next);
                  }}
                  className="w-full px-3 py-2 text-sm font-bold bg-white border border-blue-200 rounded-lg min-h-[40px]"
                />

                <textarea
                  id={`q-model-${idx}`}
                  aria-label={`Question ${idx + 1} Custom Answer`}
                  rows={4}
                  placeholder="Custom Answer (optional)"
                  value={q.modelAnswer ?? ''}
                  onChange={(e) => {
                    const next = [...editingQuestions];
                    next[idx] = { ...q, modelAnswer: e.target.value };
                    setEditingQuestions(next);
                  }}
                  className="w-full px-3 py-2 text-xs font-semibold bg-white border border-blue-200 rounded-lg"
                />

                <textarea
                  id={`q-checks-${idx}`}
                  aria-label={`Question ${idx + 1} Checklist`}
                  rows={2}
                  value={q.checklistItems.join('\n')}
                  onChange={(e) => {
                    const next = [...editingQuestions];
                    next[idx] = {
                      ...q,
                      checklistItems: e.target.value.split('\n'),
                    };
                    setEditingQuestions(next);
                  }}
                  className="w-full px-3 py-2 text-xs font-semibold bg-white border border-blue-200 rounded-lg"
                />
              </div>
            ))}

            <button
              type="submit"
              className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-bold text-white bg-[#4189DD] hover:bg-blue-700 rounded-xl transition-colors min-h-[44px]"
            >
              <Save className="w-4 h-4" aria-hidden="true" />
              <span>Save Group {selectedQuestionGroup}</span>
            </button>
          </form>
        </div>
      )}

      {/* Tab 3 */}
      {activeTab === 'roster' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white border-2 border-blue-200 rounded-2xl p-5 sm:p-6 space-y-5 shadow-xs">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold text-slate-950">
                Roster ({adminState.roster.length})
              </h2>
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-white bg-[#4189DD] hover:bg-blue-700 rounded-xl transition-colors min-h-[38px]"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Export CSV</span>
              </button>
            </div>

            <form
              onSubmit={handleAddStudent}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 bg-blue-50/60 rounded-xl p-3.5"
            >
              <input
                type="text"
                aria-label="New Student ID"
                placeholder="Student ID"
                value={newStudentId}
                onChange={(e) => setNewStudentId(e.target.value)}
                className="sm:col-span-3 px-3 py-2 text-xs bg-white border border-blue-200 rounded-lg min-h-[38px]"
              />
              <input
                type="text"
                aria-label="New Student Full Name"
                placeholder="Full Name"
                value={newStudentName}
                onChange={(e) => setNewStudentName(e.target.value)}
                className="sm:col-span-4 px-3 py-2 text-xs bg-white border border-blue-200 rounded-lg min-h-[38px]"
              />
              <select
                aria-label="New Student Group"
                value={newStudentGroup}
                onChange={(e) => setNewStudentGroup(e.target.value as GroupCode)}
                className="sm:col-span-2 px-2.5 py-2 text-xs bg-white border border-blue-200 rounded-lg min-h-[38px]"
              >
                {GROUP_CODES.map((c) => (
                  <option key={c} value={c}>
                    Group {c}
                  </option>
                ))}
              </select>
              <input
                type="text"
                aria-label="New Student Batch"
                placeholder="Batch"
                value={newStudentBatch}
                onChange={(e) => setNewStudentBatch(e.target.value)}
                className="sm:col-span-1 px-2 py-2 text-xs bg-white border border-blue-200 rounded-lg min-h-[38px]"
              />
              <button
                type="submit"
                className="sm:col-span-2 inline-flex items-center justify-center gap-1 px-3 py-2 text-xs font-bold text-white bg-[#4189DD] hover:bg-blue-700 rounded-lg min-h-[38px]"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add</span>
              </button>
            </form>

            <div className="flex flex-wrap items-center gap-2.5">
              <input
                type="text"
                aria-label="Search roster"
                placeholder="Search ID or Name..."
                value={rosterSearch}
                onChange={(e) => setRosterSearch(e.target.value)}
                className="flex-1 min-w-[180px] px-3 py-2 text-xs bg-white border border-blue-200 rounded-lg min-h-[38px]"
              />
              <select
                aria-label="Filter roster by group"
                value={rosterFilterGroup}
                onChange={(e) =>
                  setRosterFilterGroup(e.target.value as 'ALL' | GroupCode)
                }
                className="px-3 py-2 text-xs bg-white border border-blue-200 rounded-lg min-h-[38px]"
              >
                <option value="ALL">All Groups (A-H)</option>
                {GROUP_CODES.map((c) => (
                  <option key={c} value={c}>
                    Group {c}
                  </option>
                ))}
              </select>
            </div>

            <div className="divide-y divide-blue-100 max-h-[420px] overflow-y-auto border border-blue-200 rounded-xl">
              {filteredRoster.length === 0 ? (
                <div className="p-6 text-center text-sm text-slate-500">
                  No students found.
                </div>
              ) : (
                filteredRoster.map((student) => (
                  <div
                    key={student.studentId}
                    className="px-3.5 py-2.5 flex items-center justify-between gap-3 text-xs hover:bg-blue-50/40"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span className="font-mono font-bold text-[#1D4ED8] tabular-nums shrink-0">
                        {student.studentId}
                      </span>
                      <span className="font-semibold text-slate-950 truncate">
                        {student.fullName}
                      </span>
                      <span className="text-slate-600 shrink-0">
                        Group {student.group}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteStudent(student.studentId)}
                      aria-label={`Remove ${student.fullName}`}
                      className="p-1.5 text-slate-400 hover:text-[#DC2626] rounded transition-colors shrink-0"
                    >
                      <Trash2 className="w-4 h-4" aria-hidden="true" />
                    </button>
                  </div>
                ))
              )}
            </div>
          </div>

          <div className="lg:col-span-5 space-y-6">
            <div className="bg-white border-2 border-blue-200 rounded-2xl p-5 sm:p-6 space-y-4 shadow-xs">
              <div className="flex items-center gap-2 text-sm font-bold text-slate-950">
                <FileUp className="w-4 h-4 text-[#4189DD]" aria-hidden="true" />
                <h2>CSV Import</h2>
              </div>

              <input
                id="csv-file-upload"
                aria-label="Upload CSV File"
                type="file"
                accept=".csv,.txt"
                onChange={handleCsvFileUpload}
                className="block w-full text-xs text-slate-700 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-bold file:bg-blue-50 file:text-[#1D4ED8] hover:file:bg-blue-100"
              />

              <textarea
                id="csv-paste-area"
                aria-label="CSV Rows"
                rows={5}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="studentId,fullName,group,batch"
                className="w-full px-3 py-2 font-mono text-xs bg-white border border-blue-200 rounded-xl"
              />

              <button
                type="button"
                onClick={handleApplyCsv}
                disabled={!csvText.trim()}
                className="w-full px-4 py-2.5 text-xs font-bold text-white bg-[#4189DD] hover:bg-blue-700 disabled:opacity-50 rounded-xl transition-colors min-h-[40px]"
              >
                Import CSV
              </button>
            </div>

            <div className="bg-white border-2 border-red-200 rounded-2xl p-5 sm:p-6 space-y-3 shadow-xs">
              <h3 className="font-display text-sm font-bold text-slate-950">
                Reset Default Data
              </h3>

              {confirmReset ? (
                <div className="flex items-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={handleResetSeed}
                    className="px-3.5 py-2 text-xs font-bold text-white bg-[#DC2626] hover:bg-red-700 rounded-xl min-h-[38px]"
                  >
                    Confirm Reset
                  </button>
                  <button
                    type="button"
                    onClick={() => setConfirmReset(false)}
                    className="px-3.5 py-2 text-xs font-bold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-xl min-h-[38px]"
                  >
                    Cancel
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmReset(true)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-bold text-white bg-[#DC2626] hover:bg-red-700 rounded-xl transition-colors min-h-[38px]"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Reset Seed</span>
                </button>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
