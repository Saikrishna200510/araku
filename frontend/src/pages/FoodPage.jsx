import React, { useEffect, useState } from 'react';
import { Coffee, Flame, MapPin, Plus, ThumbsUp, Trash2, Trophy, UtensilsCrossed } from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import GlassCard from '../components/common/GlassCard';
import Modal from '../components/common/Modal';
import LoadingSpinner from '../components/common/LoadingSpinner';

export default function FoodPage() {
  const { user, isAuthenticated, isAdmin } = useAuth();
  const { socket, showToast } = useSocket();
  const [foods, setFoods] = useState([]);
  const [loading, setLoading] = useState(true);
  const [addModal, setAddModal] = useState(false);
  const [form, setForm] = useState({
    name: '',
    type: 'Local Dish',
    spot: '',
    priceRange: '',
    description: '',
    mustTry: true,
    image: '/images/bamboo-chicken.png',
  });

  const loadFoods = async () => {
    try {
      const data = await api.get('/api/food');
      setFoods(data.foods);
    } catch (err) {
      showToast('Backend Offline', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadFoods();
  }, []);

  useEffect(() => {
    if (!socket) return;
    const onVoted = ({ food }) => {
      setFoods((prev) =>
        prev
          .map((f) => (f.foodId === food.foodId ? food : f))
          .sort((a, b) => (b.votes?.length || 0) - (a.votes?.length || 0))
      );
    };
    socket.on('food:voted', onVoted);
    return () => socket.off('food:voted', onVoted);
  }, [socket]);

  const toggleVote = async (foodId) => {
    if (!isAuthenticated) {
      showToast('Sign in required', 'Join the gang to vote on where we eat next!');
      return;
    }
    const res = await api.post(`/api/food/${foodId}/vote`, {});
    setFoods((prev) =>
      prev
        .map((f) => (f.foodId === foodId ? res.food : f))
        .sort((a, b) => (b.votes?.length || 0) - (a.votes?.length || 0))
    );
  };

  const addSpot = async (e) => {
    e.preventDefault();
    if (!isAuthenticated) return;
    await api.post('/api/food', form);
    setAddModal(false);
    setForm({ name: '', type: 'Local Dish', spot: '', priceRange: '', description: '', mustTry: true, image: '/images/bamboo-chicken.png' });
    loadFoods();
  };

  const deleteFood = async (foodId) => {
    await api.del(`/api/food/${foodId}`);
    loadFoods();
  };

  if (loading) return <LoadingSpinner label="Loading food spots..." />;

  const leader = foods[0];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
            Araku Culinary Trail
          </span>
          <h1 className="text-3xl sm:text-4xl font-black font-display mt-1">
            Food, Coffee & Group Voting
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Suggest dishes or cafes and vote in real time on where the gang eats next.
          </p>
        </div>

        {isAuthenticated && (
          <button
            onClick={() => setAddModal(true)}
            className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl warm-cta text-white font-bold shadow-lg"
          >
            <Plus className="w-4 h-4" /> Suggest Food Spot
          </button>
        )}
      </div>

      {leader && (
        <GlassCard className="bg-gradient-to-r from-orange-500/20 via-amber-500/10 to-emerald-500/15 border-orange-400/40">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="w-14 h-14 rounded-2xl bg-orange-500 text-white flex items-center justify-center shadow-lg">
                <Trophy className="w-7 h-7" />
              </div>
              <div>
                <div className="text-xs font-extrabold uppercase tracking-wider text-orange-600 dark:text-orange-400">
                  #1 Gang Choice Right Now ({leader.votes?.length || 0} votes)
                </div>
                <h2 className="text-2xl font-black font-display">{leader.name}</h2>
                <p className="text-xs text-slate-600 dark:text-slate-300 flex items-center gap-1">
                  <MapPin className="w-3.5 h-3.5 text-emerald-600" /> {leader.spot} {leader.priceRange ? `• ${leader.priceRange}` : ''}
                </p>
              </div>
            </div>
            <button
              onClick={() => toggleVote(leader.foodId)}
              className="px-5 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-600 text-white text-sm font-bold transition"
            >
              {leader.votes?.includes(user?.friendId) ? '✓ Voted!' : 'Vote for #1'}
            </button>
          </div>
        </GlassCard>
      )}

      {foods.length === 0 ? (
        <GlassCard className="text-center py-12 space-y-3">
          <UtensilsCrossed className="w-10 h-10 mx-auto text-orange-500" />
          <h3 className="font-display font-bold text-lg">No Food Spots Recommended Yet</h3>
          <p className="text-xs text-slate-500">
            Sign in and click "Suggest Food Spot" to start the group food poll!
          </p>
        </GlassCard>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {foods.map((fd, idx) => {
            const voted = fd.votes?.includes(user?.friendId);
            return (
              <GlassCard key={fd.foodId} delay={idx * 0.05} className="p-0 overflow-hidden flex flex-col">
                <div className="relative h-52">
                  <img src={fd.image} alt={fd.name} className="w-full h-full object-cover" />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/80 via-transparent to-transparent" />
                  <div className="absolute top-3 left-3 flex gap-2">
                    <span className="px-2.5 py-1 rounded-full bg-slate-950/75 text-white text-xs font-bold backdrop-blur flex items-center gap-1">
                      {fd.type.toLowerCase().includes('coffee') ? (
                        <Coffee className="w-3 h-3 text-amber-300" />
                      ) : (
                        <UtensilsCrossed className="w-3 h-3 text-orange-400" />
                      )}
                      {fd.type}
                    </span>
                    {fd.mustTry && (
                      <span className="px-2.5 py-1 rounded-full bg-orange-500 text-white text-xs font-bold flex items-center gap-1">
                        <Flame className="w-3 h-3" /> Must Try
                      </span>
                    )}
                  </div>
                  {(isAdmin || user?.friendId === fd.createdBy) && (
                    <button
                      onClick={() => deleteFood(fd.foodId)}
                      className="absolute top-3 right-3 p-1.5 rounded-full bg-slate-950/70 text-rose-400 hover:bg-rose-600 hover:text-white transition"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                  <div className="absolute bottom-3 left-4 right-4 text-white">
                    <h3 className="text-lg font-black font-display">{fd.name}</h3>
                    <div className="text-xs text-emerald-200">{fd.spot}</div>
                  </div>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between space-y-4">
                  <div>
                    <p className="text-xs text-slate-600 dark:text-slate-300">{fd.description}</p>
                    {fd.priceRange && (
                      <div className="mt-3 text-xs font-bold text-emerald-700 dark:text-emerald-400">
                        Price: {fd.priceRange}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between">
                    <span className="text-sm font-black font-display text-slate-800 dark:text-slate-100">
                      {fd.votes?.length || 0} Gang Votes
                    </span>
                    <button
                      onClick={() => toggleVote(fd.foodId)}
                      className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold transition ${
                        voted
                          ? 'bg-orange-500 text-white shadow-md'
                          : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 hover:bg-emerald-200'
                      }`}
                    >
                      <ThumbsUp className="w-3.5 h-3.5" />
                      {voted ? 'Voted' : 'Vote to Eat Here'}
                    </button>
                  </div>
                </div>
              </GlassCard>
            );
          })}
        </div>
      )}

      <Modal open={addModal} onClose={() => setAddModal(false)} title="Recommend Food / Cafe in Araku">
        <form onSubmit={addSpot} className="space-y-3">
          <div>
            <label className="block text-xs font-bold mb-1">Dish or Cafe Name</label>
            <input
              required
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold mb-1">Category</label>
              <select
                value={form.type}
                onChange={(e) => setForm({ ...form, type: e.target.value })}
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              >
                <option>Local Dish</option>
                <option>Coffee Shop & Roastery</option>
                <option>Restaurant Recommendation</option>
                <option>Street Food</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold mb-1">Price Range</label>
              <input
                value={form.priceRange}
                onChange={(e) => setForm({ ...form, priceRange: e.target.value })}
                placeholder="₹150 - ₹300"
                className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Photo</label>
            <select
              value={form.image}
              onChange={(e) => setForm({ ...form, image: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            >
              <option value="/images/bamboo-chicken.png">Bamboo Chicken & Coffee</option>
              <option value="/images/coffee-plantations.png">Coffee Estate</option>
              <option value="/images/tribal-museum.png">Tribal Heritage Dining</option>
            </select>
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Location / Restaurant Name</label>
            <input
              required
              value={form.spot}
              onChange={(e) => setForm({ ...form, spot: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <div>
            <label className="block text-xs font-bold mb-1">Description</label>
            <textarea
              rows={2}
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-sm"
            />
          </div>
          <button type="submit" className="w-full py-3 rounded-xl warm-cta text-white font-bold">
            Add to Food Poll
          </button>
        </form>
      </Modal>
    </div>
  );
}
