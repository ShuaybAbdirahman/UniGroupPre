import { Award, BookOpenCheck, ShieldCheck, Users, Vote } from 'lucide-react';
import { motion } from 'motion/react';
import { useMemo } from 'react';
import type { QuestionPractice, StudentWorkspace } from '../types/unigroup';
import {
  computeLeaderElection,
  computeReadinessProgress,
} from '../utils/groupLogic';
import { CountdownBanner } from './CountdownBanner';
import { LeaderElection } from './LeaderElection';
import { PracticeLab } from './PracticeLab';

export type WorkspacePage = 'practice' | 'election';

interface GroupHubViewProps {
  workspace: StudentWorkspace;
  activePage: WorkspacePage;
  onNavigatePage: (page: WorkspacePage) => void;
  onCastVote: (candidateId: string) => Promise<void>;
  onSavePractice: (
    questionId: string,
    update: Partial<QuestionPractice>,
  ) => Promise<void>;
}

export function GroupHubView({
  workspace,
  activePage,
  onNavigatePage,
  onCastVote,
  onSavePractice,
}: GroupHubViewProps) {
  const { student, groupMembers, groupData, practiceMap, courseInfo, deadlineIso } =
    workspace;
  const groupCode = student.group;

  const election = useMemo(
    () =>
      computeLeaderElection(
        groupMembers,
        groupData.votes,
        groupData.manualLeaderId,
        deadlineIso,
        groupData.electionLocked,
      ),
    [
      groupMembers,
      groupData.votes,
      groupData.manualLeaderId,
      deadlineIso,
      groupData.electionLocked,
    ],
  );

  const readiness = useMemo(
    () => computeReadinessProgress(groupData.questions, practiceMap),
    [groupData.questions, practiceMap],
  );

  const currentVoteCandidateId = groupData.votes[student.studentId];
  const votedTeammate = currentVoteCandidateId
    ? groupMembers.find((m) => m.studentId === currentVoteCandidateId)
    : undefined;

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-8 space-y-6">
      <motion.section
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3, ease: [0.16, 1, 0.3, 1] }}
        className="space-y-4"
      >
        {/* Somalia Flag Blue Hero + Bold Yellow User Name */}
        <div className="somalia-hero-surface rounded-2xl p-6 sm:p-8 text-white shadow-sm">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center gap-2.5 text-sm font-extrabold text-blue-100">
                <span className="inline-flex items-center gap-1.5 bg-white/20 px-3 py-1 rounded-lg text-white">
                  <ShieldCheck className="w-4 h-4 text-yellow-300" aria-hidden="true" />
                  <span>Group {groupCode} Active</span>
                </span>
                <span className="font-mono text-yellow-300 font-extrabold tabular-nums">
                  {student.studentId}
                </span>
                <span className="text-white/95">{groupMembers.length} Members</span>
              </div>

              <h1 className="font-display text-2xl sm:text-4xl font-extrabold leading-tight text-yellow-300">
                {student.fullName}
              </h1>

              <p className="text-base font-bold text-white/95">
                {courseInfo.assignmentTitle}
              </p>
            </div>

            <div className="lg:min-w-[360px]">
              <CountdownBanner deadlineIso={deadlineIso} compact tone="dark" />
            </div>
          </div>
        </div>

        {/* 3-Column KPI Strip */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border-2 border-blue-200 rounded-xl p-4 sm:p-5 space-y-2.5 shadow-xs">
            <div className="flex items-center justify-between gap-2 text-sm font-extrabold text-slate-900">
              <span className="flex items-center gap-1.5 text-[#1D4ED8]">
                <BookOpenCheck className="w-4 h-4 text-[#4189DD]" aria-hidden="true" />
                <span>Readiness</span>
              </span>
              <span className="font-mono tabular-nums text-emerald-700 font-extrabold">
                {readiness.readyCount}/{readiness.totalQuestions} Ready
              </span>
            </div>
            <div
              role="progressbar"
              aria-valuenow={readiness.percentage}
              aria-valuemin={0}
              aria-valuemax={100}
              aria-label="Assignment readiness progress"
              className="h-3 bg-blue-100 rounded-full overflow-hidden"
            >
              <div
                className="h-full bg-emerald-600 rounded-full transition-all duration-300"
                style={{ width: `${readiness.percentage}%` }}
              />
            </div>
          </div>

          <div className="bg-white border-2 border-blue-200 rounded-xl p-4 sm:p-5 space-y-1.5 shadow-xs">
            <div className="flex items-center justify-between gap-2 text-sm font-extrabold text-slate-900">
              <span className="flex items-center gap-1.5 text-[#1D4ED8]">
                <Award className="w-4 h-4 text-amber-500" aria-hidden="true" />
                <span>Group {groupCode} Leader</span>
              </span>
              <span className={election.isLocked ? 'text-[#DC2626]' : 'text-[#4189DD]'}>
                {election.isLocked ? 'Locked' : 'Live'}
              </span>
            </div>
            <div className="text-lg font-extrabold text-slate-950 truncate font-display">
              {election.leader ? election.leader.fullName : 'No leader yet'}
            </div>
            {election.leader && (
              <div className="text-xs sm:text-sm text-slate-700 font-mono font-bold tabular-nums">
                {election.standings[0]?.votes ?? 0}{' '}
                {(election.standings[0]?.votes ?? 0) === 1 ? 'vote' : 'votes'}
              </div>
            )}
          </div>

          <div className="bg-white border-2 border-blue-200 rounded-xl p-4 sm:p-5 space-y-1.5 shadow-xs">
            <div className="flex items-center justify-between gap-2 text-sm font-extrabold text-slate-900">
              <span className="flex items-center gap-1.5 text-[#1D4ED8]">
                <Users className="w-4 h-4 text-[#4189DD]" aria-hidden="true" />
                <span>Election</span>
              </span>
              <span className="font-mono tabular-nums text-[#1D4ED8] font-extrabold">
                {election.totalVotesCast}/{election.totalMembers} Voted
              </span>
            </div>
            <div className="text-base font-extrabold text-slate-950 truncate">
              {votedTeammate
                ? `Voted: ${votedTeammate.fullName}`
                : election.isLocked
                  ? 'Voting closed'
                  : 'Not voted yet'}
            </div>
          </div>
        </div>
      </motion.section>

      {/* Dedicated 2-Page Switcher: Page 1 (Questions) | Page 2 (Leader Election & Voting) */}
      <div
        role="tablist"
        aria-label="Workspace pages"
        className="grid grid-cols-1 sm:grid-cols-2 gap-3 bg-white p-2 border-2 border-blue-200 rounded-2xl shadow-xs"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activePage === 'practice'}
          onClick={() => onNavigatePage('practice')}
          className={`flex items-center justify-center gap-2.5 px-5 py-3.5 text-base font-extrabold rounded-xl transition-all whitespace-nowrap min-h-[50px] ${
            activePage === 'practice'
              ? 'bg-[#4189DD] text-white shadow-xs'
              : 'bg-blue-50/70 text-slate-800 hover:bg-blue-100 hover:text-[#1D4ED8]'
          }`}
        >
          <BookOpenCheck className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>1. Assignment Questions</span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activePage === 'election'}
          onClick={() => onNavigatePage('election')}
          className={`flex items-center justify-center gap-2.5 px-5 py-3.5 text-base font-extrabold rounded-xl transition-all whitespace-nowrap min-h-[50px] ${
            activePage === 'election'
              ? 'bg-[#4189DD] text-white shadow-xs'
              : 'bg-blue-50/70 text-slate-800 hover:bg-blue-100 hover:text-[#1D4ED8]'
          }`}
        >
          <Vote className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span>2. Leader Election & Voting</span>
        </button>
      </div>

      {/* Strictly Separated Single-Page Content */}
      {activePage === 'practice' ? (
        <PracticeLab
          questions={groupData.questions}
          progressMap={practiceMap}
          onSavePractice={onSavePractice}
        />
      ) : (
        <LeaderElection
          groupCode={groupCode}
          currentStudent={student}
          election={election}
          currentVoteCandidateId={currentVoteCandidateId}
          onCastVote={onCastVote}
        />
      )}
    </main>
  );
}
