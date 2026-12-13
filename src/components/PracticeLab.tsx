import {
  BookOpen,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Circle,
  ClipboardCheck,
  CopyCheck,
  ListChecks,
  Save,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useState } from 'react';
import type { AssignmentQuestion, QuestionPractice } from '../types/unigroup';

interface PracticeLabProps {
  questions: AssignmentQuestion[];
  progressMap: Record<string, QuestionPractice>;
  onSavePractice: (
    questionId: string,
    update: Partial<QuestionPractice>,
  ) => Promise<void>;
}

interface QuestionCardProps {
  question: AssignmentQuestion;
  index: number;
  saved: QuestionPractice | undefined;
  onSave: (update: Partial<QuestionPractice>) => Promise<void>;
}

function QuestionCard({ question, index, saved, onSave }: QuestionCardProps) {
  const [draftAnswer, setDraftAnswer] = useState(saved?.draftAnswer ?? '');
  const [selfEvalNote, setSelfEvalNote] = useState(saved?.selfEvalNote ?? '');
  const [checkedRubric, setCheckedRubric] = useState<boolean[]>(() =>
    question.checklistItems.map((_, idx) => Boolean(saved?.checkedRubric?.[idx])),
  );
  const [isReady, setIsReady] = useState(Boolean(saved?.isReady));
  const [showChecklist, setShowChecklist] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);

  useEffect(() => {
    setDraftAnswer(saved?.draftAnswer ?? '');
    setSelfEvalNote(saved?.selfEvalNote ?? '');
    setCheckedRubric(
      question.checklistItems.map((_, idx) => Boolean(saved?.checkedRubric?.[idx])),
    );
    setIsReady(Boolean(saved?.isReady));
  }, [saved, question.checklistItems]);

  const checkedCount = checkedRubric.filter(Boolean).length;
  const hasUnsavedChanges =
    draftAnswer !== (saved?.draftAnswer ?? '') ||
    selfEvalNote !== (saved?.selfEvalNote ?? '');

  async function persistChanges(nextOverrides?: Partial<QuestionPractice>) {
    setSaving(true);
    setSaveMessage(null);
    try {
      await onSave({
        draftAnswer,
        selfEvalNote,
        checkedRubric,
        isReady,
        ...nextOverrides,
      });
      setSaveMessage('Saved');
      window.setTimeout(() => setSaveMessage(null), 2000);
    } finally {
      setSaving(false);
    }
  }

  async function handleToggleCheck(idx: number) {
    const nextChecks = checkedRubric.map((val, i) => (i === idx ? !val : val));
    setCheckedRubric(nextChecks);
    await persistChanges({ checkedRubric: nextChecks });
  }

  async function handleToggleReady() {
    const nextReady = !isReady;
    setIsReady(nextReady);
    await persistChanges({ isReady: nextReady });
  }

  async function handleUseOfficialAnswer() {
    if (!question.modelAnswer) return;
    setDraftAnswer(question.modelAnswer);
    await persistChanges({ draftAnswer: question.modelAnswer });
  }

  return (
    <motion.article
      id={`studio-question-${question.number}`}
      data-testid={`question-card-${question.id}`}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3, delay: index * 0.04, ease: [0.16, 1, 0.3, 1] }}
      className={`bg-white border-2 rounded-2xl p-5 sm:p-7 space-y-5 shadow-xs transition-colors ${
        isReady ? 'border-emerald-400' : 'border-blue-200'
      }`}
    >
      {/* Question Header */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="flex items-start gap-3.5 min-w-0 flex-1">
          <span
            className={`font-mono text-base font-extrabold w-10 h-10 rounded-xl inline-flex items-center justify-center shrink-0 ${
              isReady
                ? 'bg-emerald-600 text-white'
                : 'bg-[#4189DD] text-white'
            }`}
          >
            {String(question.number).padStart(2, '0')}
          </span>
          <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950 leading-snug pt-0.5">
            {question.prompt}
          </h3>
        </div>

        <button
          type="button"
          onClick={handleToggleReady}
          disabled={saving}
          aria-pressed={isReady}
          className={`inline-flex items-center gap-2 px-4 py-2.5 text-sm font-extrabold rounded-xl border transition-all whitespace-nowrap shrink-0 min-h-[44px] ${
            isReady
              ? 'bg-emerald-600 border-emerald-600 text-white hover:bg-emerald-700'
              : 'bg-blue-50 border-blue-200 text-[#1D4ED8] hover:bg-blue-100'
          }`}
        >
          {isReady ? (
            <>
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Ready</span>
            </>
          ) : (
            <>
              <Circle className="w-4 h-4 text-[#4189DD]" aria-hidden="true" />
              <span>Mark Ready</span>
            </>
          )}
        </button>
      </div>

      {/* Direct Answer */}
      {question.modelAnswer && (
        <div className="bg-blue-50/85 border-2 border-[#4189DD]/35 rounded-2xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2.5">
            <div className="inline-flex items-center gap-2 text-sm sm:text-base font-extrabold text-[#1D4ED8]">
              <BookOpen className="w-4 h-4 text-[#4189DD]" aria-hidden="true" />
              <span>Answer</span>
            </div>
            <button
              type="button"
              onClick={handleUseOfficialAnswer}
              disabled={saving}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs sm:text-sm font-extrabold text-white bg-[#1D4ED8] hover:bg-blue-800 rounded-xl transition-colors whitespace-nowrap min-h-[38px]"
            >
              <CopyCheck className="w-4 h-4" aria-hidden="true" />
              <span>Copy Answer</span>
            </button>
          </div>
          <div className="text-base sm:text-[17px] font-semibold text-slate-900 leading-relaxed whitespace-pre-wrap">
            {question.modelAnswer}
          </div>
        </div>
      )}

      {/* Student Practice Draft Box */}
      <div className="space-y-3">
        <label
          htmlFor={`draft-${question.id}`}
          className="block text-sm font-extrabold text-slate-800"
        >
          Practice Draft
        </label>
        <textarea
          id={`draft-${question.id}`}
          aria-label={`Answer for Question ${question.number}`}
          rows={4}
          value={draftAnswer}
          onChange={(e) => setDraftAnswer(e.target.value)}
          onBlur={() => {
            if (hasUnsavedChanges) {
              void persistChanges();
            }
          }}
          placeholder="Write or customize your practice answer..."
          className="w-full px-4 py-3.5 text-base font-semibold bg-blue-50/35 border-2 border-blue-200 rounded-xl text-slate-950 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-[#4189DD] resize-y transition-colors leading-relaxed"
        />

        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => setShowChecklist((prev) => !prev)}
              aria-expanded={showChecklist}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 text-sm font-extrabold text-slate-800 bg-slate-100 hover:bg-blue-50 hover:text-[#1D4ED8] rounded-xl transition-colors min-h-[40px]"
            >
              <ListChecks className="w-4 h-4 text-[#4189DD]" aria-hidden="true" />
              <span>
                Self-Check ({checkedCount}/{question.checklistItems.length})
              </span>
              {showChecklist ? (
                <ChevronUp className="w-4 h-4" aria-hidden="true" />
              ) : (
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              )}
            </button>

            {saveMessage && (
              <span className="text-sm font-extrabold text-emerald-700">{saveMessage}</span>
            )}
          </div>

          <button
            type="button"
            onClick={() => persistChanges()}
            disabled={saving}
            className="inline-flex items-center gap-2 px-5 py-2.5 text-sm font-extrabold text-white bg-[#4189DD] hover:bg-blue-700 disabled:opacity-60 rounded-xl transition-colors whitespace-nowrap min-h-[42px]"
          >
            <Save className="w-4 h-4" aria-hidden="true" />
            <span>{saving ? 'Saving...' : 'Save'}</span>
          </button>
        </div>
      </div>

      {/* Self-Check Checklist */}
      {showChecklist && (
        <div className="bg-blue-50/70 border border-blue-200 rounded-xl p-4 space-y-3">
          <div className="space-y-2.5">
            {question.checklistItems.map((item, idx) => (
              <label
                key={idx}
                className="flex items-start gap-2.5 text-sm sm:text-base font-bold text-slate-800 cursor-pointer"
              >
                <input
                  type="checkbox"
                  checked={Boolean(checkedRubric[idx])}
                  onChange={() => handleToggleCheck(idx)}
                  className="mt-1 w-4 h-4 rounded border-blue-300 text-[#4189DD] focus:ring-[#4189DD]"
                />
                <span className={checkedRubric[idx] ? 'line-through text-slate-400' : ''}>
                  {item}
                </span>
              </label>
            ))}
          </div>

          <input
            id={`note-${question.id}`}
            type="text"
            aria-label={`Self-note for Question ${question.number}`}
            value={selfEvalNote}
            onChange={(e) => setSelfEvalNote(e.target.value)}
            onBlur={() => {
              if (hasUnsavedChanges) {
                void persistChanges();
              }
            }}
            placeholder="Personal note..."
            className="w-full px-3.5 py-2.5 text-sm font-bold bg-white border border-blue-200 rounded-lg text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-[#4189DD] min-h-[42px]"
          />
        </div>
      )}
    </motion.article>
  );
}

