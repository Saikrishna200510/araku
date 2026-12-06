import React, { useEffect, useState } from 'react';
import { ArrowRight, Brain, Eye, EyeOff, Plus } from 'lucide-react';
import { api, resolveMediaUrl } from '../../services/api';

export default function MemoryChallengeGame({
  questions,
  currentPlayer,
  onAwardPoint,
  onQuestionAdded,
  isAdmin,
}) {
  const [idx, setIdx] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(6);
  const [phase, setPhase] = useState('memorize');
  const [chosen, setChosen] = useState(null);

  const [prompt, setPrompt] = useState('');
  const [opts, setOpts] = useState('');
  const [correctIndex, setCorrectIndex] = useState(0);
  const [file, setFile] = useState(null);

  const q = questions.length > 0 ? questions[idx % questions.length] : null;

  useEffect(() => {
    if (!q || phase !== 'memorize') return;
    if (secondsLeft <= 0) {
      setPhase('answer');
      return;
    }
    const t = setTimeout(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [phase, secondsLeft, q]);

  const pickOption = (i) => {
    if (chosen !== null || !q) return;
    setChosen(i);
    if (i === q.correctIndex && currentPlayer) {
      onAwardPoint(currentPlayer.friendId, 25);
    }
  };

  const nextRound = () => {
    if (questions.length === 0) return;
    setIdx((n) => (n + 1) % questions.length);
    setSecondsLeft(6);
    setPhase('memorize');
    setChosen(null);
  };

  const addChallenge = async (e) => {
    e.preventDefault();
    if (!file || !prompt.trim() || !isAdmin) return;
    const fd = new FormData();
    fd.append('file', file);
    const uploaded = await api.post('/api/gallery/upload-local', fd);
    const options = opts.split(',').map((s) => s.trim()).filter(Boolean);

    await api.post('/api/games/questions', {
      gameId: 'memory-challenge',
      image: uploaded.publicUrl,
      prompt,
      options,
      correctIndex: Number(correctIndex),
    });
    setPrompt('');
    setOpts('');
    setFile(null);
    setSecondsLeft(6);
    setPhase('memorize');
    onQuestionAdded?.();
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 text-center">
      {q ? (
        <>
          <div className="flex items-center justify-between text-xs font-bold">
            <span className="inline-flex items-center gap-1.5 text-emerald-700 dark:text-emerald-400">
              <Brain className="w-4 h-4" /> Photo Memory Challenge #{(idx % questions.length) + 1}
            </span>
            {phase === 'memorize' ? (
              <span className="px-3 py-1 rounded-full bg-orange-500 text-white animate-pulse">
                Memorize in {secondsLeft}s
              </span>
            ) : (
              <span className="px-3 py-1 rounded-full bg-sky-600 text-white">Answer Now!</span>
            )}
          </div>

          {phase === 'memorize' ? (
            <div className="space-y-3">
              <div className="relative rounded-3xl overflow-hidden shadow-xl border-4 border-emerald-600">
                <img src={resolveMediaUrl(q.image)} alt="Memorize trip detail" className="w-full h-72 object-cover" />
                <div className="absolute top-3 right-3 px-3 py-1 rounded-full bg-slate-950/75 text-white text-xs font-bold flex items-center gap-1">
                  <Eye className="w-3.5 h-3.5" /> Study every detail!
                </div>
              </div>
              <button
                onClick={() => setPhase('answer')}
                className="text-xs font-bold text-slate-500 underline"
              >
                Ready early? Skip to question
              </button>
            </div>
          ) : (
            <div className="p-6 rounded-3xl bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 space-y-4 shadow-lg">
              <div className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-500">
                <EyeOff className="w-4 h-4" /> Photo Hidden!
              </div>
              <h3 className="text-xl font-black font-display">{q.prompt}</h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-left">
                {(q.options || []).map((opt, i) => {
                  const isCorrect = i === q.correctIndex;
                  let cls = 'bg-slate-100 dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 border-transparent';
                  if (chosen !== null) {
                    if (isCorrect) cls = 'bg-emerald-500/20 border-emerald-500';
                    else if (chosen === i) cls = 'bg-rose-500/20 border-rose-500';
                  }
                  return (
                    <button
                      key={i}
                      onClick={() => pickOption(i)}
                      className={`p-3.5 rounded-xl border-2 text-sm font-bold transition ${cls}`}
                    >
                      {opt}
                    </button>
                  );
                })}
              </div>
              {chosen !== null && (
                <div className="pt-2">
                  <button
                    onClick={nextRound}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl warm-cta text-white font-bold text-sm"
                  >
                    Next Memory Photo <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              )}
            </div>
          )}
        </>
      ) : (
        <div className="p-8 rounded-3xl bg-slate-100 dark:bg-slate-800/70 text-sm text-slate-500">
          {isAdmin
            ? 'No Memory Challenge photos yet. Upload a trip photo and question below!'
            : 'No Memory Challenge photos yet. Ask an Admin to add challenges!'}
        </div>
      )}

      {isAdmin && (
        <form onSubmit={addChallenge} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2 text-left">
          <div className="text-xs font-bold">Add Memory Photo Challenge</div>
          <input
            required
            type="file"
            accept="image/*"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="w-full px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
          />
          <input
            required
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="Detail question about the photo"
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
          />
          <div className="flex gap-2">
            <input
              required
              value={opts}
              onChange={(e) => setOpts(e.target.value)}
              placeholder="Options comma separated"
              className="flex-1 px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <input
              type="number"
              min={0}
              max={3}
              value={correctIndex}
              onChange={(e) => setCorrectIndex(e.target.value)}
              className="w-16 px-2 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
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
