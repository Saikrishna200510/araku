import React, { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Bell,
  Compass,
  Gamepad2,
  Image,
  LogIn,
  LogOut,
  MapPin,
  Menu,
  Moon,
  Radio,
  ShieldCheck,
  Sparkles,
  Sun,
  Users,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useSocket } from '../../context/SocketContext';

const NAV_LINKS = [
  { to: '/members', label: 'Gang', icon: Users },
  { to: '/itinerary', label: 'Itinerary', icon: MapPin },
  { to: '/gallery', label: 'Gallery', icon: Image },
  { to: '/games', label: 'Games', icon: Gamepad2, highlight: true },
  { to: '/budget', label: 'Budget', icon: Wallet },
  { to: '/feed', label: 'Live Feed', icon: Radio },
  { to: '/food', label: 'Food', icon: UtensilsCrossed },
  { to: '/extras', label: 'Extras', icon: Sparkles },
];

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const { connected, notifications } = useSocket();
  const [mobileOpen, setMobileOpen] = useState(false);
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header className="sticky top-0 z-40 border-b border-white/30 dark:border-slate-800/80 bg-white/80 dark:bg-slate-950/85 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-3">
        <Link to="/" className="flex items-center gap-2.5 shrink-0">
          <div className="w-9 h-9 rounded-xl adventure-gradient flex items-center justify-center text-white shadow-md">
            <Compass className="w-5 h-5" />
          </div>
          <div className="leading-tight">
            <div className="font-display font-black text-base tracking-tight text-emerald-900 dark:text-white">
              ARAKU <span className="text-orange-500">2026</span>
            </div>
            <div className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 tracking-wider uppercase hidden sm:block">
              One Gang • One Journey
            </div>
          </div>
        </Link>

        {/* Desktop Navigation (visible only after joining gang) */}
        {isAuthenticated && (
          <nav className="hidden lg:flex items-center gap-1">
            {NAV_LINKS.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={({ isActive }) =>
                    `flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-semibold transition ${
                      isActive
                        ? 'bg-emerald-700 text-white shadow-md'
                        : item.highlight
                        ? 'text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-950/40'
                        : 'text-slate-700 dark:text-slate-300 hover:bg-emerald-50 dark:hover:bg-slate-800'
                    }`
                  }
                >
                  <Icon className="w-4 h-4" />
                  {item.label}
                </NavLink>
              );
            })}
            {isAdmin && (
              <NavLink
                to="/admin"
                className={({ isActive }) =>
                  `flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-sm font-semibold transition ${
                    isActive
                      ? 'bg-orange-500 text-white shadow-md'
                      : 'text-emerald-800 dark:text-emerald-300 bg-emerald-100/70 dark:bg-emerald-950/60 hover:bg-emerald-200/70'
                  }`
                }
              >
                <ShieldCheck className="w-4 h-4" />
                Admin
              </NavLink>
            )}
          </nav>
        )}

        {/* Right Controls */}
        <div className="flex items-center gap-2">
          <span
            title={connected ? 'Real-time Socket Connected' : 'Connecting...'}
            className={`hidden sm:inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-full ${
              connected
                ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300'
                : 'bg-slate-200 text-slate-600'
            }`}
          >
            <span className={`w-2 h-2 rounded-full ${connected ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
            Live
          </span>

          <button
            onClick={toggleTheme}
            className="p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
            aria-label="Toggle dark mode"
          >
            {dark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4 text-slate-700" />}
          </button>

          {isAuthenticated && (
            <Link
              to="/feed"
              className="relative p-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition"
              aria-label="Notifications"
            >
              <Bell className="w-4 h-4" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-orange-500 text-white text-[10px] font-bold flex items-center justify-center">
                  {unreadCount}
                </span>
              )}
            </Link>
          )}

          {isAuthenticated ? (
            <div className="flex items-center gap-2">
              <div className="hidden md:flex items-center gap-2 pl-2 pr-3 py-1 rounded-full bg-emerald-50 dark:bg-slate-800 border border-emerald-200/70 dark:border-slate-700">
                <img
                  src={user.avatar}
                  alt={user.name}
                  className="w-6 h-6 rounded-full object-cover"
                />
                <span className="text-xs font-bold max-w-[90px] truncate">{user.nickname || user.name}</span>
                {isAdmin && (
                  <span className="text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded bg-orange-500 text-white">
                    Admin
                  </span>
                )}
              </div>
              <button
                onClick={() => {
                  logout();
                  navigate('/auth');
                }}
                className="p-2 rounded-xl text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/50 transition"
                title="Sign out"
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          ) : (
            <Link
              to="/auth"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl warm-cta text-white text-xs sm:text-sm font-bold shadow-md hover:opacity-95 transition"
            >
              <LogIn className="w-4 h-4" />
              <span>Join Gang</span>
            </Link>
          )}

          {isAuthenticated && (
            <button
              onClick={() => setMobileOpen((o) => !o)}
              className="lg:hidden p-2 rounded-xl bg-slate-100 dark:bg-slate-800"
              aria-label="Toggle navigation menu"
            >
              {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          )}
        </div>
      </div>

      {/* Mobile Drawer */}
      {isAuthenticated && mobileOpen && (
        <div className="lg:hidden border-t border-slate-200 dark:border-slate-800 bg-white/95 dark:bg-slate-950/95 px-4 py-3 grid grid-cols-2 gap-2">
          {NAV_LINKS.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                onClick={() => setMobileOpen(false)}
                className={({ isActive }) =>
                  `flex items-center gap-2 px-3 py-2.5 rounded-xl text-sm font-semibold ${
                    isActive
                      ? 'bg-emerald-700 text-white'
                      : 'bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-200'
                  }`
                }
              >
                <Icon className="w-4 h-4" />
                {item.label}
              </NavLink>
            );
          })}
          {isAdmin && (
            <NavLink
              to="/admin"
              onClick={() => setMobileOpen(false)}
              className="col-span-2 flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-sm font-bold bg-orange-500 text-white"
            >
              <ShieldCheck className="w-4 h-4" /> Admin Dashboard
            </NavLink>
          )}
        </div>
      )}
    </header>
  );
}
