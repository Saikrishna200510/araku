import React, { useState } from 'react';
import { ArrowRight, Check, Hand, Plus, X } from 'lucide-react';
import { api } from '../../services/api';

export default function NeverHaveIEverGame({
  questions,
  roomState,
  roomCode,
  socket,
  currentPlayer,
  onAwardPoint,
  onQuestionAdded,
  isAdmin,
}) {
  const [localIdx, setLocalIdx] = useState(0);
  const [newPrompt, setNewPrompt] = useState('');

  const idx = roomState?.questionIndex ?? localIdx;
  const q = questions.length > 0 ? questions[idx % questions.length] : null;
  const votes = roomState?.votes || {};

  const vote = (choice) => {
    if (!currentPlayer || !q) return;
    socket?.emit('game:vote', {
      roomCode,
      friendId: currentPlayer.friendId,
      choice,
    });
    if (choice === 'have') {
      onAwardPoint(currentPlayer.friendId, 5);
    }
  };

  const nextQuestion = () => {
    if (questions.length === 0) return;
    const next = (idx + 1) % questions.length;
    setLocalIdx(next);
    socket?.emit('game:syncState', {
      roomCode,
      patch: { questionIndex: next, votes: {} },
    });
  };

  const addPrompt = async (e) => {
    e.preventDefault();
    if (!newPrompt.trim() || !isAdmin) return;
    await api.post('/api/games/questions', {
      gameId: 'never-have-i-ever',
      prompt: newPrompt,
    });
    setNewPrompt('');
    onQuestionAdded?.();
  };

  const haveCount = Object.values(votes).filter((v) => v === 'have').length;
  const neverCount = Object.values(votes).filter((v) => v === 'never').length;

  return (
    <div className="space-y-6 max-w-3xl mx-auto">
      {q ? (
        <>
          <div className="p-8 rounded-3xl bg-gradient-to-br from-sky-900 to-emerald-950 text-white text-center shadow-xl">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-bold mb-4">
              <Hand className="w-4 h-4 text-orange-400" /> Prompt {(idx % questions.length) + 1} of {questions.length}
            </div>
            <h3 className="text-2xl sm:text-3xl font-black font-display leading-snug">{q.prompt}</h3>

            <div className="mt-7 flex flex-wrap justify-center gap-4">
              <button
                onClick={() => vote('have')}
                className={`px-6 py-3 rounded-2xl font-bold text-sm flex items-center gap-2 transition ${
                  votes[currentPlayer?.friendId] === 'have'
                    ? 'bg-orange-500 text-white ring-4 ring-orange-300/40'
                    : 'bg-white/15 hover:bg-orange-500/80'
                }`}
              >
                <Check className="w-4 h-4" /> Guilty — I Have! ({haveCount})
              </button>
              <button
                onClick={() => vote('never')}
                className={`px-6 py-3 rounded-2xl font-bold text-sm flex items-center gap-2 transition ${
                  votes[currentPlayer?.friendId] === 'never'
                    ? 'bg-emerald-500 text-white ring-4 ring-emerald-300/40'
                    : 'bg-white/15 hover:bg-emerald-500/80'
                }`}
              >
                <X className="w-4 h-4" /> Innocent — Never! ({neverCount})
              </button>
            </div>
          </div>

          <div className="flex items-center justify-between">
            <div className="text-xs text-slate-500">
              {Object.keys(votes).length} friend(s) voted this round
            </div>
            <button
              onClick={nextQuestion}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl warm-cta text-white font-bold text-sm"
            >
              Next Confession <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </>
      ) : (
        <div className="p-8 rounded-3xl bg-slate-100 dark:bg-slate-800/70 text-center text-sm text-slate-500">
          {isAdmin
            ? 'No Never Have I Ever prompts yet. Add your first prompt below!'
            : 'No Never Have I Ever prompts yet. Ask an Admin to add prompts!'}
        </div>
      )}

      {isAdmin && (
        <form onSubmit={addPrompt} className="flex gap-2">
          <input
            value={newPrompt}
            onChange={(e) => setNewPrompt(e.target.value)}
            placeholder="Add a Never Have I Ever statement..."
            className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
          />
          <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Add
          </button>
        </form>
      )}
    </div>
  );
}
