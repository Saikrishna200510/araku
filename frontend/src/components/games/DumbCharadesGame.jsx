import React, { useEffect, useState } from 'react';
import { Clapperboard, Eye, Play, Plus, Timer, Trophy } from 'lucide-react';
import { api } from '../../services/api';

export default function DumbCharadesGame({
  questions,
  players,
  roomState,
  roomCode,
  socket,
  currentPlayer,
  onQuestionAdded,
  isAdmin,
}) {
  const [secretMovie, setSecretMovie] = useState(null);
  const [localTimer, setLocalTimer] = useState(60);
  const [running, setRunning] = useState(false);

  const [movieName, setMovieName] = useState('');
  const [language, setLanguage] = useState('Telugu');
  const [difficulty, setDifficulty] = useState('Medium');

  const charades = roomState?.charades || { teamA: 0, teamB: 0, activeTeam: 'A', actorId: null };

  useEffect(() => {
    if (!socket) return;
    const onMovie = ({ movie }) => {
      setSecretMovie(movie);
      setLocalTimer(60);
      setRunning(true);
    };
    socket.on('charades:secretMovie', onMovie);
    return () => socket.off('charades:secretMovie', onMovie);
  }, [socket]);

  useEffect(() => {
    if (!running || localTimer <= 0) {
      if (localTimer <= 0) setRunning(false);
      return;
    }
    const t = setTimeout(() => setLocalTimer((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [running, localTimer]);

  const startRound = (team) => {
    if (questions.length === 0) return;
    const pick = questions[Math.floor(Math.random() * questions.length)];
    const actor = currentPlayer || players[0];
    setSecretMovie(pick);
    setLocalTimer(60);
    setRunning(true);

    socket?.emit('charades:startRound', {
      roomCode,
      actorId: actor?.friendId,
      movie: pick,
      activeTeam: team,
    });
  };

  const awardTeam = (team) => {
    setRunning(false);
    socket?.emit('charades:score', { roomCode, team, delta: 1 });
  };

  const addMovie = async (e) => {
    e.preventDefault();
    if (!movieName.trim() || !isAdmin) return;
    await api.post('/api/games/questions', {
      gameId: 'dumb-charades',
      movie: movieName,
      language,
      difficulty,
    });
    setMovieName('');
    onQuestionAdded?.();
  };

  return (
    <div className="max-w-3xl mx-auto space-y-6">
      <div className="grid grid-cols-2 gap-4">
        <div className="p-5 rounded-3xl bg-emerald-900 text-white text-center shadow-lg">
          <div className="text-xs font-bold uppercase text-emerald-300">Team A</div>
          <div className="text-4xl font-black font-display mt-1">{charades.teamA}</div>
          <button
            onClick={() => awardTeam('A')}
            className="mt-3 px-4 py-1.5 rounded-xl bg-emerald-500 text-slate-950 text-xs font-bold"
          >
            +1 Point Team A
          </button>
        </div>
        <div className="p-5 rounded-3xl bg-sky-900 text-white text-center shadow-lg">
          <div className="text-xs font-bold uppercase text-sky-300">Team B</div>
          <div className="text-4xl font-black font-display mt-1">{charades.teamB}</div>
          <button
            onClick={() => awardTeam('B')}
            className="mt-3 px-4 py-1.5 rounded-xl bg-orange-500 text-white text-xs font-bold"
          >
            +1 Point Team B
          </button>
        </div>
      </div>

      <div className="p-7 rounded-3xl bg-white/80 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 text-center space-y-4 shadow-xl">
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-orange-600">
            <Clapperboard className="w-4 h-4" /> Team {charades.activeTeam} Acting ({questions.length} movies in deck)
          </span>
          <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-black ${
            localTimer <= 10 && running ? 'bg-rose-600 text-white animate-pulse' : 'bg-slate-900 text-white'
          }`}>
            <Timer className="w-3.5 h-3.5" /> {localTimer}s
          </span>
        </div>

        {questions.length === 0 ? (
          <div className="py-6 text-sm text-slate-500">
            {isAdmin
              ? 'No movies in the deck yet. Add movie names below to start!'
              : 'No movies in the deck yet. Ask an Admin to add movies!'}
          </div>
        ) : secretMovie && (charades.actorId === currentPlayer?.friendId || !charades.actorId) ? (
          <div className="py-4">
            <div className="text-xs font-bold uppercase text-emerald-600 flex items-center justify-center gap-1">
              <Eye className="w-3.5 h-3.5" /> Secret Movie Name (Act Without Speaking!)
            </div>
            <h3 className="text-3xl font-black font-display mt-2 text-slate-900 dark:text-white">
              {secretMovie.movie}
            </h3>
            <div className="text-xs text-slate-500 mt-1">
              {secretMovie.language} • {secretMovie.difficulty}
            </div>
          </div>
        ) : (
          <div className="py-6 text-sm text-slate-500">
            <Trophy className="w-8 h-8 mx-auto text-orange-500 mb-2" />
            Click below to draw a secret movie and start the 60-second timer!
          </div>
        )}

        <div className="flex flex-wrap justify-center gap-3">
          <button
            disabled={questions.length === 0}
            onClick={() => startRound('A')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-emerald-700 text-white text-xs font-bold disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" /> Deal Movie for Team A
          </button>
          <button
            disabled={questions.length === 0}
            onClick={() => startRound('B')}
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl warm-cta text-white text-xs font-bold disabled:opacity-50"
          >
            <Play className="w-3.5 h-3.5" /> Deal Movie for Team B
          </button>
        </div>
      </div>

      {isAdmin && (
        <form onSubmit={addMovie} className="flex flex-wrap gap-2">
          <input
            required
            value={movieName}
            onChange={(e) => setMovieName(e.target.value)}
            placeholder="Add movie title..."
            className="flex-1 min-w-[180px] px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
          />
          <select
            value={language}
            onChange={(e) => setLanguage(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
          >
            <option>Telugu</option>
            <option>Hindi</option>
            <option>English</option>
          </select>
          <select
            value={difficulty}
            onChange={(e) => setDifficulty(e.target.value)}
            className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
          >
            <option>Easy</option>
            <option>Medium</option>
            <option>Hard</option>
          </select>
          <button type="submit" className="px-4 py-2 rounded-xl bg-emerald-700 text-white text-xs font-bold inline-flex items-center gap-1">
            <Plus className="w-3.5 h-3.5" /> Add Movie
          </button>
        </form>
      )}
    </div>
  );
}
