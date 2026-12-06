import React from 'react';
import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { SocketProvider, useSocket } from './context/SocketContext';
import { TripProvider } from './context/TripContext';
import SidebarNav from './components/layout/SidebarNav';
import Footer from './components/layout/Footer';
import ProtectedRoute from './components/layout/ProtectedRoute';
import ErrorBoundary from './components/common/ErrorBoundary';

import HomePage from './pages/HomePage';
import AuthPage from './pages/AuthPage';
import MembersPage from './pages/MembersPage';
import ItineraryPage from './pages/ItineraryPage';
import GalleryPage from './pages/GalleryPage';
import GamesHubPage from './pages/GamesHubPage';
import BudgetPage from './pages/BudgetPage';
import FeedPage from './pages/FeedPage';
import FoodPage from './pages/FoodPage';
import ExtrasPage from './pages/ExtrasPage';
import AdminDashboardPage from './pages/AdminDashboardPage';

function ToastOverlay() {
  const { toast } = useSocket();
  return (
    <AnimatePresence>
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: 24, scale: 0.95 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: 24, scale: 0.95 }}
          className="fixed bottom-5 right-5 z-50 max-w-sm glass-strong rounded-2xl p-4 border-l-4 border-l-orange-500 shadow-2xl flex items-start gap-3"
        >
          <div className="p-2 rounded-xl bg-orange-500/15 text-orange-500 shrink-0">
            <Bell className="w-4 h-4" />
          </div>
          <div>
            <div className="text-xs font-extrabold">{toast.title}</div>
            <div className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">{toast.message}</div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AppShell() {
  const location = useLocation();
  const isHome = location.pathname === '/';

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
      <SidebarNav />
      <main className={`flex-1 ${isHome ? '' : 'pt-14'}`}>
        <Routes>
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/" element={<ProtectedRoute><HomePage /></ProtectedRoute>} />
          <Route path="/members" element={<ProtectedRoute><MembersPage /></ProtectedRoute>} />
          <Route path="/itinerary" element={<ProtectedRoute><ItineraryPage /></ProtectedRoute>} />
          <Route path="/gallery" element={<ProtectedRoute><GalleryPage /></ProtectedRoute>} />
          <Route path="/games" element={<ProtectedRoute><GamesHubPage /></ProtectedRoute>} />
          <Route path="/budget" element={<ProtectedRoute><BudgetPage /></ProtectedRoute>} />
          <Route path="/feed" element={<ProtectedRoute><FeedPage /></ProtectedRoute>} />
          <Route path="/food" element={<ProtectedRoute><FoodPage /></ProtectedRoute>} />
          <Route path="/extras" element={<ProtectedRoute><ExtrasPage /></ProtectedRoute>} />
          <Route
            path="/admin"
            element={
              <ProtectedRoute adminOnly>
                <AdminDashboardPage />
              </ProtectedRoute>
            }
          />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </main>
      <Footer />
      <ToastOverlay />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <TripProvider>
            <ErrorBoundary>
              <BrowserRouter>
                <AppShell />
              </BrowserRouter>
            </ErrorBoundary>
          </TripProvider>
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
