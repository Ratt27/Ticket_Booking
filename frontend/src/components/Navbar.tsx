import { CalendarDays, LogOut, ShieldCheck, Ticket, User as UserIcon } from 'lucide-react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export function Navbar() {
  const { user, logout } = useAuth();

  if (!user) return null;

  const linkClass = ({ isActive }: { isActive: boolean }) =>
    `flex items-center gap-2 rounded-[8px] px-3.5 py-2 text-sm font-semibold transition-colors duration-150 ${
      isActive
        ? 'bg-[#C85A32] text-[#FFFFFF] shadow-sm shadow-[#C85A32]/20'
        : 'text-[#1F1D1A] hover:bg-[#EAE4DB] hover:text-[#A84724]'
    }`;

  return (
    <header className="sticky top-0 z-40 border-b border-[#E2DDD5] bg-[#FAF8F5]/95 backdrop-blur-md">
      <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-3.5 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <NavLink to="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-[8px] bg-[#C85A32] shadow-sm shadow-[#C85A32]/25">
              <Ticket className="h-5 w-5 text-[#FFFFFF]" strokeWidth={1.75} />
            </span>
            <div>
              <span className="font-display text-xl font-bold tracking-tight text-[#1F1D1A]">
                EventHub
              </span>
              <span className="ml-2 hidden rounded-full border border-[#E2DDD5] bg-[#F2EFE9] px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-[#6E685F] sm:inline-block">
                Box Office
              </span>
            </div>
          </NavLink>

          <nav className="flex items-center gap-1.5" aria-label="Primary Navigation">
            <NavLink to="/" end className={linkClass}>
              <CalendarDays className="h-4 w-4" strokeWidth={1.75} />
              <span>Events</span>
            </NavLink>
            <NavLink to="/bookings" className={linkClass}>
              <Ticket className="h-4 w-4" strokeWidth={1.75} />
              <span>My Bookings</span>
            </NavLink>
            {user.role === 'admin' && (
              <NavLink to="/admin" className={linkClass}>
                <ShieldCheck className="h-4 w-4" strokeWidth={1.75} />
                <span>Admin Console</span>
              </NavLink>
            )}
          </nav>
        </div>

        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2.5 rounded-full border border-[#E2DDD5] bg-[#F2EFE9] px-3 py-1.5">
            <span className="flex h-6 w-6 items-center justify-center rounded-full bg-[#FAF8F5] text-[#C85A32]">
              <UserIcon className="h-3.5 w-3.5" strokeWidth={1.75} />
            </span>
            <span className="text-sm font-medium text-[#1F1D1A]">{user.name}</span>
            <span
              className={`rounded-full border px-2 py-0.5 text-[11px] font-semibold uppercase tracking-wide ${
                user.role === 'admin'
                  ? 'border-[#C85A32]/30 bg-[#C85A32]/12 text-[#8F3718]'
                  : 'border-[#2E6648]/30 bg-[#2E6648]/12 text-[#1F4A33]'
              }`}
            >
              {user.role}
            </span>
          </div>

          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-[8px] border border-[#E2DDD5] bg-[#F2EFE9] px-3 py-2 text-sm font-medium text-[#1F1D1A] transition-colors duration-150 hover:border-[#C85A32]/40 hover:bg-[#EAE4DB] hover:text-[#A84724]"
          >
            <LogOut className="h-4 w-4" strokeWidth={1.75} />
            <span className="hidden sm:inline">Sign Out</span>
          </button>
        </div>
      </div>
    </header>
  );
}
