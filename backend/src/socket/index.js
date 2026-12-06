import { db } from '../config/db.js';

const rooms = new Map();

function getOrCreateRoom(roomCode) {
  const code = (roomCode || 'GANG-ARAKU').toUpperCase().trim();
  if (!rooms.has(code)) {
    rooms.set(code, {
      roomCode: code,
      activeGame: 'truth-or-dare',
      players: [],
      gameState: {
        questionIndex: 0,
        votes: {},
        scores: {},
        wheelResult: null,
        mafia: {
          phase: 'lobby', // lobby | night | day | ended
          round: 1,
          roles: {}, // socketId -> role
          alive: {}, // playerId -> boolean
          nightActions: { mafiaTarget: null, doctorSave: null, detectiveCheck: null },
          dayVotes: {},
          lastEvent: 'Waiting for at least 4 players to start Mafia night!',
          winner: null,
        },
        charades: {
          teamA: 0,
          teamB: 0,
          activeTeam: 'A',
          actorId: null,
          movie: null,
          timerRunning: false,
          secondsLeft: 60,
        },
      },
    });
  }
  return rooms.get(code);
}

function publicRoomSnapshot(room) {
  // Strip secret mafia roles & charades movie from public broadcast
  return {
    roomCode: room.roomCode,
    activeGame: room.activeGame,
    players: room.players.map(({ socketId, friendId, name, avatar }) => ({
      socketId,
      friendId,
      name,
      avatar,
    })),
    gameState: {
      ...room.gameState,
      mafia: {
        phase: room.gameState.mafia.phase,
        round: room.gameState.mafia.round,
        alive: room.gameState.mafia.alive,
        dayVotes: room.gameState.mafia.dayVotes,
        lastEvent: room.gameState.mafia.lastEvent,
        winner: room.gameState.mafia.winner,
        rolesRevealed:
          room.gameState.mafia.phase === 'ended' ? room.gameState.mafia.roles : undefined,
      },
      charades: {
        ...room.gameState.charades,
        movie: undefined, // Sent privately to actor or when round ends
      },
    },
  };
}

