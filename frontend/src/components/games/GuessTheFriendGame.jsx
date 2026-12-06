import React, { useState } from 'react';
import { ArrowRight, CheckCircle2, Plus, UserSearch } from 'lucide-react';
import { api, resolveMediaUrl } from '../../services/api';

export default function GuessTheFriendGame({
  questions,
  friends,
  currentPlayer,
  onAwardPoint,
  onQuestionAdded,
  isAdmin,
}) {
  const [idx, setIdx] = useState(0);
  const [guess, setGuess] = useState(null);
  const [clue, setClue] = useState('');
  const [answerName, setAnswerName] = useState('');
  const [optionsText, setOptionsText] = useState('');
  const [imageFile, setImageFile] = useState(null);

  const q = questions.length > 0 ? questions[idx % questions.length] : null;

  const choose = (name) => {
    if (guess || !q) return;
    setGuess(name);
    if (name === q.answerName && currentPlayer) {
      onAwardPoint(currentPlayer.friendId, 20);
    }
  };

  const addMystery = async (e) => {
    e.preventDefault();
    if (!clue.trim() || !answerName.trim() || !isAdmin) return;
    let image = friends.find((f) => f.name === answerName)?.avatar || '';
    if (imageFile) {
      const fd = new FormData();
      fd.append('file', imageFile);
      const uploaded = await api.post('/api/gallery/upload-local', fd);
      image = uploaded.publicUrl;
    }
    const opts = optionsText
      ? optionsText.split(',').map((s) => s.trim()).filter(Boolean)
      : [answerName, ...friends.filter((f) => f.name !== answerName).slice(0, 3).map((f) => f.name)];

    await api.post('/api/games/questions', {
      gameId: 'guess-the-friend',
      image,
      clue,
      answerName,
      options: opts,
    });
    setClue('');
    setOptionsText('');
    setImageFile(null);
    onQuestionAdded?.();
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6 text-center">
      {q ? (
        <>
          <div className="p-6 rounded-3xl bg-gradient-to-br from-emerald-950 to-slate-900 text-white space-y-4 shadow-xl">
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
              <UserSearch className="w-4 h-4 text-orange-400" /> Mystery Throwback #{(idx % questions.length) + 1}
            </div>
            {q.image && (
              <img
                src={resolveMediaUrl(q.image)}
                alt="Mystery friend"
                className={`w-36 h-36 mx-auto rounded-3xl bg-white p-2 object-cover shadow-xl transition duration-500 ${
                  guess ? 'blur-0 scale-105' : 'blur-[3px]'
                }`}
              />
            )}
            <p className="text-sm sm:text-base font-medium text-emerald-100">{q.clue}</p>

            <div className="grid grid-cols-2 gap-3 pt-2">
              {(q.options || []).map((opt) => {
                const isAnswer = opt === q.answerName;
                let cls = 'bg-white/15 hover:bg-white/25';
                if (guess) {
                  if (isAnswer) cls = 'bg-emerald-500 text-white';
                  else if (guess === opt) cls = 'bg-rose-500 text-white';
                }
                return (
                  <button
                    key={opt}
                    onClick={() => choose(opt)}
                    className={`py-3 px-4 rounded-xl font-bold text-sm transition flex items-center justify-center gap-1.5 ${cls}`}
                  >
                    {opt}
                    {guess && isAnswer && <CheckCircle2 className="w-4 h-4" />}
                  </button>
                );
              })}
            </div>

            {guess && (
              <div className="text-sm font-bold text-orange-300 pt-2">
                {guess === q.answerName
                  ? `Spot on! That’s ${q.answerName}! (+20 pts)`
                  : `Nope! It was ${q.answerName}!`}
              </div>
            )}
          </div>

          <button
            onClick={() => {
              setGuess(null);
              setIdx((i) => (i + 1) % questions.length);
            }}
            className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl warm-cta text-white font-bold text-sm"
          >
            Next Mystery Friend <ArrowRight className="w-4 h-4" />
          </button>
        </>
      ) : (
        <div className="p-8 rounded-3xl bg-slate-100 dark:bg-slate-800/70 text-sm text-slate-500">
          {isAdmin
            ? 'No Guess the Friend cards yet. Upload a funny throwback photo & clue below!'
            : 'No Guess the Friend cards yet. Ask an Admin to add cards!'}
        </div>
      )}

      {isAdmin && (
        <form onSubmit={addMystery} className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800 space-y-2 text-left">
          <div className="text-xs font-bold">Add Mystery Photo & Clue</div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            <input
              required
              value={answerName}
              onChange={(e) => setAnswerName(e.target.value)}
              placeholder="Correct friend name"
              className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setImageFile(e.target.files?.[0] || null)}
              className="px-2 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            />
          </div>
          <input
            required
            value={clue}
            onChange={(e) => setClue(e.target.value)}
            placeholder="Clue about this friend"
            className="w-full px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
          />
          <div className="flex gap-2">
            <input
              value={optionsText}
              onChange={(e) => setOptionsText(e.target.value)}
              placeholder="Optional choices comma-separated"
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
