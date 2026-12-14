import { CalendarClock, CheckCircle2, Lock } from 'lucide-react';
import { useEffect, useState } from 'react';
import { formatCountdown } from '../utils/groupLogic';

interface CountdownBannerProps {
  deadlineIso: string;
  compact?: boolean;
  tone?: 'light' | 'dark';
  forceClosed?: boolean;
}

export function CountdownBanner({
  deadlineIso,
  compact = false,
  tone = 'light',
  forceClosed = false,
}: CountdownBannerProps) {
  const [nowMs, setNowMs] = useState(() => Date.now());

  useEffect(() => {
    const id = window.setInterval(() => {
      setNowMs(Date.now());
    }, 1000);
    return () => window.clearInterval(id);
  }, []);

  const parts = formatCountdown(deadlineIso, nowMs);
  const isClosed = forceClosed || parts.expired;
  const formattedTarget = Number.isNaN(Date.parse(deadlineIso))
    ? 'Unscheduled'
    : new Intl.DateTimeFormat('en-US', {
        weekday: 'long',
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }).format(new Date(deadlineIso));

  const isUrgent = !isClosed && parts.days === 0 && parts.hours < 24;
  const isDark = tone === 'dark';

  return (
    <div
      className={`${
        isDark
          ? 'bg-white/12 border border-white/25 text-white backdrop-blur-sm'
          : 'bg-blue-50 border border-blue-200 text-slate-900'
      } rounded-xl ${compact ? 'p-4' : 'p-5'}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-2.5 mb-3">
        <div
          className={`flex flex-wrap items-center gap-x-2 gap-y-0.5 text-sm font-extrabold ${
            isDark ? 'text-white' : 'text-slate-800'
          }`}
        >
          <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
            <CalendarClock
              className={`w-4 h-4 shrink-0 ${isDark ? 'text-yellow-300' : 'text-[#4189DD]'}`}
              aria-hidden="true"
            />
            <span>Due Date:</span>
          </span>
          <span
            className={`font-mono tabular-nums whitespace-nowrap ${
              isDark ? 'text-yellow-300 font-extrabold' : 'text-[#1D4ED8] font-extrabold'
            }`}
          >
            {formattedTarget}
          </span>
        </div>

        {isClosed ? (
          <span
            className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold ${
              isDark ? 'text-white bg-[#DC2626] px-3 py-1 rounded-lg' : 'text-[#DC2626]'
            }`}
          >
            <Lock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Closed</span>
          </span>
        ) : isUrgent ? (
          <span
            className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold ${
              isDark ? 'text-white bg-[#DC2626] px-2.5 py-0.5 rounded-md' : 'text-[#DC2626]'
            }`}
          >
            <CalendarClock className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Final 24h</span>
          </span>
        ) : (
          <span
            className={`inline-flex items-center gap-1.5 text-xs sm:text-sm font-extrabold ${
              isDark ? 'text-yellow-300' : 'text-emerald-700'
            }`}
          >
            <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
            <span>Open</span>
          </span>
        )}
      </div>

      {isClosed ? (
        <div
          className={`text-sm sm:text-base font-extrabold rounded-lg px-4 py-3 ${
            isDark
              ? 'bg-[#DC2626]/90 text-white border border-red-300/50'
              : 'bg-red-50 text-[#DC2626] border border-red-200'
          }`}
        >
          {forceClosed
            ? 'This application is currently closed.'
            : 'Deadline reached. Leader voting is locked.'}
        </div>
      ) : (
        <div className="grid grid-cols-4 gap-2 sm:gap-3" aria-label="Countdown to target date">
          {[
            { label: 'Days', value: parts.days },
            { label: 'Hours', value: parts.hours },
            { label: 'Minutes', value: parts.minutes },
            { label: 'Seconds', value: parts.seconds },
          ].map((item) => (
            <div
              key={item.label}
              className={`rounded-lg px-2 py-2.5 text-center ${
                isDark
                  ? 'bg-blue-950/60 border border-white/25'
                  : 'bg-white border border-blue-200 shadow-xs'
              }`}
            >
              <div
                className={`font-mono text-2xl sm:text-3xl font-extrabold tabular-nums leading-tight ${
                  isDark ? 'text-yellow-300' : 'text-[#1D4ED8]'
                }`}
              >
                {String(item.value).padStart(2, '0')}
              </div>
              <div
                className={`text-xs font-extrabold mt-0.5 ${
                  isDark ? 'text-blue-100' : 'text-slate-700'
                }`}
              >
                {item.label}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
