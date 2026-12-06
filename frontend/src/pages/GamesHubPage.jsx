import React, { useEffect, useState } from 'react';
import {
  Brain,
  Clapperboard,
  Copy,
  Disc3,
  Flame,
  Gamepad2,
  Hand,
  HeartHandshake,
  MoonStar,
  MountainSnow,
  Scale,
  UserSearch,
  Users,
} from 'lucide-react';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTrip } from '../context/TripContext';
import { useSocket } from '../context/SocketContext';
import GlassCard from '../components/common/GlassCard';
import LoadingSpinner from '../components/common/LoadingSpinner';

import TruthOrDareGame from '../components/games/TruthOrDareGame';
import NeverHaveIEverGame from '../components/games/NeverHaveIEverGame';
import WhoKnowsMeBestGame from '../components/games/WhoKnowsMeBestGame';
import GuessTheFriendGame from '../components/games/GuessTheFriendGame';
import SpinTheWheelGame from '../components/games/SpinTheWheelGame';
import WouldYouRatherGame from '../components/games/WouldYouRatherGame';
import ArakuQuizGame from '../components/games/ArakuQuizGame';
import MafiaWerewolfGame from '../components/games/MafiaWerewolfGame';
import MemoryChallengeGame from '../components/games/MemoryChallengeGame';
import DumbCharadesGame from '../components/games/DumbCharadesGame';

const ICON_MAP = {
  Flame,
  Hand,
  HeartHandshake,
  UserSearch,
  Disc3,
  Scale,
  MountainSnow,
  MoonStar,
  Brain,
  Clapperboard,
};

