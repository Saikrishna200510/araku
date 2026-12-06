import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import confetti from 'canvas-confetti';
import { jsPDF } from 'jspdf';
import {
  Award,
  CheckCircle2,
  Compass,
  Dice5,
  Download,
  ExternalLink,
  FileText,
  Mail,
  Music,
  PhoneCall,
  Plus,
  Sparkles,
  Trash2,
  Trophy,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTrip } from '../context/TripContext';
import GlassCard from '../components/common/GlassCard';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function ExtrasPage() {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { trip, refreshTrip } = useTrip();
  const location = useLocation();

  const [extras, setExtras] = useState(null);
  const [loading, setLoading] = useState(true);
  const [randomChallenge, setRandomChallenge] = useState('Add daily challenges below, then roll one at random!');
  const [certFriend, setCertFriend] = useState('');

  const [challengeModal, setChallengeModal] = useState(false);
  const [chForm, setChForm] = useState({ title: '', description: '', points: 40, category: 'Fun' });

  const [playlistModal, setPlaylistModal] = useState(false);
  const [plForm, setPlForm] = useState({ title: '', artist: '', platform: 'Spotify', url: '' });

  const [contactModal, setContactModal] = useState(false);
  const [ecForm, setEcForm] = useState({ label: '', number: '', category: 'Emergency' });

  const [apiError, setApiError] = useState('');

  const loadExtras = async () => {
    try {
      const data = await api.get('/api/extras');
      setExtras(data);
      if (data.leaderboard?.length > 0 && !certFriend) {
        setCertFriend(data.leaderboard[0].name);
      }
      setApiError('');
    } catch (err) {
      setApiError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadExtras();
  }, []);

  useEffect(() => {
    if (!loading && location.hash === '#leaderboard') {
      document.getElementById('leaderboard')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [loading, location.hash]);

  const rollRandomChallenge = () => {
    const pool = extras?.challenges || [];
    if (pool.length === 0) {
      setRandomChallenge('No challenges in database yet. Add one first!');
      return;
    }
    const pick = pool[Math.floor(Math.random() * pool.length)];
    setRandomChallenge(`${pick.title}: ${pick.description}`);
    confetti({ particleCount: 55, spread: 60, origin: { y: 0.7 } });
  };

  const completeChallenge = async (id) => {
    if (!isAuthenticated) return;
    await api.post(`/api/extras/challenges/${id}/complete`, {});
    confetti({ particleCount: 40, spread: 50 });
    loadExtras();
  };

  const createChallenge = async (e) => {
    e.preventDefault();
    await api.post('/api/extras/challenges', chForm);
    setChallengeModal(false);
    setChForm({ title: '', description: '', points: 40, category: 'Fun' });
    loadExtras();
  };

  const addPlaylist = async (e) => {
    e.preventDefault();
    await api.post('/api/extras/playlist', plForm);
    setPlaylistModal(false);
    setPlForm({ title: '', artist: '', platform: 'Spotify', url: '' });
    loadExtras();
    refreshTrip();
  };

  const deletePlaylist = async (id) => {
    await api.del(`/api/extras/playlist/${id}`);
    loadExtras();
  };

  const addContact = async (e) => {
    e.preventDefault();
    await api.post('/api/extras/emergency', ecForm);
    setContactModal(false);
    setEcForm({ label: '', number: '', category: 'Emergency' });
    loadExtras();
  };

  const deleteContact = async (id) => {
    await api.del(`/api/extras/emergency/${id}`);
    loadExtras();
  };

  const downloadMemoriesPdf = async () => {
    const [budgetRes, galleryRes] = await Promise.all([
      api.get('/api/expenses'),
      api.get('/api/gallery'),
    ]);

    const doc = new jsPDF();
    doc.setFillColor(10, 46, 29);
    doc.rect(0, 0, 210, 42, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFontSize(22);
    doc.text(trip?.title || 'ARAKU ADVENTURE 2026', 18, 20);
    doc.setFontSize(11);
    doc.setTextColor(251, 146, 60);
    doc.text(trip?.tagline || 'ONE GANG. ONE JOURNEY. A MILLION MEMORIES.', 18, 30);

    doc.setTextColor(20, 20, 20);
    doc.setFontSize(14);
    doc.text('Squad Leaderboard', 18, 56);
    doc.setFontSize(10);
    if (extras.leaderboard.length === 0) {
      doc.text('No members registered yet.', 20, 65);
    } else {
      extras.leaderboard.slice(0, 8).forEach((f, idx) => {
        doc.text(`${idx + 1}. ${f.name} ("${f.nickname}") — ${f.points || 0} pts`, 20, 65 + idx * 7);
      });
    }

    doc.setFontSize(14);
    doc.text('Destinations Covered', 18, 130);
    doc.setFontSize(10);
    if (extras.destinations.length === 0) {
      doc.text('No destinations logged yet.', 20, 139);
    } else {
      extras.destinations.slice(0, 8).forEach((d, idx) => {
        doc.text(
          `Day ${d.day}: ${d.name} (${d.visited ? 'Visited' : 'Planned'})`,
          20,
          139 + idx * 7
        );
      });
    }

    doc.setFontSize(14);
    doc.text('Budget & Memories Snapshot', 18, 200);
    doc.setFontSize(10);
    doc.text(`Total Shared Spend: INR ${budgetRes.analytics.totalSpent.toLocaleString('en-IN')}`, 20, 210);
    doc.text(`Per-Person Average: INR ${budgetRes.analytics.perPersonAverage.toLocaleString('en-IN')}`, 20, 217);
    doc.text(`Photos & Videos Archived: ${galleryRes.photos.length} photos, ${galleryRes.videos.length} videos`, 20, 224);

    doc.save('Araku-Adventure-2026-Memories.pdf');
  };

  const downloadCertificate = () => {
    const doc = new jsPDF({ orientation: 'landscape' });
    doc.setFillColor(245, 250, 247);
    doc.rect(0, 0, 297, 210, 'F');
    doc.setDrawColor(20, 82, 54);
    doc.setLineWidth(4);
    doc.rect(10, 10, 277, 190);
    doc.setDrawColor(249, 115, 22);
    doc.setLineWidth(1.5);
    doc.rect(15, 15, 267, 180);

    doc.setTextColor(20, 82, 54);
    doc.setFontSize(14);
    doc.text(`${trip?.title || 'ARAKU ADVENTURE 2026'} • OFFICIAL EXPEDITION CERTIFICATE`, 148, 42, { align: 'center' });

    doc.setTextColor(249, 115, 22);
    doc.setFontSize(30);
    doc.text('CERTIFICATE OF EPIC MEMORIES', 148, 66, { align: 'center' });

    doc.setTextColor(30, 41, 59);
    doc.setFontSize(13);
    doc.text('This proudly certifies that', 148, 88, { align: 'center' });

    doc.setFontSize(28);
    doc.setTextColor(10, 46, 29);
    doc.text(certFriend || user?.name || 'Squad Explorer', 148, 108, { align: 'center' });

    doc.setFontSize(12);
    doc.setTextColor(60, 60, 60);
    doc.text(
      `completed the journey to ${trip?.destination || 'Araku Valley, Andhra Pradesh'}`,
      148,
      128,
      { align: 'center' }
    );
    doc.text('and made unforgettable memories with the squad!', 148, 137, {
      align: 'center',
    });

    const dateLine =
      trip?.startDate && trip?.endDate
        ? `${new Date(trip.startDate).toLocaleDateString('en-IN')} – ${new Date(trip.endDate).toLocaleDateString('en-IN')}`
        : trip?.destination || 'Araku Valley, Andhra Pradesh';
    doc.setFontSize(11);
    doc.text(dateLine, 148, 168, { align: 'center' });
    doc.save(`Araku-Certificate-${(certFriend || 'Friend').replace(/\s+/g, '-')}.pdf`);
  };

  if (loading) return <LoadingSpinner label="Loading extras..." />;
  if (!extras) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-16 text-center space-y-2">
        <h2 className="font-display font-bold text-xl">Extras Hub Unavailable</h2>
        <p className="text-sm text-slate-500">{apiError || 'Backend API is not connected yet.'}</p>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-10">
      <div>
        <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
          Gamified Trip Hub & Keepsakes
        </span>
        <h1 className="text-3xl sm:text-4xl font-black font-display mt-1">
          Challenges, Awards, Map, Music & PDF
        </h1>
      </div>

      {/* Random Trip Challenge Generator + Daily Challenges */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <GlassCard className="lg:col-span-5 bg-gradient-to-br from-orange-500/20 to-amber-500/10 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-orange-600 dark:text-orange-400 font-bold text-sm">
              <Dice5 className="w-5 h-5" /> Random Trip Challenge Generator
            </div>
            <p className="mt-4 text-lg font-bold font-display leading-snug">{randomChallenge}</p>
          </div>
          <button
            onClick={rollRandomChallenge}
            className="mt-6 w-full py-3 rounded-xl warm-cta text-white font-bold shadow-lg hover:scale-[1.01] transition"
          >
            Roll Random Challenge
          </button>
        </GlassCard>

        <GlassCard hover={false} className="lg:col-span-7 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-emerald-600" /> Daily Fun Challenges
            </h2>
            {isAuthenticated && (
              <button
                onClick={() => setChallengeModal(true)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-xl bg-emerald-700 text-white text-xs font-bold"
              >
                <Plus className="w-3.5 h-3.5" /> Add Challenge
              </button>
            )}
          </div>
          {extras.challenges.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No challenges created yet.</p>
          ) : (
            <div className="space-y-2.5">
              {extras.challenges.map((c) => {
                const done = c.completedBy?.includes(user?.friendId);
                return (
                  <div
                    key={c.challengeId}
                    className="flex flex-wrap items-center justify-between gap-3 p-3 rounded-xl bg-white/70 dark:bg-slate-800/70 border border-slate-200/70 dark:border-slate-700"
                  >
                    <div>
                      <div className="font-bold text-sm flex items-center gap-2">
                        {c.title}
                        <span className="text-[10px] px-2 py-0.5 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300 font-bold">
                          +{c.points} pts
                        </span>
                      </div>
                      <div className="text-xs text-slate-500">{c.description}</div>
                    </div>
                    <button
                      disabled={done || !isAuthenticated}
                      onClick={() => completeChallenge(c.challengeId)}
                      className={`px-3.5 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1 ${
                        done
                          ? 'bg-emerald-600 text-white'
                          : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-200 disabled:opacity-50'
                      }`}
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {done ? 'Completed' : 'Mark Done'}
                    </button>
                  </div>
                );
              })}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Friend Leaderboard & Achievements */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <GlassCard id="leaderboard" hover={false} className="lg:col-span-6 space-y-4 scroll-mt-20">
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Trophy className="w-5 h-5 text-amber-500" /> Friend Leaderboard
          </h2>
          {extras.leaderboard.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">No squad members yet.</p>
          ) : (
            <div className="space-y-2.5">
              {extras.leaderboard.map((f) => (
                <div
                  key={f.friendId}
                  className="flex items-center justify-between p-3 rounded-xl bg-white/70 dark:bg-slate-800/70"
                >
                  <div className="flex items-center gap-3">
                    <span className="w-7 h-7 rounded-full bg-emerald-700 text-white text-xs font-black flex items-center justify-center">
                      #{f.rank}
                    </span>
                    <img src={f.avatar} alt={f.name} className="w-9 h-9 rounded-full" />
                    <div>
                      <div className="font-bold text-sm">{f.name}</div>
                      <div className="text-[11px] text-slate-500">“{f.nickname}”</div>
                    </div>
                  </div>
                  <span className="font-display font-black text-orange-500">{f.points || 0} pts</span>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard id="leaderboard" hover={false} className="lg:col-span-6 space-y-4 scroll-mt-20">
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Award className="w-5 h-5 text-orange-500" /> Trip Achievements & Awards
          </h2>
          {extras.achievements.length === 0 ? (
            <p className="text-xs text-slate-500 py-4 text-center">
              No awards granted yet. Super Admin can award badges from the Admin Dashboard.
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {extras.achievements.map((a) => (
                <div
                  key={a.achievementId}
                  className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50 to-amber-50 dark:from-slate-800 dark:to-slate-900 border border-emerald-200/60 dark:border-slate-700"
                >
                  <div className="text-3xl">{a.badge}</div>
                  <div className="font-bold text-sm mt-2">{a.title}</div>
                  <p className="text-xs text-slate-500 mt-0.5">{a.description}</p>
                  <div className="mt-2 inline-block px-2.5 py-0.5 rounded-full bg-orange-500/15 text-orange-600 dark:text-orange-400 text-[11px] font-bold">
                    Winner: {a.recipientName}
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Certificates, Digital Invitation & Trip Memories PDF */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <GlassCard className="space-y-4">
          <h3 className="font-display font-bold text-lg flex items-center gap-2">
            <Award className="w-5 h-5 text-emerald-600" /> Trip Certificate Generator
          </h3>
          <p className="text-xs text-slate-500">Download an official expedition keepsake certificate for any friend.</p>
          <select
            value={certFriend}
            onChange={(e) => setCertFriend(e.target.value)}
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
          >
            {extras.leaderboard.length === 0 && <option value="">No members yet</option>}
            {extras.leaderboard.map((f) => (
              <option key={f.friendId} value={f.name}>{f.name}</option>
            ))}
          </select>
          <button
            onClick={downloadCertificate}
            className="w-full py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-bold flex items-center justify-center gap-2"
          >
            <Download className="w-4 h-4" /> Download Certificate PDF
          </button>
        </GlassCard>

        <GlassCard className="space-y-4 bg-gradient-to-br from-emerald-900 to-slate-900 text-white border-emerald-700">
          <div className="flex items-center justify-between">
            <span className="text-[10px] uppercase tracking-widest font-bold text-orange-400">Digital Trip Invitation</span>
            <Mail className="w-4 h-4 text-sky-300" />
          </div>
          <div>
            <h3 className="font-display font-black text-xl">YOU ARE INVITED!</h3>
            <p className="text-xs text-emerald-200 mt-1">
              {trip?.title || 'ARAKU ADVENTURE 2026'} • {trip?.destination || 'Araku Valley'}
            </p>
            <p className="text-xs text-slate-300 mt-2">
              Join our private travel portal at <span className="font-mono">{window.location.origin}/auth</span>
            </p>
          </div>
          <button
            onClick={() => {
              navigator.clipboard?.writeText(
                `Join ${trip?.title || 'ARAKU ADVENTURE 2026'} at ${window.location.origin}/auth`
              );
              confetti({ particleCount: 30, spread: 45 });
            }}
            className="w-full py-2.5 rounded-xl warm-cta text-white text-sm font-bold"
          >
            Copy Digital Invite Link
          </button>
        </GlassCard>

        <GlassCard className="space-y-4">
          <h3 className="font-display font-bold text-lg flex items-center gap-2">
            <FileText className="w-5 h-5 text-orange-500" /> Trip Memories Book PDF
          </h3>
          <p className="text-xs text-slate-500">
            Export your live leaderboard, destinations covered, budget totals, and photo counts into a printable PDF.
          </p>
          <button
            onClick={downloadMemoriesPdf}
            className="w-full py-2.5 rounded-xl warm-cta text-white text-sm font-bold flex items-center justify-center gap-2 mt-6"
          >
            <Download className="w-4 h-4" /> Download Memories PDF
          </button>
        </GlassCard>
      </div>

      {/* Interactive Travel Route Map + Playlist + Emergency Contacts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <GlassCard hover={false} className="lg:col-span-5 space-y-4">
          <h2 className="font-display font-bold text-xl flex items-center gap-2">
            <Compass className="w-5 h-5 text-sky-500" /> Interactive Travel Map
          </h2>
          <div className="rounded-2xl overflow-hidden h-64 border border-slate-200 dark:border-slate-700">
            <iframe
              title="Araku Valley Travel Route"
              width="100%"
              height="100%"
              style={{ border: 0 }}
              loading="lazy"
              src="https://maps.google.com/maps?q=Araku%20Valley%20Andhra%20Pradesh&z=11&output=embed"
            />
          </div>
        </GlassCard>

        <GlassCard hover={false} className="lg:col-span-4 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl flex items-center gap-2">
              <Music className="w-5 h-5 text-emerald-600" /> Roadtrip Playlist
            </h2>
            {isAuthenticated && (
              <button
                onClick={() => setPlaylistModal(true)}
                className="p-1.5 rounded-lg bg-emerald-700 text-white"
                title="Add playlist link"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}
          </div>
          {extras.playlist.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No playlist links added yet.</p>
          ) : (
            <div className="space-y-2.5">
              {extras.playlist.map((pl) => (
                <div
                  key={pl.id}
                  className="flex items-center justify-between p-3 rounded-xl bg-white/70 dark:bg-slate-800/70"
                >
                  <a href={pl.url} target="_blank" rel="noreferrer" className="flex-1 min-w-0">
                    <div className="font-bold text-sm truncate">{pl.title}</div>
                    <div className="text-xs text-slate-500 truncate">{pl.artist} • {pl.platform}</div>
                  </a>
                  <div className="flex items-center gap-2">
                    <a href={pl.url} target="_blank" rel="noreferrer">
                      <ExternalLink className="w-4 h-4 text-orange-500" />
                    </a>
                    {isAdmin && (
                      <button onClick={() => deletePlaylist(pl.id)} className="text-rose-500">
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </GlassCard>

        <GlassCard hover={false} className="lg:col-span-3 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="font-display font-bold text-xl flex items-center gap-2">
              <PhoneCall className="w-5 h-5 text-rose-500" /> Emergency
            </h2>
            {isAdmin && (
              <button
                onClick={() => setContactModal(true)}
                className="p-1.5 rounded-lg bg-rose-600 text-white"
                title="Add emergency contact"
              >
                <Plus className="w-4 h-4" />
              </button>
            )}
          </div>
          {extras.emergencyContacts.length === 0 ? (
            <p className="text-xs text-slate-500 py-6 text-center">No emergency contacts added yet.</p>
          ) : (
            <div className="space-y-2">
              {extras.emergencyContacts.map((ec) => (
                <div
                  key={ec.id}
                  className="flex items-center justify-between p-2.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/30 border border-rose-200/60 dark:border-rose-900/50"
                >
                  <a href={`tel:${ec.number}`} className="flex-1 min-w-0">
                    <div className="text-[10px] font-bold uppercase text-rose-600 dark:text-rose-400">{ec.category}</div>
                    <div className="font-bold text-xs mt-0.5 truncate">{ec.label}</div>
                    <div className="text-xs font-mono font-bold text-slate-700 dark:text-slate-200">{ec.number}</div>
                  </a>
                  {isAdmin && (
                    <button onClick={() => deleteContact(ec.id)} className="text-rose-500 p-1">
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      </div>

      {/* Add Challenge Modal */}
      <Modal open={challengeModal} onClose={() => setChallengeModal(false)} title="Add Daily Fun Challenge">
        <form onSubmit={createChallenge} className="space-y-3">
          <input
            required
            value={chForm.title}
            onChange={(e) => setChForm({ ...chForm, title: e.target.value })}
            placeholder="Challenge Title"
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
          />
          <textarea
            required
            rows={2}
            value={chForm.description}
            onChange={(e) => setChForm({ ...chForm, description: e.target.value })}
            placeholder="Challenge rules..."
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
          />
          <input
            type="number"
            min={5}
            value={chForm.points}
            onChange={(e) => setChForm({ ...chForm, points: e.target.value })}
            placeholder="Points"
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
          />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-emerald-700 text-white font-bold text-sm">
            Save Challenge
          </button>
        </form>
      </Modal>

      {/* Add Playlist Modal */}
      <Modal open={playlistModal} onClose={() => setPlaylistModal(false)} title="Add Trip Playlist Link">
        <form onSubmit={addPlaylist} className="space-y-3">
          <input
            required
            value={plForm.title}
            onChange={(e) => setPlForm({ ...plForm, title: e.target.value })}
            placeholder="Playlist Name"
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
          />
          <input
            value={plForm.artist}
            onChange={(e) => setPlForm({ ...plForm, artist: e.target.value })}
            placeholder="Artists / Vibe"
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
          />
          <select
            value={plForm.platform}
            onChange={(e) => setPlForm({ ...plForm, platform: e.target.value })}
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
          >
            <option>Spotify</option>
            <option>YouTube Music</option>
            <option>Apple Music</option>
          </select>
          <input
            type="url"
            required
            value={plForm.url}
            onChange={(e) => setPlForm({ ...plForm, url: e.target.value })}
            placeholder="https://..."
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
          />
          <button type="submit" className="w-full py-2.5 rounded-xl warm-cta text-white font-bold text-sm">
            Add Playlist
          </button>
        </form>
      </Modal>

      {/* Add Emergency Contact Modal */}
      <Modal open={contactModal} onClose={() => setContactModal(false)} title="Add Emergency Contact">
        <form onSubmit={addContact} className="space-y-3">
          <input
            required
            value={ecForm.label}
            onChange={(e) => setEcForm({ ...ecForm, label: e.target.value })}
            placeholder="Contact Name / Service"
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
          />
          <input
            required
            value={ecForm.number}
            onChange={(e) => setEcForm({ ...ecForm, number: e.target.value })}
            placeholder="Phone Number"
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
          />
          <input
            value={ecForm.category}
            onChange={(e) => setEcForm({ ...ecForm, category: e.target.value })}
            placeholder="Category (Medical, Police, Transport)"
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
          />
          <button type="submit" className="w-full py-2.5 rounded-xl bg-rose-600 text-white font-bold text-sm">
            Save Contact
          </button>
        </form>
      </Modal>
    </div>
  );
}
