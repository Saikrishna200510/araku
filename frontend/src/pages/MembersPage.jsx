import React, { useEffect, useState } from 'react';
import {
  Camera,
  CheckCircle2,
  Clock,
  Edit3,
  Plus,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserPlus,
  Users,
  XCircle,
} from 'lucide-react';
import { api, resolveMediaUrl } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTrip } from '../context/TripContext';
import GlassCard from '../components/common/GlassCard';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';

const STATUS_BADGE = {
  confirmed: { label: 'Confirmed', icon: CheckCircle2, cls: 'bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300' },
  maybe: { label: 'Maybe', icon: Clock, cls: 'bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300' },
  not_joining: { label: 'Can’t Make It', icon: XCircle, cls: 'bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300' },
};

export default function MembersPage() {
  const { user, isAdmin } = useAuth();
  const { refreshTrip } = useTrip();
  const [friends, setFriends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedFriendGallery, setSelectedFriendGallery] = useState(null);
  const [formModal, setFormModal] = useState(false);
  const [editing, setEditing] = useState(null);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    nickname: '',
    email: '',
    password: '',
    role: 'member',
    status: 'confirmed',
    tags: '',
    bio: '',
    avatar: '',
  });

  const loadFriends = async () => {
    try {
      const data = await api.get('/api/friends');
      setFriends(data.friends);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFriends();
  }, []);

  const openAdd = () => {
    setEditing(null);
    setForm({ name: '', nickname: '', email: '', password: '', role: 'member', status: 'confirmed', tags: '', bio: '', avatar: '' });
    setFormModal(true);
  };

  const openEdit = (f) => {
    setEditing(f);
    setForm({
      name: f.name,
      nickname: f.nickname,
      email: f.email || '',
      password: '',
      role: f.role || 'member',
      status: f.status || 'confirmed',
      tags: (f.tags || []).join(', '),
      bio: f.bio || '',
      avatar: f.avatar || '',
    });
    setFormModal(true);
  };

  const saveMember = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (editing) {
        await api.put(`/api/friends/${editing.friendId}`, form);
      } else {
        await api.post('/api/friends', form);
      }
      setFormModal(false);
      await loadFriends();
      refreshTrip();
    } catch (err) {
      setError(err.message);
    }
  };

  const removeMember = async (friendId) => {
    if (!window.confirm('Remove this friend from the Araku trip squad?')) return;
    try {
      await api.del(`/api/friends/${friendId}`);
      await loadFriends();
      refreshTrip();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) return <LoadingSpinner label="Loading trip members..." />;

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
            Trip Squad
          </span>
          <h1 className="text-3xl sm:text-4xl font-black font-display mt-1">
            Trip Members & Personalities
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            View everyone joining the trip. Click any friend’s photo badge to inspect their uploaded snaps.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={openAdd}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl warm-cta text-white font-bold shadow-lg hover:opacity-95 transition"
          >
            <UserPlus className="w-4 h-4" /> Add Friend
          </button>
        )}
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 text-sm font-semibold">
          {error}
        </div>
      )}

      {friends.length === 0 ? (
        <GlassCard className="text-center py-12 space-y-3">
          <Users className="w-10 h-10 mx-auto text-emerald-600" />
          <h3 className="font-display font-bold text-lg">No Trip Members Yet</h3>
          <p className="text-xs text-slate-500 max-w-md mx-auto">
            Register an account on the Join Gang page or sign in as Super Admin to add your friends to the squad.
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {friends.map((f, idx) => {
            const st = STATUS_BADGE[f.status] || STATUS_BADGE.confirmed;
            const StatusIcon = st.icon;
            const canEdit = isAdmin || user?.friendId === f.friendId;

            return (
              <GlassCard key={f.friendId} delay={idx * 0.04} className="flex flex-col justify-between">
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <img
                      src={resolveMediaUrl(f.avatar)}
                      alt={f.name}
                      className="w-16 h-16 rounded-2xl object-cover bg-emerald-50 border-2 border-emerald-400/50 shadow-md"
                    />
                    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${st.cls}`}>
                      <StatusIcon className="w-3 h-3" /> {st.label}
                    </span>
                  </div>

                  <div className="mt-3">
                    <div className="flex items-center gap-1.5">
                      <h3 className="font-display font-bold text-lg">{f.name}</h3>
                      {f.role === 'super_admin' && (
                        <ShieldCheck className="w-4 h-4 text-orange-500" title="Super Admin" />
                      )}
                    </div>
                    <div className="text-xs font-bold text-orange-600 dark:text-orange-400">
                      “{f.nickname}”
                    </div>
                    {f.bio && (
                      <p className="text-xs text-slate-600 dark:text-slate-300 mt-2 line-clamp-3">
                        {f.bio}
                      </p>
                    )}
                  </div>

                  <div className="flex flex-wrap gap-1.5 mt-3">
                    {(f.tags || []).map((tag) => (
                      <span
                        key={tag}
                        className="text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-emerald-100/70 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                </div>

                <div className="mt-5 pt-3 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between gap-2">
                  <button
                    onClick={() => setSelectedFriendGallery(f)}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 dark:text-sky-400 hover:underline"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    {f.galleryPhotos?.length || 0} Photos
                  </button>

                  <div className="flex items-center gap-1">
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-amber-600 mr-1">
                      <Sparkles className="w-3.5 h-3.5" /> {f.points || 0} pts
                    </span>
                    {canEdit && (
                      <button
                        onClick={() => openEdit(f)}
                        className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800 transition"
                        title="Edit member"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    )}
                    {isAdmin && f.userId !== user?.userId && (
                      <button
                        onClick={() => removeMember(f.friendId)}
                        className="p-1.5 rounded-lg text-rose-500 hover:bg-rose-50 dark:hover:bg-rose-950/60 transition"
                        title="Remove member"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      {/* Individual Friend Photo Gallery Modal */}
      <Modal
        open={Boolean(selectedFriendGallery)}
        onClose={() => setSelectedFriendGallery(null)}
        title={`${selectedFriendGallery?.name}’s Individual Gallery`}
        maxWidth="max-w-3xl"
      >
        {selectedFriendGallery && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <img
                src={resolveMediaUrl(selectedFriendGallery.avatar)}
                alt={selectedFriendGallery.name}
                className="w-12 h-12 rounded-full"
              />
              <div>
                <div className="font-bold">{selectedFriendGallery.name}</div>
                <div className="text-xs text-slate-500">“{selectedFriendGallery.nickname}”</div>
              </div>
            </div>
            {selectedFriendGallery.galleryPhotos?.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {selectedFriendGallery.galleryPhotos.map((p) => (
                  <div key={p.photoId} className="rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700">
                    <img src={resolveMediaUrl(p.url)} alt={p.title} className="w-full h-48 object-cover" />
                    <div className="p-3">
                      <div className="font-bold text-sm">{p.title}</div>
                      <p className="text-xs text-slate-500 mt-0.5">{p.caption}</p>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-sm text-slate-500 py-6 text-center">
                No photos uploaded by {selectedFriendGallery.name} yet! Upload memories in the Gallery tab.
              </p>
            )}
          </div>
        )}
      </Modal>

      {/* Add / Edit Member Modal */}
      <Modal
        open={formModal}
        onClose={() => setFormModal(false)}
        title={editing ? `Edit ${editing.name}` : 'Add New Friend to Squad'}
      >
        <form onSubmit={saveMember} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Name</label>
              <input
                required
                disabled={!isAdmin && Boolean(editing)}
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Nickname</label>
              <input
                required
                value={form.nickname}
                onChange={(e) => setForm({ ...form, nickname: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Trip Status</label>
              <select
                value={form.status}
                onChange={(e) => setForm({ ...form, status: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              >
                <option value="confirmed">Confirmed</option>
                <option value="maybe">Maybe</option>
                <option value="not_joining">Can’t Make It</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Email</label>
              <input
                type="email"
                disabled={Boolean(editing)}
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="friend@example.com"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>

          {isAdmin && (
            <div>
              <label className="block text-xs font-bold mb-1">Role</label>
              <select
                value={form.role}
                disabled={editing?.userId === user?.userId}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm disabled:opacity-60"
              >
                <option value="member">Friend / Member</option>
                <option value="super_admin">Super Admin</option>
              </select>
            </div>
          )}

          {!editing && (
            <div>
              <label className="block text-xs font-bold mb-1">Member Login Password (min 6 chars)</label>
              <input
                type="password"
                minLength={6}
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Set password so this trip member can log in"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-bold mb-1">Personality Tags (comma separated)</label>
            <input
              value={form.tags}
              onChange={(e) => setForm({ ...form, tags: e.target.value })}
              placeholder="Coffee Addict, DSLR Pro, Night Owl"
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-bold mb-1">Bio / Fun Note</label>
            <textarea
              rows={3}
              value={form.bio}
              onChange={(e) => setForm({ ...form, bio: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>

          <button type="submit" className="w-full py-3 rounded-xl warm-cta text-white font-bold flex items-center justify-center gap-2">
            <Plus className="w-4 h-4" /> {editing ? 'Save Member Changes' : 'Add Friend to Squad'}
          </button>
        </form>
      </Modal>
    </div>
  );
}
