import React, { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Bell,
  Compass,
  Gamepad2,
  Home,
  Image,
  LogOut,
  MapPin,
  Moon,
  Radio,
  Settings,
  ShieldCheck,
  Sparkles,
  Sun,
  Trophy,
  Users,
  UtensilsCrossed,
  Wallet,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { useTheme } from '../../context/ThemeContext';
import { useSocket } from '../../context/SocketContext';

const MENU_ITEMS = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/members', label: 'Gang Members', icon: Users },
  { to: '/itinerary', label: 'Trip Itinerary', icon: MapPin },
  { to: '/gallery', label: 'Photo Gallery', icon: Image },
  { to: '/games', label: 'Games Zone', icon: Gamepad2 },
  { to: '/budget', label: 'Trip Budget', icon: Wallet },
  { to: '/feed', label: 'Live Feed', icon: Radio },
  { to: '/food', label: 'Food & Restaurants', icon: UtensilsCrossed },
  { to: '/extras', label: 'Extra Activities', icon: Sparkles },
  { to: '/extras#leaderboard', label: 'Leaderboard', icon: Trophy },
];

export default function SidebarNav() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const { dark, toggleTheme } = useTheme();
  const { connected, notifications } = useSocket();
  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [notifAlerts, setNotifAlerts] = useState(
    () => localStorage.getItem('araku_notif_alerts') !== 'false'
  );

  const location = useLocation();
  const navigate = useNavigate();

  const unreadCount = notifications.filter((n) => !n.read).length;

  // Close on Escape key
  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [open]);

  // Prevent background scrolling while sidebar is open
  useEffect(() => {
    if (open) {
      const prevOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = prevOverflow;
      };
    }
  }, [open]);

  // Close sidebar on route change
  useEffect(() => {
    setOpen(false);
  }, [location.pathname, location.hash]);

  const toggleNotifAlerts = () => {
    const next = !notifAlerts;
    setNotifAlerts(next);
    localStorage.setItem('araku_notif_alerts', String(next));
  };

  if (!isAuthenticated) {
    return (
      <button
        onClick={toggleTheme}
        className="fixed top-4 right-4 z-50 p-2.5 rounded-2xl bg-slate-900/60 backdrop-blur-xl border border-white/25 text-white shadow-xl hover:bg-slate-900/80 transition"
        aria-label="Toggle dark mode"
      >
        {dark ? <Sun className="w-5 h-5 text-amber-400" /> : <Moon className="w-5 h-5" />}
      </button>
    );
  }

  const isItemActive = (to) => {
    if (to === '/extras#leaderboard') {
      return location.pathname === '/extras' && location.hash === '#leaderboard';
    }
    if (to === '/extras') {
      return location.pathname === '/extras' && location.hash !== '#leaderboard';
    }
    return location.pathname === to;
  };

  return (
    <>
      {/* Fixed Top-Left Modern Hamburger Menu Button */}
      <motion.button
        type="button"
        onClick={() => setOpen((v) => !v)}
        whileHover={{ scale: 1.04 }}
        whileTap={{ scale: 0.96 }}
        aria-label={open ? 'Close navigation menu' : 'Open navigation menu'}
        aria-expanded={open}
        className="fixed top-4 left-4 z-50 w-12 h-12 rounded-2xl bg-emerald-950/55 dark:bg-slate-900/65 backdrop-blur-xl border border-white/25 text-white shadow-2xl shadow-emerald-950/30 hover:bg-emerald-900/80 transition flex flex-col items-center justify-center gap-1.5"
      >
        <motion.span
          animate={open ? { rotate: 45, y: 6 } : { rotate: 0, y: 0 }}
          transition={{ duration: 0.2 }}
          className="w-5 h-0.5 bg-white rounded-full block"
        />
        <motion.span
          animate={open ? { opacity: 0, scaleX: 0 } : { opacity: 1, scaleX: 1 }}
          transition={{ duration: 0.15 }}
          className="w-5 h-0.5 bg-orange-400 rounded-full block"
        />
        <motion.span
          animate={open ? { rotate: -45, y: -6 } : { rotate: 0, y: 0 }}
          transition={{ duration: 0.2 }}
          className="w-5 h-0.5 bg-white rounded-full block"
        />
        {unreadCount > 0 && !open && (
          <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-orange-500 text-white text-[10px] font-extrabold flex items-center justify-center shadow">
            {unreadCount}
          </span>
        )}
      </motion.button>

      {/* Slide-out Sidebar & Glass Backdrop */}
      <AnimatePresence>
        {open && (
          <>
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.22 }}
              onClick={() => setOpen(false)}
              className="fixed inset-0 z-40 bg-slate-950/60 backdrop-blur-sm"
            />

            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 280 }}
              className="fixed top-0 left-0 bottom-0 z-50 w-[280px] max-w-[85vw] md:w-[300px] bg-gradient-to-b from-emerald-950/95 via-[#0c3924]/95 to-slate-950/95 backdrop-blur-2xl border-r border-emerald-400/25 text-white shadow-2xl flex flex-col justify-between rounded-r-3xl overflow-hidden"
            >
              {/* Header */}
              <div className="p-5 pb-4 border-b border-white/15 flex items-center justify-between gap-2 shrink-0">
                <Link to="/" onClick={() => setOpen(false)} className="flex items-center gap-3 min-w-0">
                  <div className="w-10 h-10 rounded-2xl warm-cta flex items-center justify-center text-white shadow-lg shrink-0">
                    <Compass className="w-5 h-5" />
                  </div>
                  <div className="leading-tight truncate">
                    <div className="font-display font-black text-base tracking-tight text-white">
                      ARAKU <span className="text-orange-400">2026</span>
                    </div>
                    <div className="text-[10px] font-bold tracking-widest uppercase text-emerald-300/90">
                      ONE GANG. ONE JOURNEY.
                    </div>
                  </div>
                </Link>
                <button
                  onClick={() => setOpen(false)}
                  aria-label="Close sidebar"
                  className="p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Navigation Menu */}
              <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-1">
                {MENU_ITEMS.map((item) => {
                  const Icon = item.icon;
                  const active = isItemActive(item.to);
                  return (
                    <Link
                      key={item.to}
                      to={item.to}
                      onClick={() => setOpen(false)}
                      className={`flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition ${
                        active
                          ? 'bg-gradient-to-r from-orange-500 to-orange-600 text-white shadow-lg shadow-orange-600/25'
                          : 'text-emerald-50/90 hover:bg-white/10 hover:text-white'
                      }`}
                    >
                      <span className="flex items-center gap-3">
                        <Icon className={`w-4 h-4 ${active ? 'text-white' : 'text-emerald-300'}`} />
                        {item.label}
                      </span>
                      {item.to === '/feed' && unreadCount > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold">
                          {unreadCount}
                        </span>
                      )}
                    </Link>
                  );
                })}

                {/* Settings Item (Theme, Notifications & Admin link) */}
                <button
                  type="button"
                  onClick={() => setSettingsOpen((s) => !s)}
                  className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-2xl text-sm font-semibold transition ${
                    settingsOpen || location.pathname === '/admin'
                      ? 'bg-emerald-800/70 text-white border border-emerald-400/30'
                      : 'text-emerald-50/90 hover:bg-white/10 hover:text-white'
                  }`}
                >
                  <span className="flex items-center gap-3">
                    <Settings className="w-4 h-4 text-emerald-300" />
                    Settings
                  </span>
                  <span className="text-[10px] uppercase tracking-wider text-orange-300 font-bold">
                    {settingsOpen ? 'Hide' : 'Open'}
                  </span>
                </button>

                <AnimatePresence>
                  {settingsOpen && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden pl-3 pr-1 space-y-1.5 pt-1"
                    >
                      <button
                        type="button"
                        onClick={toggleTheme}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold transition"
                      >
                        <span className="flex items-center gap-2">
                          {dark ? <Sun className="w-3.5 h-3.5 text-amber-300" /> : <Moon className="w-3.5 h-3.5 text-sky-300" />}
                          {dark ? 'Switch to Light Mode' : 'Switch to Dark Mode'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={toggleNotifAlerts}
                        className="w-full flex items-center justify-between px-3 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold transition"
                      >
                        <span className="flex items-center gap-2">
                          <Bell className="w-3.5 h-3.5 text-orange-300" />
                          Live Notifications
                        </span>
                        <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${notifAlerts ? 'bg-emerald-500 text-slate-950' : 'bg-white/20'}`}>
                          {notifAlerts ? 'ON' : 'OFF'}
                        </span>
                      </button>

                      {isAdmin && (
                        <Link
                          to="/admin"
                          onClick={() => setOpen(false)}
                          className="w-full flex items-center gap-2 px-3 py-2 rounded-xl bg-orange-500/20 hover:bg-orange-500/35 border border-orange-400/40 text-orange-200 text-xs font-bold transition"
                        >
                          <ShieldCheck className="w-3.5 h-3.5 text-orange-400" />
                          Open Admin Dashboard
                        </Link>
                      )}
                    </motion.div>
                  )}
                </AnimatePresence>

                {isAdmin && !settingsOpen && (
                  <Link
                    to="/admin"
                    onClick={() => setOpen(false)}
                    className={`flex items-center gap-3 px-3.5 py-2.5 rounded-2xl text-sm font-bold transition ${
                      location.pathname === '/admin'
                        ? 'bg-orange-500 text-white shadow-lg'
                        : 'bg-emerald-800/50 text-orange-300 hover:bg-emerald-800/80 border border-emerald-500/30'
                    }`}
                  >
                    <ShieldCheck className="w-4 h-4" />
                    Admin Dashboard
                  </Link>
                )}
              </nav>

              {/* Bottom Profile, Status, Notifications & Logout */}
              <div className="p-4 border-t border-white/15 bg-slate-950/45 space-y-3 shrink-0">
                <div className="flex items-center gap-3">
                  <div className="relative shrink-0">
                    <img
                      src={user.avatar}
                      alt={user.name}
                      className="w-10 h-10 rounded-full object-cover border-2 border-emerald-400/70 bg-white"
                    />
                    <span
                      className={`absolute bottom-0 right-0 w-3 h-3 rounded-full border-2 border-slate-950 ${
                        connected ? 'bg-emerald-400' : 'bg-slate-400'
                      }`}
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="font-bold text-sm truncate">{user.name}</div>
                    <div className="flex items-center gap-2 text-[11px] text-emerald-300">
                      <span>{connected ? 'Online' : 'Offline'}</span>
                      <span>•</span>
                      <span className="text-orange-300 font-semibold">
                        {isAdmin ? 'Super Admin' : 'Member'}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={toggleNotifAlerts}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold transition"
                    title="Toggle live notifications"
                  >
                    <Bell className="w-3.5 h-3.5 text-orange-400" />
                    <span>{notifAlerts ? 'Alerts On' : 'Muted'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setOpen(false);
                      logout();
                      navigate('/auth');
                    }}
                    className="flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 border border-rose-400/30 text-rose-200 text-xs font-bold transition"
                  >
                    <LogOut className="w-3.5 h-3.5" />
                    <span>Logout</span>
                  </button>
                </div>
              </div>
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
}
