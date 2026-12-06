import React, { useEffect, useState } from 'react';
import { Eye, HeartPulse, MoonStar, Play, ShieldAlert, Skull, Sun, Vote } from 'lucide-react';

export default function MafiaWerewolfGame({ players, roomState, roomCode, socket, currentPlayer }) {
  const [myRole, setMyRole] = useState(null);
  const [detectiveNote, setDetectiveNote] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');

  const mafia = roomState?.mafia || { phase: 'lobby', round: 1, alive: {}, dayVotes: {}, lastEvent: '' };

  useEffect(() => {
    if (!socket) return;
    const onRole = ({ role }) => {
      setMyRole(role);
      setDetectiveNote(null);
      setErrorMsg('');
    };
    const onDetective = ({ targetName, isMafia }) => {
      setDetectiveNote(`${targetName} is ${isMafia ? 'MAFIA!' : 'INNOCENT (Not Mafia)'}`);
    };
    const onErr = ({ message }) => setErrorMsg(message);

    socket.on('mafia:secretRole', onRole);
    socket.on('mafia:detectiveResult', onDetective);
    socket.on('game:error', onErr);
    return () => {
      socket.off('mafia:secretRole', onRole);
      socket.off('mafia:detectiveResult', onDetective);
      socket.off('game:error', onErr);
    };
  }, [socket]);

  const startMafia = () => {
    setErrorMsg('');
    socket?.emit('mafia:start', { roomCode });
  };

  const nightAction = (actionType, targetId) => {
    if (!currentPlayer) return;
    socket?.emit('mafia:nightAction', {
      roomCode,
      friendId: currentPlayer.friendId,
      actionType,
      targetId,
    });
  };

  const dayVote = (targetId) => {
    if (!currentPlayer) return;
    socket?.emit('mafia:dayVote', {
      roomCode,
      voterId: currentPlayer.friendId,
      targetId,
    });
  };

  const isAlive = currentPlayer ? mafia.alive?.[currentPlayer.friendId] !== false : true;

  return (
    <div className="space-y-6">
      {/* Phase Banner */}
      <div className={`p-5 rounded-3xl text-white flex flex-wrap items-center justify-between gap-4 ${
        mafia.phase === 'night'
          ? 'bg-gradient-to-r from-slate-950 via-indigo-950 to-slate-900'
          : mafia.phase === 'day'
          ? 'bg-gradient-to-r from-amber-600 to-orange-600'
          : 'bg-gradient-to-r from-emerald-900 to-slate-900'
      }`}>
        <div className="flex items-center gap-3">
          {mafia.phase === 'night' ? <MoonStar className="w-8 h-8 text-indigo-300" /> : <Sun className="w-8 h-8 text-amber-200" />}
          <div>
            <div className="text-xs font-extrabold uppercase tracking-wider opacity-80">
              Round {mafia.round || 1} • Phase: {mafia.phase.toUpperCase()}
            </div>
            <div className="text-lg font-bold font-display">{mafia.lastEvent || 'Mafia / Werewolf Lobby'}</div>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {(mafia.phase === 'lobby' || mafia.phase === 'ended') && (
            <button
              onClick={startMafia}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-orange-500 hover:bg-orange-400 text-white text-xs font-bold shadow"
            >
              <Play className="w-3.5 h-3.5" /> Start New Mafia Game ({players.length} in room)
            </button>
          )}
          {mafia.phase === 'night' && (
            <button
              onClick={() => socket?.emit('mafia:resolveNight', { roomCode })}
              className="px-4 py-2 rounded-xl bg-amber-400 text-slate-950 text-xs font-bold"
            >
              End Night & Reveal Dawn
            </button>
          )}
          {mafia.phase === 'day' && (
            <button
              onClick={() => socket?.emit('mafia:resolveDay', { roomCode })}
              className="px-4 py-2 rounded-xl bg-slate-950 text-white text-xs font-bold"
            >
              Tally Town Votes & Start Night
            </button>
          )}
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-300 text-amber-800 dark:text-amber-200 text-xs font-bold">
          {errorMsg} (Tip: Open 4 browser tabs/devices signed in as different players in Room <code>{roomCode}</code> to play live!)
        </div>
      )}

      {/* Secret Role Card */}
      {myRole && (
        <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-slate-800 border border-emerald-300 dark:border-slate-700 flex flex-wrap items-center justify-between gap-3">
          <div>
            <span className="text-[11px] uppercase font-bold text-slate-500">Your Secret Role (Only visible on your device)</span>
            <div className="text-xl font-black font-display text-emerald-700 dark:text-emerald-400">
              {myRole} {!isAlive && '— (Eliminated)'}
            </div>
          </div>
          {detectiveNote && (
            <div className="px-3 py-1.5 rounded-xl bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-200 text-xs font-bold">
              Detective Result: {detectiveNote}
            </div>
          )}
        </div>
      )}

      {/* Players Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
        {players.map((p) => {
          const alive = mafia.alive?.[p.friendId] !== false;
          const votesAgainst = Object.values(mafia.dayVotes || {}).filter((id) => id === p.friendId).length;
          return (
            <div
              key={p.friendId}
              className={`p-4 rounded-2xl border transition ${
                alive
                  ? 'bg-white/80 dark:bg-slate-800/80 border-slate-200 dark:border-slate-700'
                  : 'bg-slate-200/60 dark:bg-slate-900/50 border-rose-300/40 opacity-60'
              }`}
            >
              <div className="flex items-center gap-3">
                <img src={p.avatar} alt={p.name} className="w-10 h-10 rounded-full" />
                <div className="min-w-0 flex-1">
                  <div className="font-bold text-sm truncate">{p.name}</div>
                  <div className="text-[11px] font-semibold">
                    {alive ? (
                      <span className="text-emerald-600">Alive</span>
                    ) : (
                      <span className="text-rose-500 inline-flex items-center gap-1">
                        <Skull className="w-3 h-3" /> Eliminated
                      </span>
                    )}
                    {mafia.rolesRevealed?.[p.friendId] && (
                      <span className="ml-1.5 text-orange-500">({mafia.rolesRevealed[p.friendId]})</span>
                    )}
                  </div>
                </div>
              </div>

              {alive && isAlive && mafia.phase === 'night' && (
                <div className="mt-3 flex flex-wrap gap-1.5">
                  {myRole === 'Mafia' && p.friendId !== currentPlayer?.friendId && (
                    <button
                      onClick={() => nightAction('kill', p.friendId)}
                      className="w-full py-1.5 rounded-lg bg-rose-600 text-white text-xs font-bold flex items-center justify-center gap-1"
                    >
                      <ShieldAlert className="w-3.5 h-3.5" /> Target
                    </button>
                  )}
                  {myRole === 'Doctor' && (
                    <button
                      onClick={() => nightAction('save', p.friendId)}
                      className="w-full py-1.5 rounded-lg bg-emerald-600 text-white text-xs font-bold flex items-center justify-center gap-1"
                    >
                      <HeartPulse className="w-3.5 h-3.5" /> Protect
                    </button>
                  )}
                  {myRole === 'Detective' && p.friendId !== currentPlayer?.friendId && (
                    <button
                      onClick={() => nightAction('check', p.friendId)}
                      className="w-full py-1.5 rounded-lg bg-sky-600 text-white text-xs font-bold flex items-center justify-center gap-1"
                    >
                      <Eye className="w-3.5 h-3.5" /> Inspect
                    </button>
                  )}
                </div>
              )}

              {alive && isAlive && mafia.phase === 'day' && (
                <button
                  onClick={() => dayVote(p.friendId)}
                  className="mt-3 w-full py-1.5 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-xs font-bold flex items-center justify-center gap-1"
                >
                  <Vote className="w-3.5 h-3.5" /> Vote Out ({votesAgainst})
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
