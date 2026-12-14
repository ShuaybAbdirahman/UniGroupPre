import { MotionConfig } from 'motion/react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { AdminConsoleView } from './components/AdminConsoleView';
import { GroupHubView } from './components/GroupHubView';
import { LoginView } from './components/LoginView';
import type { ActiveRoute } from './components/TopBar';
import { TopBar } from './components/TopBar';
import {
  castLeaderVoteApi,
  clearStudentId,
  fetchPublicInfo,
  fetchStudentWorkspaceApi,
  getSavedStudentId,
  savePracticeApi,
  saveStudentId,
  trackActivityApi,
} from './services/api';
import type {
  PublicAppInfo,
  QuestionPractice,
  StudentWorkspace,
} from './types/unigroup';

const DEFAULT_PUBLIC_INFO: PublicAppInfo = {
  courseInfo: {
    title: 'Batch 11-A · Faculty Engineering · Foundation Year One',
    assignmentTitle: 'Group Assignment: Chapters 1-3',
    instructions: '',
  },
  deadlineIso: '2026-12-20T18:00:00.000Z',
  appClosed: true,
};

export default function App() {
  const [publicInfo, setPublicInfo] = useState<PublicAppInfo>(DEFAULT_PUBLIC_INFO);
  const [workspace, setWorkspace] = useState<StudentWorkspace | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeRoute, setActiveRoute] = useState<ActiveRoute>('login');
  const lastTrackedViewRef = useRef<string | null>(null);

  const refreshActiveWorkspace = useCallback(async () => {
    const pub = await fetchPublicInfo();
    setPublicInfo(pub);

    if (pub.appClosed) {
      clearStudentId();
      setWorkspace(null);
      setActiveRoute((prev) => (prev === 'admin' ? 'admin' : 'login'));
      return;
    }

    const savedId = getSavedStudentId();
    if (savedId) {
      try {
        const ws = await fetchStudentWorkspaceApi(savedId);
        setWorkspace(ws);
        return;
      } catch {
        clearStudentId();
        setWorkspace(null);
      }
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    async function init() {
      try {
        const pub = await fetchPublicInfo();
        if (mounted) setPublicInfo(pub);

        if (pub.appClosed) {
          clearStudentId();
          if (mounted) {
            setWorkspace(null);
            setActiveRoute('login');
          }
          return;
        }

        const params = new URLSearchParams(window.location.search);
        const autostart = params.get('autostart') === '1';
        const targetStudentId = autostart ? 'B00021236' : getSavedStudentId();

        if (targetStudentId) {
          try {
            const ws = await fetchStudentWorkspaceApi(targetStudentId);
            if (!mounted) return;
            saveStudentId(ws.student.studentId);
            setWorkspace(ws);
            setActiveRoute('practice');
          } catch {
            clearStudentId();
          }
        }
      } catch {
        // Keep public overview fallback if server momentarily unreachable
      } finally {
        if (mounted) setIsLoading(false);
      }
    }
    void init();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (!workspace) {
      lastTrackedViewRef.current = null;
      return;
    }
    if (activeRoute !== 'practice' && activeRoute !== 'election') {
      return;
    }
    const visitKey = `${workspace.student.studentId}:${activeRoute}`;
    if (lastTrackedViewRef.current === visitKey) {
      return;
    }
    lastTrackedViewRef.current = visitKey;
    void trackActivityApi(
      workspace.student.studentId,
      activeRoute === 'election' ? 'election_visit' : 'questions_visit',
    );
  }, [workspace, activeRoute]);

  function handleLoginSuccess(nextWorkspace: StudentWorkspace) {
    saveStudentId(nextWorkspace.student.studentId);
    setWorkspace(nextWorkspace);
    setActiveRoute('practice');
  }

  function handleSignOut() {
    clearStudentId();
    lastTrackedViewRef.current = null;
    setWorkspace(null);
    setActiveRoute('login');
  }

  async function handleCastVote(candidateId: string) {
    if (!workspace) return;
    const updatedGroup = await castLeaderVoteApi(
      workspace.student.studentId,
      candidateId,
    );
    setWorkspace({
      ...workspace,
      groupData: updatedGroup,
    });
  }

  async function handleSavePractice(
    questionId: string,
    update: Partial<QuestionPractice>,
  ) {
    if (!workspace) return;
    const res = await savePracticeApi(
      workspace.student.studentId,
      questionId,
      update,
    );
    setWorkspace({
      ...workspace,
      practiceMap: {
        ...workspace.practiceMap,
        [questionId]: res.practice,
      },
    });
  }

  const currentStudent = workspace?.student ?? null;
  const activePage: 'practice' | 'election' =
    activeRoute === 'election' ? 'election' : 'practice';

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col bg-[#eff6ff] somalia-canvas-backdrop text-slate-900">
        <TopBar
          currentStudent={currentStudent}
          activeRoute={activeRoute}
          onNavigate={setActiveRoute}
          onSignOut={handleSignOut}
        />

        {currentStudent && activeRoute !== 'admin' && (
          <div className="md:hidden bg-white border-b border-blue-200 px-3 py-2 flex flex-wrap items-center gap-1.5">
            {[
              { route: 'practice' as ActiveRoute, label: 'Questions' },
              { route: 'election' as ActiveRoute, label: 'Voting' },
              { route: 'admin' as ActiveRoute, label: 'Admin' },
            ].map((item) => (
              <button
                key={item.route}
                type="button"
                onClick={() => setActiveRoute(item.route)}
                className={`px-3.5 py-2 text-sm font-extrabold rounded-lg whitespace-nowrap min-h-[40px] ${
                  activeRoute === item.route
                    ? 'bg-[#4189DD] text-white'
                    : 'text-slate-700 hover:text-[#1D4ED8]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        )}

        <div className="flex-1">
          {isLoading ? (
            <div className="max-w-7xl mx-auto px-4 py-16 text-center text-base font-extrabold text-[#1D4ED8]">
              Loading...
            </div>
          ) : activeRoute === 'admin' ? (
            <AdminConsoleView
              onWorkspaceRefresh={refreshActiveWorkspace}
              onExitAdmin={() => setActiveRoute(currentStudent ? 'practice' : 'login')}
            />
          ) : workspace ? (
            <GroupHubView
              workspace={workspace}
              activePage={activePage}
              onNavigatePage={(page) => setActiveRoute(page)}
              onCastVote={handleCastVote}
              onSavePractice={handleSavePractice}
            />
          ) : (
            <LoginView
              publicInfo={publicInfo}
              onLoginSuccess={handleLoginSuccess}
            />
          )}
        </div>

        <footer className="border-t border-blue-200 bg-white/90 mt-10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-wrap items-center justify-between gap-2 text-sm font-bold text-slate-700">
            <span>UniGroup Prep</span>
            <span>{publicInfo.courseInfo.assignmentTitle}</span>
          </div>
        </footer>
      </div>
    </MotionConfig>
  );
}