export default function GamesHubPage() {
  const { user, isAuthenticated } = useAuth();
  const { friends, destinations } = useTrip();
  const { socket, showToast } = useSocket();

  const [games, setGames] = useState([]);
  const [questions, setQuestions] = useState([]);
  const [foods, setFoods] = useState([]);
  const [challenges, setChallenges] = useState([]);
  const [activeGame, setActiveGame] = useState('truth-or-dare');
  const [roomCode, setRoomCode] = useState('GANG-ARAKU');
  const [roomInput, setRoomInput] = useState('GANG-ARAKU');
  const [roomSnapshot, setRoomSnapshot] = useState(null);
  const [loading, setLoading] = useState(true);

  const [guestName, setGuestName] = useState(() => localStorage.getItem('araku_guest_name') || '');
  const [guestNameInput, setGuestNameInput] = useState('');

  const currentPlayer = user
    ? { friendId: user.friendId, name: user.name, avatar: user.avatar }
    : guestName
    ? {
        friendId: `guest-${guestName.toLowerCase().replace(/[^a-z0-9]/g, '') || 'player'}`,
        name: guestName,
        avatar: `data:image/svg+xml;utf8,${encodeURIComponent(
          `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" rx="32" fill="#0284c7"/><text x="50%" y="55%" dominant-baseline="middle" text-anchor="middle" fill="#fff" font-family="Arial" font-size="24" font-weight="700">${guestName.slice(0, 2).toUpperCase()}</text></svg>`
        )}`,
      }
    : null;

  const loadGamesData = async () => {
    try {
      const [gamesRes, foodRes, extrasRes] = await Promise.all([
        api.get('/api/games'),
        api.get('/api/food'),
        api.get('/api/extras'),
      ]);
      setGames(gamesRes.games);
      setQuestions(gamesRes.questions);
      setFoods(foodRes.foods || []);
      setChallenges(extrasRes.challenges || []);
    } catch (err) {
      showToast('Backend Offline', err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadGamesData();
  }, []);

  useEffect(() => {
    if (!socket || !currentPlayer) return;
    socket.emit('room:join', { roomCode, player: currentPlayer });

    const onUpdate = (snap) => {
      setRoomSnapshot(snap);
      if (snap.activeGame) setActiveGame(snap.activeGame);
    };
    socket.on('room:update', onUpdate);
    return () => socket.off('room:update', onUpdate);
  }, [socket, roomCode, currentPlayer?.friendId]);

  const joinRoom = (e) => {
    e.preventDefault();
    const cleaned = roomInput.trim().toUpperCase() || 'GANG-ARAKU';
    setRoomCode(cleaned);
    showToast('Joined Game Room', `Connected to multiplayer room ${cleaned}`);
  };

  const setGuestIdentity = (e) => {
    e.preventDefault();
    const n = guestNameInput.trim();
    if (!n) return;
    localStorage.setItem('araku_guest_name', n);
    setGuestName(n);
  };

  const selectGame = (gameId) => {
    setActiveGame(gameId);
    socket?.emit('game:select', { roomCode, gameId });
  };

  const awardPoint = async (friendId, points = 10) => {
    socket?.emit('game:awardPoint', { roomCode, friendId, points });
    if (isAuthenticated) {
      try {
        await api.post('/api/games/score', { friendId, points });
      } catch {
        // Ignore for temporary guest players
      }
    }
  };

  if (loading) return <LoadingSpinner label="Loading Gaming Zone..." />;

  const gameQuestions = questions.filter((q) => q.gameId === activeGame);
  const players = roomSnapshot?.players || [];
  const activeMeta = games.find((g) => g.gameId === activeGame);

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-10 space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-orange-500">
            Real-Time Socket.IO Gaming Zone
          </span>
          <h1 className="text-3xl sm:text-4xl font-black font-display mt-1">
            Friends Multiplayer Games
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 mt-1">
            Share the Room Code so every friend’s phone syncs live across all 10 party games!
          </p>
        </div>

        <form onSubmit={joinRoom} className="flex flex-wrap items-center gap-2 glass px-3.5 py-2.5 rounded-2xl">
          <span className="text-xs font-bold text-slate-500">Room:</span>
          <input
            value={roomInput}
            onChange={(e) => setRoomInput(e.target.value.toUpperCase())}
            className="w-28 px-2.5 py-1 rounded-lg bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-mono font-bold"
          />
          <button type="submit" className="px-3 py-1.5 rounded-lg bg-emerald-700 text-white text-xs font-bold">
            Join
          </button>
          <button
            type="button"
            onClick={() => {
              navigator.clipboard?.writeText(roomCode);
              showToast('Room Code Copied', `Share "${roomCode}" with the gang!`);
            }}
            className="p-1.5 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-800"
            title="Copy Room Code"
          >
            <Copy className="w-4 h-4 text-orange-500" />
          </button>
        </form>
      </div>

      {!currentPlayer && (
        <GlassCard hover={false} className="flex flex-wrap items-center justify-between gap-4 bg-orange-50/70 dark:bg-orange-950/30">
          <div>
            <h3 className="font-bold text-sm">Enter your player name to join live multiplayer</h3>
            <p className="text-xs text-slate-500">Or sign in with your gang account to save scores permanently.</p>
          </div>
          <form onSubmit={setGuestIdentity} className="flex gap-2">
            <input
              required
              value={guestNameInput}
              onChange={(e) => setGuestNameInput(e.target.value)}
              placeholder="Your player name"
              className="px-3 py-2 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs"
            />
            <button type="submit" className="px-4 py-2 rounded-xl warm-cta text-white text-xs font-bold">
              Join Room
            </button>
          </form>
        </GlassCard>
      )}

      {/* Connected Players Strip */}
      <GlassCard hover={false} className="flex flex-wrap items-center justify-between gap-3 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-emerald-700 dark:text-emerald-400 mr-2">
            <Users className="w-4 h-4" /> Online in {roomCode} ({players.length}):
          </span>
          {players.map((p) => (
            <div
              key={p.friendId}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100/80 dark:bg-slate-800 text-xs font-bold"
            >
              <img src={p.avatar} alt={p.name} className="w-5 h-5 rounded-full" />
              <span>{p.name.split(' ')[0]}</span>
              <span className="text-orange-600 dark:text-orange-400">
                {roomSnapshot?.gameState?.scores?.[p.friendId] || 0}
              </span>
            </div>
          ))}
        </div>
      </GlassCard>

      {/* 10 Games Selector Grid */}
      <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
        {games.map((g) => {
          const Icon = ICON_MAP[g.icon] || Gamepad2;
          const active = g.gameId === activeGame;
          return (
            <button
              key={g.gameId}
              onClick={() => selectGame(g.gameId)}
              className={`p-3.5 rounded-2xl text-left transition border-2 flex flex-col justify-between gap-2 ${
                active
                  ? 'warm-cta text-white border-orange-300 shadow-xl scale-[1.02]'
                  : 'glass border-transparent hover:border-emerald-400/50'
              }`}
            >
              <Icon className={`w-6 h-6 ${active ? 'text-white' : 'text-orange-500'}`} />
              <div>
                <div className="font-display font-bold text-xs sm:text-sm leading-tight">{g.name}</div>
                <div className={`text-[10px] mt-0.5 ${active ? 'text-orange-100' : 'text-slate-500'}`}>
                  {g.category}
                </div>
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Game Arena */}
      <GlassCard hover={false} className="p-6 sm:p-8">
        <div className="mb-6 pb-4 border-b border-slate-200/70 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-2xl font-black font-display">{activeMeta?.name}</h2>
            <p className="text-xs text-slate-500">{activeMeta?.description}</p>
          </div>
          <span className="text-xs font-bold px-3 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300">
            Room: {roomCode}
          </span>
        </div>

        {activeGame === 'truth-or-dare' && (
          <TruthOrDareGame
            questions={gameQuestions}
            players={players}
            friends={friends}
            roomCode={roomCode}
            socket={socket}
            onQuestionAdded={loadGamesData}
            onAwardPoint={awardPoint}
            currentPlayer={currentPlayer}
            isAuthenticated={isAuthenticated}
          />
        )}
        {activeGame === 'never-have-i-ever' && (
          <NeverHaveIEverGame
            questions={gameQuestions}
            roomState={roomSnapshot?.gameState}
            roomCode={roomCode}
            socket={socket}
            currentPlayer={currentPlayer}
            onAwardPoint={awardPoint}
            onQuestionAdded={loadGamesData}
            isAuthenticated={isAuthenticated}
          />
        )}
        {activeGame === 'who-knows-me-best' && (
          <WhoKnowsMeBestGame
            questions={gameQuestions}
            currentPlayer={currentPlayer}
            onAwardPoint={awardPoint}
            onQuestionAdded={loadGamesData}
            isAuthenticated={isAuthenticated}
          />
        )}
        {activeGame === 'guess-the-friend' && (
          <GuessTheFriendGame
            questions={gameQuestions}
            friends={friends}
            currentPlayer={currentPlayer}
            onAwardPoint={awardPoint}
            onQuestionAdded={loadGamesData}
            isAuthenticated={isAuthenticated}
          />
        )}
        {activeGame === 'spin-the-wheel' && (
          <SpinTheWheelGame
            friends={friends}
            foods={foods}
            challenges={challenges}
            destinations={destinations}
            roomState={roomSnapshot?.gameState}
            roomCode={roomCode}
            socket={socket}
          />
        )}
        {activeGame === 'would-you-rather' && (
          <WouldYouRatherGame
            questions={gameQuestions}
            roomState={roomSnapshot?.gameState}
            roomCode={roomCode}
            socket={socket}
            currentPlayer={currentPlayer}
            onQuestionAdded={loadGamesData}
            isAuthenticated={isAuthenticated}
          />
        )}
        {activeGame === 'araku-quiz' && (
          <ArakuQuizGame
            questions={gameQuestions}
            currentPlayer={currentPlayer}
            onAwardPoint={awardPoint}
            onQuestionAdded={loadGamesData}
            isAuthenticated={isAuthenticated}
          />
        )}
        {activeGame === 'mafia-werewolf' && (
          <MafiaWerewolfGame
            players={players}
            roomState={roomSnapshot?.gameState}
            roomCode={roomCode}
            socket={socket}
            currentPlayer={currentPlayer}
          />
        )}
        {activeGame === 'memory-challenge' && (
          <MemoryChallengeGame
            questions={gameQuestions}
            currentPlayer={currentPlayer}
            onAwardPoint={awardPoint}
            onQuestionAdded={loadGamesData}
            isAuthenticated={isAuthenticated}
          />
        )}
        {activeGame === 'dumb-charades' && (
          <DumbCharadesGame
            questions={gameQuestions}
            players={players}
            roomState={roomSnapshot?.gameState}
            roomCode={roomCode}
            socket={socket}
            currentPlayer={currentPlayer}
            onQuestionAdded={loadGamesData}
            isAuthenticated={isAuthenticated}
          />
        )}
      </GlassCard>
    </div>
  );
}
