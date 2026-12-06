import React, { useState } from 'react';
import { motion } from 'framer-motion';
import confetti from 'canvas-confetti';
import { Disc3, Plus } from 'lucide-react';

const SLICE_COLORS = ['#1f6f4a', '#f97316', '#0284c7', '#2e8b57', '#ea580c', '#0ea5e9', '#145236', '#fb923c'];

export default function SpinTheWheelGame({
  friends = [],
  foods = [],
  challenges = [],
  destinations = [],
  roomState,
  roomCode,
  socket,
}) {
  const [category, setCategory] = useState('friends');
  const [customItems, setCustomItems] = useState([]);
  const [newSlice, setNewSlice] = useState('');
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [winner, setWinner] = useState(null);

  const categoryLabels = {
    friends: 'Random Friend',
    challenges: 'Random Challenge',
    food: 'Random Food',
    activities: 'Random Activity',
    custom: 'Custom Wheel',
  };

  const getItems = () => {
    if (category === 'friends') return friends.map((f) => f.name);
    if (category === 'challenges') return challenges.map((c) => c.title);
    if (category === 'food') return foods.map((fd) => fd.name);
    if (category === 'activities') return destinations.map((d) => d.name);
    return customItems;
  };

  const items = getItems().slice(0, 10);

  const addCustomSlice = (e) => {
    e.preventDefault();
    const trimmed = newSlice.trim();
    if (!trimmed) return;
    setCustomItems((prev) => [...prev, trimmed]);
    setNewSlice('');
    setCategory('custom');
  };

  const spin = () => {
    if (spinning || items.length === 0) return;
    setSpinning(true);
    const pickedIdx = Math.floor(Math.random() * items.length);
    const picked = items[pickedIdx];
    const nextRotation = rotation + 1080 + Math.floor(Math.random() * 360);
    setRotation(nextRotation);

    setTimeout(() => {
      setWinner(picked);
      setSpinning(false);
      confetti({ particleCount: 55, spread: 60 });
      socket?.emit('game:spinWheel', {
        roomCode,
        category: categoryLabels[category],
        result: picked,
        rotation: nextRotation,
      });
    }, 2200);
  };

  const synced = roomState?.wheelResult;

  return (
    <div className="space-y-6 text-center">
      <div className="flex flex-wrap justify-center gap-2">
        {Object.entries(categoryLabels).map(([key, label]) => (
          <button
            key={key}
            onClick={() => {
              setCategory(key);
              setWinner(null);
            }}
            className={`px-4 py-2 rounded-xl text-xs font-bold transition ${
              category === key
                ? 'bg-emerald-700 text-white shadow'
                : 'bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700'
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      {items.length === 0 ? (
        <div className="max-w-md mx-auto p-6 rounded-2xl bg-slate-100 dark:bg-slate-800/70 text-xs text-slate-500">
          No entries in <strong>{categoryLabels[category]}</strong> yet. Add items to that section or add custom wheel slices below!
        </div>
      ) : (
        <div className="relative w-72 h-72 mx-auto flex items-center justify-center">
          <div className="absolute -top-3 z-20 w-0 h-0 border-l-[12px] border-r-[12px] border-t-[22px] border-l-transparent border-r-transparent border-t-orange-500 drop-shadow" />
          <motion.div
            animate={{ rotate: rotation }}
            transition={{ duration: 2.2, ease: [0.17, 0.67, 0.24, 0.99] }}
            className="w-full h-full rounded-full border-8 border-emerald-900 shadow-2xl relative overflow-hidden"
            style={{
              background: `conic-gradient(${items
                .map((_, i) => {
                  const start = (i * 360) / items.length;
                  const end = ((i + 1) * 360) / items.length;
                  return `${SLICE_COLORS[i % SLICE_COLORS.length]} ${start}deg ${end}deg`;
                })
                .join(', ')})`,
            }}
          >
            {items.map((label, i) => {
              const angle = ((i + 0.5) * 360) / items.length;
              return (
                <div
                  key={label + i}
                  style={{ transform: `rotate(${angle}deg) translateY(-92px)` }}
                  className="absolute inset-0 flex items-center justify-center pointer-events-none"
                >
                  <span className="text-[10px] font-extrabold text-white drop-shadow max-w-[75px] truncate">
                    {label}
                  </span>
                </div>
              );
            })}
            <div className="absolute inset-0 m-auto w-14 h-14 rounded-full bg-white dark:bg-slate-900 shadow-xl flex items-center justify-center">
              <Disc3 className={`w-7 h-7 text-orange-500 ${spinning ? 'animate-spin' : ''}`} />
            </div>
          </motion.div>
        </div>
      )}

      <button
        onClick={spin}
        disabled={spinning || items.length === 0}
        className="px-8 py-3.5 rounded-2xl warm-cta text-white font-black text-base shadow-xl hover:scale-[1.02] transition disabled:opacity-50"
      >
        {spinning ? 'Spinning the Wheel...' : `Spin ${categoryLabels[category]} Wheel`}
      </button>

      <form onSubmit={addCustomSlice} className="max-w-md mx-auto flex gap-2">
        <input
          value={newSlice}
          onChange={(e) => setNewSlice(e.target.value)}
          placeholder="Add custom wheel option..."
          className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
        />
        <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1">
          <Plus className="w-3.5 h-3.5" /> Add Slice
        </button>
      </form>

      {(winner || synced) && (
        <div className="max-w-md mx-auto p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-300 dark:border-emerald-700">
          <div className="text-xs font-bold uppercase text-emerald-700 dark:text-emerald-400">
            {winner ? 'Wheel Result' : `Live Synced Result (${synced.category})`}
          </div>
          <div className="text-2xl font-black font-display text-orange-600 dark:text-orange-400 mt-1">
            {winner || synced.result}
          </div>
        </div>
      )}
    </div>
  );
}