export function PracticeLab({
  questions,
  progressMap,
  onSavePractice,
}: PracticeLabProps) {
  const [viewMode, setViewMode] = useState<'studio' | 'summary'>('studio');
  const [focusedQuestionNumber, setFocusedQuestionNumber] = useState<number | 'all'>('all');

  const visibleQuestions =
    focusedQuestionNumber === 'all'
      ? questions
      : questions.filter((q) => q.number === focusedQuestionNumber);

  return (
    <section aria-labelledby="practice-lab-heading" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2
          id="practice-lab-heading"
          className="font-display text-2xl sm:text-3xl font-extrabold text-slate-950"
        >
          4 Assignment Questions
        </h2>

        <div
          role="tablist"
          aria-label="Question studio view"
          className="inline-flex items-center gap-1 p-1 bg-blue-100/80 border border-blue-200 rounded-xl"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'studio'}
            onClick={() => setViewMode('studio')}
            className={`px-4 py-2 text-sm font-extrabold rounded-lg transition-colors whitespace-nowrap min-h-[40px] ${
              viewMode === 'studio'
                ? 'bg-[#4189DD] text-white shadow-xs'
                : 'text-slate-800 hover:text-[#1D4ED8]'
            }`}
          >
            Questions & Answers
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'summary'}
            onClick={() => setViewMode('summary')}
            className={`inline-flex items-center gap-1.5 px-4 py-2 text-sm font-extrabold rounded-lg transition-colors whitespace-nowrap min-h-[40px] ${
              viewMode === 'summary'
                ? 'bg-[#4189DD] text-white shadow-xs'
                : 'text-slate-800 hover:text-[#1D4ED8]'
            }`}
          >
            <ClipboardCheck className="w-4 h-4" aria-hidden="true" />
            <span>Review Sheet</span>
          </button>
        </div>
      </div>

      {/* Crisp 4-Question Filter Bar */}
      {viewMode === 'studio' && (
        <div className="grid grid-cols-5 gap-2">
          <button
            type="button"
            onClick={() => setFocusedQuestionNumber('all')}
            className={`px-2.5 py-2.5 rounded-xl border-2 text-center transition-all min-h-[44px] ${
              focusedQuestionNumber === 'all'
                ? 'bg-[#4189DD] border-[#4189DD] text-white shadow-xs'
                : 'bg-white border-blue-200 text-slate-900 hover:border-[#4189DD]'
            }`}
          >
            <div className="font-mono text-sm font-extrabold">All 4</div>
          </button>

          {questions.map((q) => {
            const entry = progressMap[q.id];
            const isSelected = focusedQuestionNumber === q.number;
            const ready = Boolean(entry?.isReady);
            const hasDraft = Boolean(entry?.draftAnswer?.trim());

            return (
              <button
                key={q.id}
                type="button"
                onClick={() => setFocusedQuestionNumber(q.number)}
                className={`px-2.5 py-2.5 rounded-xl border-2 text-center transition-all min-h-[44px] ${
                  isSelected
                    ? 'bg-[#4189DD] border-[#4189DD] text-white shadow-xs'
                    : ready
                      ? 'bg-emerald-50 border-emerald-400 text-emerald-950'
                      : 'bg-white border-blue-200 text-slate-900 hover:border-[#4189DD]'
                }`}
              >
                <div className="flex items-center justify-center gap-1.5">
                  <span className="font-mono text-sm font-extrabold">Q{q.number}</span>
                  <span
                    className={`w-2.5 h-2.5 rounded-full ${
                      isSelected
                        ? 'bg-yellow-300'
                        : ready
                          ? 'bg-emerald-600'
                          : hasDraft
                            ? 'bg-yellow-400'
                            : 'bg-[#DC2626]'
                    }`}
                    aria-hidden="true"
                  />
                </div>
              </button>
            );
          })}
        </div>
      )}

      {viewMode === 'studio' ? (
        <div className="space-y-5">
          {visibleQuestions.map((question, idx) => (
            <QuestionCard
              key={question.id}
              question={question}
              index={idx}
              saved={progressMap[question.id]}
              onSave={(update) => onSavePractice(question.id, update)}
            />
          ))}
        </div>
      ) : (
        <div className="bg-white border-2 border-blue-200 rounded-2xl p-6 sm:p-8 space-y-6 shadow-xs">
          <div className="divide-y divide-blue-100">
            {questions.map((q) => {
              const entry = progressMap[q.id];
              const displayAnswer = entry?.draftAnswer?.trim()
                ? entry.draftAnswer
                : q.modelAnswer || 'No answer saved yet.';

              return (
                <div key={q.id} className="py-6 first:pt-0 last:pb-0 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-mono text-sm font-extrabold text-[#1D4ED8]">
                      Question {String(q.number).padStart(2, '0')}
                    </span>
                    <span
                      className={`text-sm font-extrabold ${
                        entry?.isReady ? 'text-emerald-700' : 'text-[#DC2626]'
                      }`}
                    >
                      {entry?.isReady ? 'Ready' : 'Open'}
                    </span>
                  </div>
                  <h3 className="font-display text-xl sm:text-2xl font-extrabold text-slate-950">
                    {q.prompt}
                  </h3>
                  <div className="text-base font-semibold text-slate-900 leading-relaxed whitespace-pre-wrap bg-blue-50/50 border border-blue-100 rounded-xl p-4">
                    {displayAnswer}
                  </div>
                  {entry?.selfEvalNote?.trim() && (
                    <p className="text-sm text-[#1D4ED8] bg-blue-50 rounded-lg px-3.5 py-2.5 font-bold">
                      {entry.selfEvalNote}
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </section>
  );
}
