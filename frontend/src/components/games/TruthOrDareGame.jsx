import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Flame, Plus, RotateCw, Sparkles } from 'lucide-react';
import { api } from '../../services/api';

export default function TruthOrDareGame({
  questions,
  players,
  friends,
  roomCode,
  socket,
  onQuestionAdded,
  onAwardPoint,
  currentPlayer,
  isAdmin,
}) {
  const [mode, setMode] = useState('truth');
  const [spinning, setSpinning] = useState(false);
  const [wheelAngle, setWheelAngle] = useState(0);
  const [selectedPlayer, setSelectedPlayer] = useState(null);
  const [currentPrompt, setCurrentPrompt] = useState(null);
  const [customType, setCustomType] = useState('truth');
  const [customPrompt, setCustomPrompt] = useState('');

  const roster = players?.length > 0 ? players : friends;
  const truths = questions.filter((q) => q.type === 'truth');
  const dares = questions.filter((q) => q.type === 'dare');

  const spinForPlayer = (chosenType) => {
    const pool = chosenType === 'truth' ? truths : dares;
    if (pool.length === 0) {
      setMode(chosenType);
      setCurrentPrompt({ prompt: `No ${chosenType} questions added yet. Add one below!` });
      return;
    }
    setSpinning(true);
    setMode(chosenType);
    const extra = 720 + Math.floor(Math.random() * 360);
    const nextAngle = wheelAngle + extra;
    setWheelAngle(nextAngle);

    setTimeout(() => {
      const pickedPlayer = roster.length > 0 ? roster[Math.floor(Math.random() * roster.length)] : currentPlayer;
      const pickedQ = pool[Math.floor(Math.random() * pool.length)];
      setSelectedPlayer(pickedPlayer);
      setCurrentPrompt(pickedQ);
      setSpinning(false);
      socket?.emit('game:syncState', {
        roomCode,
        patch: { todTarget: pickedPlayer?.name, todPrompt: pickedQ?.prompt, todType: chosenType },
      });
    }, 1100);
  };

  const addCustom = async (e) => {
    e.preventDefault();
    if (!customPrompt.trim() || !isAdmin) return;
    await api.post('/api/games/questions', {
      gameId: 'truth-or-dare',
      type: customType,
      prompt: customPrompt,
    });
    setCustomPrompt('');
    onQuestionAdded?.();
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
        <div className="md:col-span-5 flex flex-col items-center">
          <div className="relative w-56 h-56 flex items-center justify-center">
            <div className="absolute -top-2 z-10 w-0 h-0 border-l-[10px] border-r-[10px] border-t-[18px] border-l-transparent border-r-transparent border-t-orange-500" />
            <motion.div
              animate={{ rotate: wheelAngle }}
              transition={{ duration: 1.1, ease: 'easeOut' }}
              className="w-52 h-52 rounded-full border-8 border-emerald-700 shadow-2xl flex items-center justify-center relative overflow-hidden"
              style={{
                background:
                  'conic-gradient(#1f6f4a 0deg 90deg, #f97316 90deg 180deg, #0284c7 180deg 270deg, #2e8b57 270deg 360deg)',
              }}
            >
              <div className="w-16 h-16 rounded-full bg-white dark:bg-slate-900 shadow-lg flex items-center justify-center font-display font-black text-xs text-center">
                SPIN!
              </div>
            </motion.div>
          </div>

          <div className="flex gap-3 mt-5">
            <button
              disabled={spinning}
              onClick={() => spinForPlayer('truth')}
              className="px-5 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-500 text-white font-bold text-sm shadow-lg transition flex items-center gap-1.5"
            >
              <RotateCw className={`w-4 h-4 ${spinning ? 'animate-spin' : ''}`} /> Spin Truth ({truths.length})
            </button>
            <button
              disabled={spinning}
              onClick={() => spinForPlayer('dare')}
              className="px-5 py-2.5 rounded-xl warm-cta text-white font-bold text-sm shadow-lg transition flex items-center gap-1.5"
            >
              <Flame className="w-4 h-4" /> Spin Dare ({dares.length})
            </button>
          </div>
        </div>

        <div className="md:col-span-7 space-y-4">
          <div className="p-6 rounded-3xl bg-gradient-to-br from-emerald-900 to-slate-900 text-white min-h-[200px] flex flex-col justify-between shadow-xl">
            <div className="flex items-center justify-between">
              <span className={`px-3 py-1 rounded-full text-xs font-extrabold uppercase ${
                mode === 'truth' ? 'bg-sky-500' : 'bg-orange-500'
              }`}>
                {mode.toUpperCase()}
              </span>
              {selectedPlayer && (
                <span className="text-xs font-bold text-emerald-300">
                  Target: {selectedPlayer.name}
                </span>
              )}
            </div>

            <p className="text-xl sm:text-2xl font-display font-bold my-4 leading-snug">
              {currentPrompt
                ? currentPrompt.prompt
                : isAdmin
                ? 'Add truths/dares below and click Spin Truth or Spin Dare!'
                : 'Click Spin Truth or Spin Dare to play!'}
            </p>

            {currentPrompt?.questionId && selectedPlayer && (
              <div className="flex justify-end">
                <button
                  onClick={() => onAwardPoint(selectedPlayer.friendId || currentPlayer?.friendId, 15)}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-xs"
                >
                  <Sparkles className="w-3.5 h-3.5" /> Completed! (+15 pts)
                </button>
              </div>
            )}
          </div>

          {isAdmin && (
            <form onSubmit={addCustom} className="flex flex-wrap gap-2">
              <select
                value={customType}
                onChange={(e) => setCustomType(e.target.value)}
                className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-bold"
              >
                <option value="truth">Custom Truth</option>
                <option value="dare">Custom Dare</option>
              </select>
              <input
                value={customPrompt}
                onChange={(e) => setCustomPrompt(e.target.value)}
                placeholder="Write a custom truth or dare..."
                className="flex-1 min-w-[200px] px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
              />
              <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1">
                <Plus className="w-3.5 h-3.5" /> Add
              </button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
