import { Award, Check, Lock, Users, Vote } from 'lucide-react';
import { motion } from 'motion/react';
import { useState } from 'react';
import type { ElectionSummary, GroupCode, Student } from '../types/unigroup';

interface LeaderElectionProps {
  groupCode: GroupCode;
  currentStudent: Student;
  election: ElectionSummary;
  currentVoteCandidateId: string | undefined;
  onCastVote: (candidateId: string) => Promise<void>;
}

export function LeaderElection({
  groupCode,
  currentStudent,
  election,
  currentVoteCandidateId,
  onCastVote,
}: LeaderElectionProps) {
  const [votingForId, setVotingForId] = useState<string | null>(null);
  const [voteError, setVoteError] = useState<string | null>(null);

  async function handleVote(candidateId: string) {
    setVoteError(null);
    setVotingForId(candidateId);
    try {
      await onCastVote(candidateId);
    } catch (err) {
      setVoteError(err instanceof Error ? err.message : 'Unable to record vote.');
    } finally {
      setVotingForId(null);
    }
  }

  return (
    <section aria-labelledby="roster-election-heading" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2
          id="roster-election-heading"
          className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950"
        >
          Group {groupCode} Roster & Election
        </h2>
        <div className="flex items-center gap-2 text-sm sm:text-base font-extrabold text-[#1D4ED8] font-mono tabular-nums">
          <Users className="w-5 h-5 text-[#4189DD]" aria-hidden="true" />
          <span>
            {election.totalVotesCast}/{election.totalMembers} Voted
          </span>
        </div>
      </div>

      {/* Leader Spotlight (Somalia Blue + Bold Yellow Name) */}
      <div className="somalia-hero-surface rounded-2xl p-6 text-white shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-2">
            <div className="text-sm font-extrabold flex items-center gap-2 text-white">
              {election.isLocked ? (
                <>
                  <Lock className="w-4 h-4 text-yellow-300" aria-hidden="true" />
                  <span>Final Group Leader</span>
                </>
              ) : (
                <>
                  <Award className="w-5 h-5 text-yellow-300" aria-hidden="true" />
                  <span>
                    {election.leaderSource === 'admin'
                      ? 'Assigned Leader'
                      : election.hasTie
                        ? 'Tied Lead'
                        : election.leader
                          ? 'Leading Election'
                          : 'Leader Election'}
                  </span>
                </>
              )}
            </div>

            {election.leader ? (
              <div className="flex flex-wrap items-baseline gap-3">
                <span className="font-display text-2xl sm:text-3xl font-extrabold text-yellow-300">
                  {election.leader.fullName}
                </span>
                <span className="font-mono text-sm font-bold text-blue-100 tabular-nums">
                  {election.leader.studentId}
                </span>
              </div>
            ) : (
              <p className="text-base font-bold text-white/95">No votes yet.</p>
            )}
          </div>

          {currentVoteCandidateId && (
            <div className="text-sm font-extrabold text-white bg-white/15 border border-white/30 rounded-xl px-4 py-2.5">
              Your Vote:{' '}
              <span className="text-yellow-300 font-extrabold">
                {election.standings.find(
                  (s) => s.student.studentId === currentVoteCandidateId,
                )?.student.fullName ?? currentVoteCandidateId}
              </span>
            </div>
          )}
        </div>
      </div>

      {voteError && (
        <div
          role="alert"
          className="text-base font-extrabold text-white bg-[#DC2626] rounded-xl px-4 py-3.5"
        >
          {voteError}
        </div>
      )}

      {/* Group Member Roster */}
      <div className="bg-white border-2 border-blue-200 rounded-2xl overflow-hidden shadow-xs">
        <div className="divide-y divide-blue-100">
          {election.standings.map((entry, idx) => {
            const isSelf = entry.student.studentId === currentStudent.studentId;
            const isMyVote = currentVoteCandidateId === entry.student.studentId;
            const voteRatio =
              election.totalMembers > 0
                ? Math.round((entry.votes / election.totalMembers) * 100)
                : 0;

            return (
              <motion.div
                key={entry.student.studentId}
                data-testid={`roster-row-${entry.student.studentId}`}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2, delay: idx * 0.02 }}
                className={`p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 transition-colors ${
                  isSelf
                    ? 'bg-yellow-50/90'
                    : entry.isLeader
                      ? 'bg-blue-50/80'
                      : 'hover:bg-blue-50/40'
                }`}
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-mono text-sm font-extrabold text-slate-500 w-6 tabular-nums">
                      {idx + 1}.
                    </span>
                    <span
                      className={`font-extrabold text-base sm:text-lg ${
                        isSelf
                          ? 'bg-yellow-300 text-slate-950 px-2.5 py-0.5 rounded-md'
                          : 'text-slate-950'
                      }`}
                    >
                      {entry.student.fullName}
                    </span>
                    {isSelf && (
                      <span className="text-sm font-extrabold text-[#1D4ED8]">(You)</span>
                    )}
                    {entry.isLeader && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 text-xs font-extrabold rounded-md bg-[#4189DD] text-white whitespace-nowrap">
                        <Award className="w-3.5 h-3.5 text-yellow-300" aria-hidden="true" />
                        <span>{entry.isTied ? 'Tied Lead' : 'Leader'}</span>
                      </span>
                    )}
                    {!entry.isLeader && entry.isTied && (
                      <span className="inline-flex items-center px-2.5 py-0.5 text-xs font-extrabold rounded-md bg-[#DC2626] text-white whitespace-nowrap">
                        Tied
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-3 pl-8">
                    <span className="font-mono text-sm font-bold text-slate-700 tabular-nums">
                      {entry.student.studentId}
                    </span>
                    <span className="font-mono text-sm font-extrabold text-[#1D4ED8] tabular-nums">
                      {entry.votes} {entry.votes === 1 ? 'vote' : 'votes'}
                    </span>
                    <div className="hidden sm:block flex-1 max-w-[160px] h-2 bg-blue-100 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#4189DD] rounded-full transition-all duration-300"
                        style={{ width: `${voteRatio}%` }}
                      />
                    </div>
                  </div>
                </div>

                <div className="pl-8 sm:pl-0 shrink-0">
                  {election.isLocked || Boolean(currentVoteCandidateId) ? (
                    <span
                      className={`inline-flex items-center gap-1.5 text-sm font-extrabold px-4 py-2 rounded-xl ${
                        isMyVote
                          ? 'bg-emerald-600 text-white'
                          : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {isMyVote ? (
                        <>
                          <Check className="w-4 h-4" aria-hidden="true" />
                          <span>Voted</span>
                        </>
                      ) : (
                        <>
                          <Lock className="w-4 h-4 text-[#DC2626]" aria-hidden="true" />
                          <span>Locked</span>
                        </>
                      )}
                    </span>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleVote(entry.student.studentId)}
                      disabled={votingForId === entry.student.studentId}
                      aria-label={`Vote for ${entry.student.fullName} as Group Leader`}
                      className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-extrabold rounded-xl border-2 transition-all whitespace-nowrap min-h-[42px] bg-white border-blue-300 text-[#1D4ED8] hover:bg-[#4189DD] hover:text-white hover:border-[#4189DD] disabled:opacity-60"
                    >
                      <Vote className="w-4 h-4" aria-hidden="true" />
                      <span>
                        {votingForId === entry.student.studentId ? 'Saving...' : 'Vote'}
                      </span>
                    </button>
                  )}
                </div>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
