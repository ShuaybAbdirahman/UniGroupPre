import type { Student } from '../types/unigroup';
import { BrandLogo } from './BrandLogo';

export type ActiveRoute = 'practice' | 'election' | 'admin' | 'login';

interface TopBarProps {
  currentStudent: Student | null;
  activeRoute: ActiveRoute;
  onNavigate: (route: ActiveRoute) => void;
  onSignOut: () => void;
}

export function TopBar({
  currentStudent,
  activeRoute,
  onNavigate,
  onSignOut,
}: TopBarProps) {
  return (
    <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-blue-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 sm:h-18 flex items-center justify-between gap-6">
        <button
          type="button"
          onClick={() => onNavigate(currentStudent ? 'practice' : 'login')}
          aria-label="UniGroup Prep Home"
          className="focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4189DD] rounded-lg"
        >
          <BrandLogo />
        </button>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-7 text-base font-extrabold text-slate-700"
        >
          {currentStudent ? (
            <>
              <button
                type="button"
                onClick={() => onNavigate('practice')}
                className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors ${
                  activeRoute === 'practice'
                    ? 'text-[#1D4ED8] border-[#4189DD]'
                    : 'border-transparent hover:text-[#1D4ED8]'
                }`}
              >
                Questions
              </button>
              <button
                type="button"
                onClick={() => onNavigate('election')}
                className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors ${
                  activeRoute === 'election'
                    ? 'text-[#1D4ED8] border-[#4189DD]'
                    : 'border-transparent hover:text-[#1D4ED8]'
                }`}
              >
                Leader Election
              </button>
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors ${
                  activeRoute === 'admin'
                    ? 'text-[#DC2626] border-[#DC2626]'
                    : 'border-transparent hover:text-[#DC2626]'
                }`}
              >
                Admin
              </button>
            </>
          ) : (
            <>
              <button
                type="button"
                onClick={() => onNavigate('login')}
                className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors ${
                  activeRoute === 'login'
                    ? 'text-[#1D4ED8] border-[#4189DD]'
                    : 'border-transparent hover:text-[#1D4ED8]'
                }`}
              >
                Assignment Helper
              </button>
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className={`whitespace-nowrap shrink-0 py-1.5 border-b-2 transition-colors ${
                  activeRoute === 'admin'
                    ? 'text-[#DC2626] border-[#DC2626]'
                    : 'border-transparent hover:text-[#DC2626]'
                }`}
              >
                Admin
              </button>
            </>
          )}
        </nav>

        <div className="flex items-center shrink-0">
          {currentStudent ? (
            <button
              type="button"
              onClick={onSignOut}
              className="px-4 py-2 text-sm font-extrabold text-white bg-[#DC2626] hover:bg-red-700 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
            >
              Sign Out
            </button>
          ) : activeRoute === 'admin' ? (
            <button
              type="button"
              onClick={() => onNavigate('login')}
              className="px-4 py-2 text-sm font-extrabold text-white bg-[#4189DD] hover:bg-blue-700 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
            >
              Student Login
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onNavigate('admin')}
              className="px-4 py-2 text-sm font-extrabold text-white bg-[#DC2626] hover:bg-red-700 rounded-lg transition-colors whitespace-nowrap shrink-0 min-h-[42px]"
            >
              Admin
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
