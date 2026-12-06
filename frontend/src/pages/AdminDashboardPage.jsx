import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  Award,
  Calendar,
  Gamepad2,
  Image,
  MapPin,
  Megaphone,
  Plus,
  ShieldCheck,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { api } from '../services/api';
import { useTrip } from '../context/TripContext';
import { useSocket } from '../context/SocketContext';
import GlassCard from '../components/common/GlassCard';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function AdminDashboardPage() {
  const { trip, friends, refreshTrip } = useTrip();
  const { showToast } = useSocket();

  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);

  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [budgetTarget, setBudgetTarget] = useState(0);
  const [forceMemories, setForceMemories] = useState(false);

  const [annTitle, setAnnTitle] = useState('');
  const [annMsg, setAnnMsg] = useState('');
  const [annPriority, setAnnPriority] = useState('high');

  const [gameQuestions, setGameQuestions] = useState([]);
  const [qGameId, setQGameId] = useState('araku-quiz');
  const [qType, setQType] = useState('truth');
  const [quizPrompt, setQuizPrompt] = useState('');
  const [quizOpts, setQuizOpts] = useState('');
  const [quizCorrect, setQuizCorrect] = useState(0);
  const [quizFact, setQuizFact] = useState('');
  const [qOptionB, setQOptionB] = useState('');

  const [achTitle, setAchTitle] = useState('');
  const [achDesc, setAchDesc] = useState('');
  const [achBadge, setAchBadge] = useState('🏆');
  const [achFriendId, setAchFriendId] = useState('');

  const [apiError, setApiError] = useState('');

  const loadAdmin = async () => {
    try {
      const [data, gamesRes] = await Promise.all([
        api.get('/api/admin/overview'),
        api.get('/api/games'),
      ]);
      setOverview(data);
      setGameQuestions(gamesRes.questions || []);
      setApiError('');
    } catch (err) {
      setApiError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAdmin();
  }, []);

  useEffect(() => {
    if (trip) {
      setStartDate(trip.startDate ? trip.startDate.slice(0, 16) : '');
      setEndDate(trip.endDate ? trip.endDate.slice(0, 16) : '');
      setBudgetTarget(trip.totalBudgetTarget || 0);
      setForceMemories(Boolean(trip.forceMemoriesMode));
    }
    if (friends.length > 0 && !achFriendId) {
      setAchFriendId(friends[0].friendId);
    }
  }, [trip, friends]);

  const saveTripSettings = async (e) => {
    e.preventDefault();
    await api.put('/api/trip', {
      startDate: startDate ? new Date(startDate).toISOString() : '',
      endDate: endDate ? new Date(endDate).toISOString() : '',
      totalBudgetTarget: Number(budgetTarget || 0),
      forceMemoriesMode: forceMemories,
    });
    showToast('Trip Settings Saved', 'Countdown & budget target updated for all friends.');
    refreshTrip();
    loadAdmin();
  };

  const postAnnouncement = async (e) => {
    e.preventDefault();
    await api.post('/api/trip/announcements', {
      title: annTitle,
      message: annMsg,
      priority: annPriority,
    });
    setAnnTitle('');
    setAnnMsg('');
    showToast('Announcement Broadcast', 'Real-time alert sent to the gang!');
    refreshTrip();
  };

  const deleteAnnouncement = async (id) => {
    await api.del(`/api/trip/announcements/${id}`);
    refreshTrip();
  };

  const addGameQuestion = async (e) => {
    e.preventDefault();
    const payload = { gameId: qGameId };
    if (qGameId === 'truth-or-dare') {
      payload.type = qType;
      payload.prompt = quizPrompt;
    } else if (qGameId === 'never-have-i-ever') {
      payload.prompt = quizPrompt;
    } else if (qGameId === 'would-you-rather') {
      payload.optionA = quizPrompt;
      payload.optionB = qOptionB;
    } else if (qGameId === 'dumb-charades') {
      payload.movie = quizPrompt;
      payload.language = quizFact || 'Telugu';
      payload.difficulty = 'Medium';
    } else {
      const options = quizOpts.split(',').map((s) => s.trim()).filter(Boolean);
      payload.prompt = quizPrompt;
      payload.options = options;
      payload.correctIndex = Number(quizCorrect);
      payload.funFact = quizFact;
      if (qGameId === 'who-knows-me-best') payload.targetFriend = quizFact || 'Squad';
    }
    await api.post('/api/games/questions', payload);
    setQuizPrompt('');
    setQuizOpts('');
    setQuizFact('');
    setQOptionB('');
    showToast('Question Added', `Added to ${qGameId}`);
    loadAdmin();
  };

  const deleteGameQuestion = async (id) => {
    await api.del(`/api/games/questions/${id}`);
    loadAdmin();
  };

  const grantAchievement = async (e) => {
    e.preventDefault();
    const recipient = friends.find((f) => f.friendId === achFriendId);
    if (!recipient) return;
    await api.post('/api/extras/achievements', {
      title: achTitle,
      description: achDesc,
      badge: achBadge,
      recipientFriendId: recipient.friendId,
      recipientName: recipient.name,
    });
    setAchTitle('');
    setAchDesc('');
    showToast('Award Granted', `${achTitle} awarded to ${recipient.name}!`);
    loadAdmin();
  };

  if (loading) return <LoadingSpinner label="Loading Super Admin Control Center..." />;
  if (!overview) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-2">
        <h2 className="font-display font-bold text-xl">Admin Overview Unavailable</h2>
        <p className="text-sm text-slate-500">{apiError || 'Backend API is not connected yet.'}</p>
      </div>
    );
  }

  const { stats, logs } = overview;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-widest text-orange-500">
            <ShieldCheck className="w-4 h-4" /> Role-Based Access: Super Admin
          </span>
          <h1 className="text-3xl sm:text-4xl font-black font-display mt-1">
            Admin Control Dashboard
          </h1>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link to="/members" className="px-3.5 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1.5">
            <Users className="w-3.5 h-3.5" /> Manage Friends
          </Link>
          <Link to="/itinerary" className="px-3.5 py-2 rounded-xl bg-sky-600 text-white text-xs font-bold inline-flex items-center gap-1.5">
            <MapPin className="w-3.5 h-3.5" /> Edit Itinerary
          </Link>
          <Link to="/gallery" className="px-3.5 py-2 rounded-xl bg-amber-600 text-white text-xs font-bold inline-flex items-center gap-1.5">
            <Image className="w-3.5 h-3.5" /> Manage Albums
          </Link>
          <Link to="/budget" className="px-3.5 py-2 rounded-xl warm-cta text-white text-xs font-bold inline-flex items-center gap-1.5">
            <Wallet className="w-3.5 h-3.5" /> Manage Expenses
          </Link>
        </div>
      </div>

      {/* Overview Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {[
          { label: 'Friends', value: stats.friendsCount },
          { label: 'Destinations', value: `${stats.visitedCount}/${stats.destinationsCount} visited` },
          { label: 'Photos & Videos', value: `${stats.mediaCount} (${stats.albumsCount} albums)` },
          { label: 'Total Expenses', value: `₹${stats.totalBudgetSpent.toLocaleString('en-IN')}` },
        ].map((s) => (
          <GlassCard key={s.label}>
            <div className="text-xs font-bold text-slate-500">{s.label}</div>
            <div className="text-2xl font-black font-display mt-1 text-emerald-700 dark:text-emerald-300">
              {s.value}
            </div>
          </GlassCard>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Trip Dates & Countdown Control */}
        <GlassCard hover={false} className="lg:col-span-6 space-y-4">
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Calendar className="w-5 h-5 text-emerald-600" /> Manage Trip Dates & Mode
          </h2>
          <form onSubmit={saveTripSettings} className="space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-bold mb-1">Trip Start</label>
                <input
                  type="datetime-local"
                  value={startDate}
                  onChange={(e) => setStartDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-bold mb-1">Trip End</label>
                <input
                  type="datetime-local"
                  value={endDate}
                  onChange={(e) => setEndDate(e.target.value)}
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Target Group Budget (₹)</label>
              <input
                type="number"
                value={budgetTarget}
                onChange={(e) => setBudgetTarget(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <label className="flex items-center gap-2 text-xs font-bold cursor-pointer pt-1">
              <input
                type="checkbox"
                checked={forceMemories}
                onChange={(e) => setForceMemories(e.target.checked)}
                className="rounded text-orange-500"
              />
              Force Post-Trip Memories Mode on Homepage
            </label>
            <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-700 text-white font-bold text-sm">
              Save Trip Configuration
            </button>
          </form>
        </GlassCard>

        {/* Manage Announcements */}
        <GlassCard hover={false} className="lg:col-span-6 space-y-4">
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Megaphone className="w-5 h-5 text-orange-500" /> Broadcast Announcement
          </h2>
          <form onSubmit={postAnnouncement} className="space-y-3">
            <div className="grid grid-cols-3 gap-2">
              <input
                required
                value={annTitle}
                onChange={(e) => setAnnTitle(e.target.value)}
                placeholder="Announcement Title"
                className="col-span-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
              <select
                value={annPriority}
                onChange={(e) => setAnnPriority(e.target.value)}
                className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              >
                <option value="high">High</option>
                <option value="normal">Normal</option>
              </select>
            </div>
            <textarea
              required
              rows={2}
              value={annMsg}
              onChange={(e) => setAnnMsg(e.target.value)}
              placeholder="Write alert for all group members..."
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
            <button type="submit" className="w-full py-2.5 rounded-xl warm-cta text-white font-bold text-sm">
              Publish Announcement
            </button>
          </form>

          <div className="space-y-2 max-h-36 overflow-y-auto pt-2">
            {(trip?.announcements || []).map((a) => (
              <div key={a.id} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800">
                <span className="font-bold truncate">{a.title}</span>
                <button onClick={() => deleteAnnouncement(a.id)} className="text-rose-500 p-1">
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </GlassCard>
      </div>

      {/* Add Quiz Questions + Grant Awards + Activity Log */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <GlassCard hover={false} className="lg:col-span-4 space-y-4">
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Gamepad2 className="w-5 h-5 text-sky-500" /> Manage Questions ({stats.questionsCount})
          </h2>
          <form onSubmit={addGameQuestion} className="space-y-2.5">
            <select
              value={qGameId}
              onChange={(e) => setQGameId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
            >
              <option value="araku-quiz">Araku Quiz</option>
              <option value="truth-or-dare">Truth or Dare</option>
              <option value="never-have-i-ever">Never Have I Ever</option>
              <option value="who-knows-me-best">Who Knows Me Best?</option>
              <option value="would-you-rather">Would You Rather?</option>
              <option value="dumb-charades">Dumb Charades</option>
            </select>

            {qGameId === 'truth-or-dare' && (
              <select
                value={qType}
                onChange={(e) => setQType(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              >
                <option value="truth">Truth</option>
                <option value="dare">Dare</option>
              </select>
            )}

            <input
              required
              value={quizPrompt}
              onChange={(e) => setQuizPrompt(e.target.value)}
              placeholder={
                qGameId === 'would-you-rather'
                  ? 'Option A...'
                  : qGameId === 'dumb-charades'
                  ? 'Movie title...'
                  : 'Question or prompt...'
              }
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            />

            {qGameId === 'would-you-rather' && (
              <input
                required
                value={qOptionB}
                onChange={(e) => setQOptionB(e.target.value)}
                placeholder="Option B..."
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              />
            )}

            {(qGameId === 'araku-quiz' || qGameId === 'who-knows-me-best') && (
              <>
                <input
                  required
                  value={quizOpts}
                  onChange={(e) => setQuizOpts(e.target.value)}
                  placeholder="Options comma separated"
                  className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    max={3}
                    value={quizCorrect}
                    onChange={(e) => setQuizCorrect(e.target.value)}
                    placeholder="Correct index (0-3)"
                    className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                  <input
                    value={quizFact}
                    onChange={(e) => setQuizFact(e.target.value)}
                    placeholder={qGameId === 'who-knows-me-best' ? 'Target friend' : 'Fun fact'}
                    className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
                  />
                </div>
              </>
            )}

            <button type="submit" className="w-full py-2.5 rounded-xl bg-sky-600 text-white font-bold text-xs inline-flex items-center justify-center gap-1.5">
              <Plus className="w-4 h-4" /> Add Question
            </button>
          </form>

          <div className="space-y-1.5 max-h-32 overflow-y-auto pt-1">
            {gameQuestions
              .filter((q) => q.gameId === qGameId)
              .map((q) => (
                <div key={q.questionId} className="flex items-center justify-between gap-2 text-[11px] p-2 rounded-lg bg-slate-100 dark:bg-slate-800">
                  <span className="truncate">{q.prompt || q.optionA || q.movie || q.clue}</span>
                  <button onClick={() => deleteGameQuestion(q.questionId)} className="text-rose-500 shrink-0">
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
          </div>
        </GlassCard>

        <GlassCard hover={false} className="lg:col-span-4 space-y-4">
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Award className="w-5 h-5 text-orange-500" /> Grant Trip Award
          </h2>
          <form onSubmit={grantAchievement} className="space-y-3">
            <div className="grid grid-cols-4 gap-2">
              <input
                value={achBadge}
                onChange={(e) => setAchBadge(e.target.value)}
                className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-center text-lg"
              />
              <input
                required
                value={achTitle}
                onChange={(e) => setAchTitle(e.target.value)}
                placeholder="Award Title"
                className="col-span-3 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <input
              value={achDesc}
              onChange={(e) => setAchDesc(e.target.value)}
              placeholder="Reason for award..."
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
            <select
              value={achFriendId}
              onChange={(e) => setAchFriendId(e.target.value)}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            >
              {friends.map((f) => (
                <option key={f.friendId} value={f.friendId}>{f.name}</option>
              ))}
            </select>
            <button type="submit" className="w-full py-2.5 rounded-xl warm-cta text-white font-bold text-sm">
              Grant Award
            </button>
          </form>
        </GlassCard>

        <GlassCard hover={false} className="lg:col-span-4 space-y-4">
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Activity className="w-5 h-5 text-emerald-600" /> Audit Log
          </h2>
          <div className="space-y-2 max-h-64 overflow-y-auto">
            {logs.map((l) => (
              <div key={l.logId} className="text-xs p-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 flex justify-between gap-2">
                <span>
                  <strong className="text-emerald-700 dark:text-emerald-400">{l.actor}</strong> — {l.action}
                </span>
                <span className="text-slate-400 shrink-0">
                  {new Date(l.createdAt).toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
            {logs.length === 0 && <p className="text-xs text-slate-500">No admin changes logged yet.</p>}
          </div>
        </GlassCard>
      </div>
    </div>
  );
}
