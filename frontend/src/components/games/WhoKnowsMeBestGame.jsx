import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, HeartHandshake, Plus, XCircle } from 'lucide-react';
import { api } from '../../services/api';

export default function WhoKnowsMeBestGame({
  questions,
  currentPlayer,
  onAwardPoint,
  onQuestionAdded,
  isAdmin,
}) {
  const [idx, setIdx] = useState(0);
  const [selected, setSelected] = useState(null);
  const [score, setScore] = useState(0);

  const [targetFriend, setTargetFriend] = useState('');
  const [prompt, setPrompt] = useState('');
  const [optsText, setOptsText] = useState('');
  const [correctIndex, setCorrectIndex] = useState(0);

  const q = questions.length > 0 ? questions[idx % questions.length] : null;

  const handleSelect = (optIdx) => {
    if (selected !== null || !q) return;
    setSelected(optIdx);
    if (optIdx === q.correctIndex) {
      setScore((s) => s + 20);
      if (currentPlayer) onAwardPoint(currentPlayer.friendId, 20);
    }
  };

  const next = () => {
    if (questions.length === 0) return;
    setSelected(null);
    setIdx((i) => (i + 1) % questions.length);
  };

  const addQuestion = async (e) => {
    e.preventDefault();
    const options = optsText.split(',').map((s) => s.trim()).filter(Boolean);
    if (!prompt.trim() || options.length < 2 || !isAdmin) return;
    await api.post('/api/games/questions', {
      gameId: 'who-knows-me-best',
      targetFriend: targetFriend || currentPlayer?.name || 'Squad',
      prompt,
      options,
      correctIndex: Number(correctIndex),
    });
    setPrompt('');
    setOptsText('');
    onQuestionAdded?.();
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      {q ? (
        <>
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
              <HeartHandshake className="w-4 h-4" /> About: {q.targetFriend}
            </span>
            <span className="px-3 py-1 rounded-full bg-orange-500 text-white">
              Session Score: {score} pts
            </span>
          </div>

          <div className="p-6 rounded-3xl bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 shadow-lg space-y-4">
            <h3 className="text-xl font-black font-display">{q.prompt}</h3>
            <div className="space-y-2.5">
              {(q.options || []).map((opt, i) => {
                const isCorrect = i === q.correctIndex;
                const isChosen = selected === i;
                let cls = 'bg-slate-100 dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 border-transparent';
                if (selected !== null) {
                  if (isCorrect) cls = 'bg-emerald-500/20 border-emerald-500 text-emerald-800 dark:text-emerald-200';
                  else if (isChosen) cls = 'bg-rose-500/20 border-rose-500 text-rose-700 dark:text-rose-200';
                }
                return (
                  <button
                    key={i}
                    onClick={() => handleSelect(i)}
                    className={`w-full text-left px-4 py-3 rounded-xl border-2 font-semibold text-sm flex items-center justify-between transition ${cls}`}
                  >
                    <span>{opt}</span>
                    {selected !== null && isCorrect && <CheckCircle2 className="w-4 h-4 text-emerald-600" />}
                    {selected !== null && isChosen && !isCorrect && <XCircle className="w-4 h-4 text-rose-500" />}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="flex justify-end">
            <button
              onClick={next}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl warm-cta text-white font-bold text-sm"
            >
              Next Friend Question <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </>
      ) : (
        <div className="p-8 rounded-3xl bg-slate-100 dark:bg-slate-800/70 text-center text-sm text-slate-500">
          {isAdmin
            ? 'No Who Knows Me Best questions yet. Add one below!'
            : 'No Who Knows Me Best questions yet. Ask an Admin to add questions!'}
        </div>
      )}

      {isAdmin && (
        <form onSubmit={addQuestion} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2">
          <div className="text-xs font-bold">Add Question About a Friend</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              value={targetFriend}
              onChange={(e) => setTargetFriend(e.target.value)}
              placeholder="Friend name"
              className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <input
              type="number"
              min={0}
              max={3}
              value={correctIndex}
              onChange={(e) => setCorrectIndex(e.target.value)}
              placeholder="Correct option index (0-3)"
              className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            />
          </div>
          <input
            required
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Question prompt"
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
          />
          <div className="flex gap-2">
            <input
              required
              value={optsText}
              onChange={(e) => setOptsText(e.target.value)}
              placeholder="Options comma separated (e.g. Tea, Coffee, Juice, Water)"
              className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1">
              <Plus className="w-3.5 h-3.5" /> Add
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
