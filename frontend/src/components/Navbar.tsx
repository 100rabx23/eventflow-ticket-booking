import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Calendar, LogOut, MapPin, Menu, ShieldCheck, Ticket, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

export const INDIAN_CITIES = [
  'All Cities',
  'Mumbai',
  'Bengaluru',
  'Delhi NCR',
  'Hyderabad',
  'Pune',
  'Chennai',
];

interface NavbarProps {
  selectedCity?: string;
  onCityChange?: (city: string) => void;
}

export function Navbar({ selectedCity = 'All Cities', onCityChange }: NavbarProps) {
  const { user, isAdmin, logout } = useAuth();
  const navigate = useNavigate();
  const [mobileOpen, setMobileOpen] = useState(false);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-[#F84464]/15 text-[#F84464]'
        : 'text-slate-300 hover:text-white hover:bg-white/10'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#1F2533] text-white shadow-sm">
      <div className="mx-auto flex h-16 max-w-[1440px] items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-6">
          <Link to="/" className="flex items-center gap-2.5">
            <img
              src={`${import.meta.env.BASE_URL}logo.jpg`}
              alt="EventFlow logo"
              className="h-9 w-9 rounded-lg object-cover ring-1 ring-white/15"
            />
            <div className="leading-tight">
              <span className="text-base font-bold tracking-tight text-white">
                Event<span className="text-[#F84464]">Flow</span>
              </span>
              <span className="block text-[10px] font-medium uppercase tracking-widest text-slate-400">
                India Live
              </span>
            </div>
          </Link>

          <nav className="hidden items-center gap-1 md:flex">
            <NavLink to="/" end className={navLinkClass}>
              <Calendar className="h-4 w-4" />
              Events
            </NavLink>
            {!isAdmin && (
              <NavLink to="/bookings" className={navLinkClass}>
                <Ticket className="h-4 w-4" />
                My Bookings
              </NavLink>
            )}
            {isAdmin && (
              <NavLink to="/admin" className={navLinkClass}>
                <ShieldCheck className="h-4 w-4" />
                Admin
              </NavLink>
            )}
          </nav>
        </div>

        <div className="hidden items-center gap-3 md:flex">
          {onCityChange && (
            <div className="relative flex items-center">
              <MapPin className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-[#F84464]" />
              <select
                aria-label="Select city"
                value={selectedCity}
                onChange={(e) => onCityChange(e.target.value)}
                className="rounded-lg border border-white/15 bg-[#2B3148] py-1.5 pl-8 pr-3 text-xs font-medium text-white focus:border-[#F84464] focus:outline-none"
              >
                {INDIAN_CITIES.map((city) => (
                  <option key={city} value={city} className="bg-[#1F2533] text-white">
                    {city}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="flex items-center gap-2 rounded-full border border-white/15 bg-[#2B3148] px-3 py-1">
            <span className="text-xs font-medium text-slate-100">
              {user?.name}
            </span>
            {isAdmin && (
              <span className="rounded-full bg-[#F84464]/20 px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-[#F84464]">
                Admin
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 rounded-lg border border-white/15 bg-transparent px-3 py-1.5 text-xs font-medium text-slate-200 transition-colors hover:bg-white/10 hover:text-white"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sign out
          </button>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          className="inline-flex items-center justify-center rounded-lg p-2 text-slate-300 hover:bg-white/10 md:hidden"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-white/10 bg-[#2B3148] px-4 py-3 md:hidden">
          <div className="flex flex-col gap-1.5">
            {onCityChange && (
              <select
                aria-label="Select city mobile"
                value={selectedCity}
                onChange={(e) => onCityChange(e.target.value)}
                className="mb-2 rounded-lg border border-white/15 bg-[#1F2533] px-3 py-2 text-xs font-medium text-white"
              >
                {INDIAN_CITIES.map((city) => (
                  <option key={city} value={city}>
                    {city}
                  </option>
                ))}
              </select>
            )}
            <NavLink
              to="/"
              end
              className={navLinkClass}
              onClick={() => setMobileOpen(false)}
            >
              <Calendar className="h-4 w-4" />
              Events
            </NavLink>
            {!isAdmin && (
              <NavLink
                to="/bookings"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <Ticket className="h-4 w-4" />
                My Bookings
              </NavLink>
            )}
            {isAdmin && (
              <NavLink
                to="/admin"
                className={navLinkClass}
                onClick={() => setMobileOpen(false)}
              >
                <ShieldCheck className="h-4 w-4" />
                Admin
              </NavLink>
            )}
            <div className="mt-2 flex items-center justify-between border-t border-white/10 pt-3">
              <span className="text-xs font-medium text-slate-300">
                Signed in as {user?.name}
              </span>
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-white hover:bg-white/10"
              >
                <LogOut className="h-3.5 w-3.5" />
                Sign out
              </button>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