export function initSocket(io) {
  io.on('connection', (socket) => {
    socket.on('room:join', async ({ roomCode, player }) => {
      const code = (roomCode || 'GANG-ARAKU').toUpperCase().trim();
      const room = getOrCreateRoom(code);

      socket.join(code);
      socket.data.roomCode = code;
      socket.data.player = player;

      const existingIdx = room.players.findIndex(
        (p) => p.friendId === player.friendId || p.socketId === socket.id
      );
      const entry = {
        socketId: socket.id,
        friendId: player.friendId,
        name: player.name,
        avatar: player.avatar,
      };
      if (existingIdx >= 0) room.players[existingIdx] = entry;
      else room.players.push(entry);

      if (room.gameState.scores[player.friendId] === undefined) {
        room.gameState.scores[player.friendId] = 0;
      }

      await db.put('GameSessions', {
        sessionId: code,
        roomCode: code,
        activeGame: room.activeGame,
        playerCount: room.players.length,
        updatedAt: new Date().toISOString(),
      });

      io.to(code).emit('room:update', publicRoomSnapshot(room));
    });

    socket.on('game:select', ({ roomCode, gameId }) => {
      const room = getOrCreateRoom(roomCode || socket.data.roomCode);
      room.activeGame = gameId;
      room.gameState.questionIndex = 0;
      room.gameState.votes = {};
      io.to(room.roomCode).emit('room:update', publicRoomSnapshot(room));
    });

    socket.on('game:syncState', ({ roomCode, patch }) => {
      const room = getOrCreateRoom(roomCode || socket.data.roomCode);
      room.gameState = {
        ...room.gameState,
        ...patch,
      };
      io.to(room.roomCode).emit('room:update', publicRoomSnapshot(room));
    });

    socket.on('game:vote', ({ roomCode, friendId, choice }) => {
      const room = getOrCreateRoom(roomCode || socket.data.roomCode);
      room.gameState.votes[friendId] = choice;
      io.to(room.roomCode).emit('room:update', publicRoomSnapshot(room));
    });

    socket.on('game:awardPoint', ({ roomCode, friendId, points = 10 }) => {
      const room = getOrCreateRoom(roomCode || socket.data.roomCode);
      room.gameState.scores[friendId] = (room.gameState.scores[friendId] || 0) + points;
      io.to(room.roomCode).emit('room:update', publicRoomSnapshot(room));
    });

    socket.on('game:spinWheel', ({ roomCode, category, result, rotation }) => {
      const room = getOrCreateRoom(roomCode || socket.data.roomCode);
      room.gameState.wheelResult = {
        category,
        result,
        rotation,
        spunBy: socket.data.player?.name || 'Someone',
        at: Date.now(),
      };
      io.to(room.roomCode).emit('room:update', publicRoomSnapshot(room));
    });

    // === MAFIA / WEREWOLF ENGINE ===
    socket.on('mafia:start', ({ roomCode }) => {
      const room = getOrCreateRoom(roomCode || socket.data.roomCode);
      const players = room.players;
      if (players.length < 4) {
        socket.emit('game:error', { message: 'Need at least 4 players in the room to start Mafia!' });
        return;
      }

      const shuffled = [...players].sort(() => Math.random() - 0.5);
      const roles = {};
      const alive = {};
      const mafiaCount = players.length >= 7 ? 2 : 1;

      shuffled.forEach((p, idx) => {
        alive[p.friendId] = true;
        if (idx < mafiaCount) roles[p.friendId] = 'Mafia';
        else if (idx === mafiaCount) roles[p.friendId] = 'Doctor';
        else if (idx === mafiaCount + 1) roles[p.friendId] = 'Detective';
        else roles[p.friendId] = 'Villager';

        io.to(p.socketId).emit('mafia:secretRole', { role: roles[p.friendId] });
      });

      room.gameState.mafia = {
        phase: 'night',
        round: 1,
        roles,
        alive,
        nightActions: { mafiaTarget: null, doctorSave: null, detectiveCheck: null },
        dayVotes: {},
        lastEvent: 'Night 1 begins! Mafia, Doctor, and Detective are making secret moves.',
        winner: null,
      };
      io.to(room.roomCode).emit('room:update', publicRoomSnapshot(room));
    });

    socket.on('mafia:nightAction', ({ roomCode, friendId, actionType, targetId }) => {
      const room = getOrCreateRoom(roomCode || socket.data.roomCode);
      const mafia = room.gameState.mafia;
      if (mafia.phase !== 'night') return;
      const role = mafia.roles[friendId];

      if (actionType === 'kill' && role === 'Mafia') {
        mafia.nightActions.mafiaTarget = targetId;
      } else if (actionType === 'save' && role === 'Doctor') {
        mafia.nightActions.doctorSave = targetId;
      } else if (actionType === 'check' && role === 'Detective') {
        mafia.nightActions.detectiveCheck = targetId;
        const inspectedRole = mafia.roles[targetId];
        const targetPlayer = room.players.find((p) => p.friendId === targetId);
        socket.emit('mafia:detectiveResult', {
          targetName: targetPlayer?.name || targetId,
          isMafia: inspectedRole === 'Mafia',
        });
      }

      // Advance to Day if Mafia acted (or host forces resolve)
      io.to(room.roomCode).emit('room:update', publicRoomSnapshot(room));
    });

    socket.on('mafia:resolveNight', ({ roomCode }) => {
      const room = getOrCreateRoom(roomCode || socket.data.roomCode);
      const mafia = room.gameState.mafia;
      const { mafiaTarget, doctorSave } = mafia.nightActions;

      let msg = 'Dawn breaks! Everyone survived the night peacefully.';
      if (mafiaTarget && mafiaTarget !== doctorSave) {
        mafia.alive[mafiaTarget] = false;
        const victim = room.players.find((p) => p.friendId === mafiaTarget);
        msg = `Dawn breaks! ${victim?.name || 'A traveler'} was eliminated in the mist!`;
      } else if (mafiaTarget && mafiaTarget === doctorSave) {
        msg = 'Dawn breaks! The Doctor miraculously saved the Mafia’s target!';
      }

      mafia.phase = 'day';
      mafia.dayVotes = {};
      mafia.lastEvent = msg;

      const winner = checkMafiaWinner(mafia, room.players);
      if (winner) {
        mafia.phase = 'ended';
        mafia.winner = winner;
        mafia.lastEvent = `${winner} win the game!`;
      }

      io.to(room.roomCode).emit('room:update', publicRoomSnapshot(room));
    });

    socket.on('mafia:dayVote', ({ roomCode, voterId, targetId }) => {
      const room = getOrCreateRoom(roomCode || socket.data.roomCode);
      const mafia = room.gameState.mafia;
      if (mafia.phase !== 'day' || !mafia.alive[voterId]) return;
      mafia.dayVotes[voterId] = targetId;
      io.to(room.roomCode).emit('room:update', publicRoomSnapshot(room));
    });

    socket.on('mafia:resolveDay', ({ roomCode }) => {
      const room = getOrCreateRoom(roomCode || socket.data.roomCode);
      const mafia = room.gameState.mafia;
      const counts = {};
      for (const t of Object.values(mafia.dayVotes)) {
        counts[t] = (counts[t] || 0) + 1;
      }
      let eliminated = null;
      let maxVotes = 0;
      for (const [tid, c] of Object.entries(counts)) {
        if (c > maxVotes) {
          maxVotes = c;
          eliminated = tid;
        }
      }

      let msg = 'Town could not reach a majority — nobody was eliminated.';
      if (eliminated && maxVotes > 0) {
        mafia.alive[eliminated] = false;
        const p = room.players.find((x) => x.friendId === eliminated);
        msg = `${p?.name || eliminated} was voted out (${mafia.roles[eliminated]})!`;
      }

      const winner = checkMafiaWinner(mafia, room.players);
      if (winner) {
        mafia.phase = 'ended';
        mafia.winner = winner;
        mafia.lastEvent = `${msg} ${winner} win!`;
      } else {
        mafia.phase = 'night';
        mafia.round += 1;
        mafia.nightActions = { mafiaTarget: null, doctorSave: null, detectiveCheck: null };
        mafia.lastEvent = `${msg} Night ${mafia.round} begins.`;
      }

      io.to(room.roomCode).emit('room:update', publicRoomSnapshot(room));
    });

    // === DUMB CHARADES ENGINE ===
    socket.on('charades:startRound', ({ roomCode, actorId, movie, activeTeam }) => {
      const room = getOrCreateRoom(roomCode || socket.data.roomCode);
      room.gameState.charades = {
        ...room.gameState.charades,
        actorId,
        movie,
        activeTeam: activeTeam || room.gameState.charades.activeTeam,
        timerRunning: true,
        secondsLeft: 60,
      };

      const actor = room.players.find((p) => p.friendId === actorId);
      if (actor) {
        io.to(actor.socketId).emit('charades:secretMovie', { movie });
      }
      io.to(room.roomCode).emit('room:update', publicRoomSnapshot(room));
    });

    socket.on('charades:score', ({ roomCode, team, delta = 1 }) => {
      const room = getOrCreateRoom(roomCode || socket.data.roomCode);
      if (team === 'A') room.gameState.charades.teamA += delta;
      else room.gameState.charades.teamB += delta;
      room.gameState.charades.timerRunning = false;
      io.to(room.roomCode).emit('room:update', publicRoomSnapshot(room));
    });

    socket.on('disconnect', () => {
      const code = socket.data.roomCode;
      if (!code || !rooms.has(code)) return;
      const room = rooms.get(code);
      room.players = room.players.filter((p) => p.socketId !== socket.id);
      io.to(code).emit('room:update', publicRoomSnapshot(room));
    });
  });
}

function checkMafiaWinner(mafia, players) {
  let mafiaAlive = 0;
  let townAlive = 0;
  for (const p of players) {
    if (!mafia.alive[p.friendId]) continue;
    if (mafia.roles[p.friendId] === 'Mafia') mafiaAlive++;
    else townAlive++;
  }
  if (mafiaAlive === 0) return 'Villagers';
  if (mafiaAlive >= townAlive) return 'Mafia';
  return null;
}
