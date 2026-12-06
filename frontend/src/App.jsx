import React from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { Bell } from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { ThemeProvider } from './context/ThemeContext';
import { SocketProvider, useSocket } from './context/SocketContext';
import { TripProvider } from './context/TripContext';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import ProtectedRoute from './components/layout/ProtectedRoute';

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

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <SocketProvider>
          <TripProvider>
            <BrowserRouter>
              <div className="min-h-screen flex flex-col bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 transition-colors">
                <Navbar />
                <main className="flex-1">
                  <Routes>
                    <Route path="/" element={<HomePage />} />
                    <Route path="/auth" element={<AuthPage />} />
                    <Route path="/members" element={<MembersPage />} />
                    <Route path="/itinerary" element={<ItineraryPage />} />
                    <Route path="/gallery" element={<GalleryPage />} />
                    <Route path="/games" element={<GamesHubPage />} />
                    <Route path="/budget" element={<BudgetPage />} />
                    <Route path="/feed" element={<FeedPage />} />
                    <Route path="/food" element={<FoodPage />} />
                    <Route path="/extras" element={<ExtrasPage />} />
                    <Route
                      path="/admin"
                      element={
                        <ProtectedRoute adminOnly>
                          <AdminDashboardPage />
                        </ProtectedRoute>
                      }
                    />
                  </Routes>
                </main>
                <Footer />
                <ToastOverlay />
              </div>
            </BrowserRouter>
          </TripProvider>
        </SocketProvider>
      </AuthProvider>
    </ThemeProvider>
  );
}
