import React, { useState } from 'react';
import { ArrowRight, Plus, Scale } from 'lucide-react';
import { api } from '../../services/api';

export default function WouldYouRatherGame({
  questions,
  roomState,
  roomCode,
  socket,
  currentPlayer,
  onQuestionAdded,
  isAdmin,
}) {
  const [localIdx, setLocalIdx] = useState(0);
  const [optionA, setOptionA] = useState('');
  const [optionB, setOptionB] = useState('');

  const idx = roomState?.questionIndex ?? localIdx;
  const q = questions.length > 0 ? questions[idx % questions.length] : null;
  const votes = roomState?.votes || {};

  const vote = (opt) => {
    if (!currentPlayer || !q) return;
    socket?.emit('game:vote', {
      roomCode,
      friendId: currentPlayer.friendId,
      choice: opt,
    });
  };

  const next = () => {
    if (questions.length === 0) return;
    const n = (idx + 1) % questions.length;
    setLocalIdx(n);
    socket?.emit('game:syncState', { roomCode, patch: { questionIndex: n, votes: {} } });
  };

  const addDilemma = async (e) => {
    e.preventDefault();
    if (!optionA.trim() || !optionB.trim() || !isAdmin) return;
    await api.post('/api/games/questions', {
      gameId: 'would-you-rather',
      optionA,
      optionB,
    });
    setOptionA('');
    setOptionB('');
    onQuestionAdded?.();
  };

  const countA = Object.values(votes).filter((v) => v === 'A').length;
  const countB = Object.values(votes).filter((v) => v === 'B').length;
  const total = countA + countB;
  const pctA = total ? Math.round((countA / total) * 100) : 50;
  const pctB = total ? 100 - pctA : 50;
  const myChoice = votes[currentPlayer?.friendId];

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      {q ? (
        <>
          <div className="text-center">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-orange-500/15 text-orange-600 dark:text-orange-400 text-xs font-bold">
              <Scale className="w-4 h-4" /> Dilemma {(idx % questions.length) + 1} of {questions.length}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <button
              onClick={() => vote('A')}
              className={`p-6 rounded-3xl text-left transition border-2 flex flex-col justify-between min-h-[170px] ${
                myChoice === 'A'
                  ? 'bg-emerald-700 text-white border-emerald-400 shadow-xl'
                  : 'bg-emerald-950/90 text-white border-transparent hover:border-emerald-400'
              }`}
            >
              <span className="text-xs font-extrabold uppercase tracking-wider text-emerald-300">Option A</span>
              <p className="text-lg font-bold font-display my-3">{q.optionA}</p>
              <div className="text-xs font-bold text-emerald-200">{countA} votes ({total ? `${pctA}%` : '—'})</div>
            </button>

            <button
              onClick={() => vote('B')}
              className={`p-6 rounded-3xl text-left transition border-2 flex flex-col justify-between min-h-[170px] ${
                myChoice === 'B'
                  ? 'bg-orange-600 text-white border-amber-300 shadow-xl'
                  : 'bg-sky-950/90 text-white border-transparent hover:border-orange-400'
              }`}
            >
              <span className="text-xs font-extrabold uppercase tracking-wider text-orange-300">Option B</span>
              <p className="text-lg font-bold font-display my-3">{q.optionB}</p>
              <div className="text-xs font-bold text-orange-200">{countB} votes ({total ? `${pctB}%` : '—'})</div>
            </button>
          </div>

          {total > 0 && (
            <div className="h-4 rounded-full overflow-hidden flex bg-slate-200 dark:bg-slate-800 shadow-inner">
              <div className="bg-emerald-600 transition-all duration-500" style={{ width: `${pctA}%` }} />
              <div className="bg-orange-500 transition-all duration-500" style={{ width: `${pctB}%` }} />
            </div>
          )}

          <div className="flex justify-end">
            <button
              onClick={next}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl warm-cta text-white font-bold text-sm"
            >
              Next Dilemma <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </>
      ) : (
        <div className="p-8 rounded-3xl bg-slate-100 dark:bg-slate-800/70 text-center text-sm text-slate-500">
          {isAdmin
            ? 'No Would You Rather dilemmas yet. Create one below!'
            : 'No Would You Rather dilemmas yet. Ask an Admin to add dilemmas!'}
        </div>
      )}

      {isAdmin && (
        <form onSubmit={addDilemma} className="grid grid-cols-1 sm:grid-cols-5 gap-2">
          <input
            required
            value={optionA}
            onChange={(e) => setOptionA(e.target.value)}
            placeholder="Option A"
            className="sm:col-span-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
          />
          <input
            required
            value={optionB}
            onChange={(e) => setOptionB(e.target.value)}
            placeholder="Option B"
            className="sm:col-span-2 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
          />
          <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold inline-flex items-center justify-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </form>
      )}
    </div>
  );
}
