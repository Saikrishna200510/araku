import express from 'express';
import { v4 as uuid } from 'uuid';
import { db } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (_req, res) => {
  const games = await db.list('Games');
  const questions = await db.list('GameQuestions');
  const sessions = await db.list('GameSessions');
  const friends = await db.list('Friends');

  const leaderboard = [...friends]
    .sort((a, b) => (b.points || 0) - (a.points || 0))
    .map((f, idx) => ({
      rank: idx + 1,
      friendId: f.friendId,
      name: f.name,
      nickname: f.nickname,
      avatar: f.avatar,
      points: f.points || 0,
    }));

  res.json({ games, questions, sessions, leaderboard });
});

// Get questions for a specific game
router.get('/:gameId/questions', async (req, res) => {
  const questions = await db.findBy('GameQuestions', (q) => q.gameId === req.params.gameId);
  res.json({ questions });
});

// Add custom Truth/Dare, Quiz, Never Have I Ever, or Would You Rather question (Admin only)
router.post('/questions', requireAuth, requireAdmin, async (req, res) => {
  const q = {
    questionId: `gq-${uuid().slice(0, 8)}`,
    ...req.body,
    addedBy: req.user.name,
    createdAt: new Date().toISOString(),
  };
  await db.put('GameQuestions', q);
  res.status(201).json({ question: q });
});

router.put('/questions/:id', requireAuth, requireAdmin, async (req, res) => {
  const updated = await db.update('GameQuestions', req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Question not found' });
  res.json({ question: updated });
});

router.delete('/questions/:id', requireAuth, requireAdmin, async (req, res) => {
  await db.delete('GameQuestions', req.params.id);
  res.json({ success: true });
});

// Award points after game round
router.post('/score', requireAuth, async (req, res) => {
  const targetFriendId = req.body.friendId || req.user.friendId;
  const delta = Number(req.body.points || 10);
  const friend = await db.get('Friends', targetFriendId);
  if (!friend) return res.status(404).json({ error: 'Friend not found' });
  const updated = await db.update('Friends', targetFriendId, {
    points: (friend.points || 0) + delta,
  });
  res.json({ friend: updated });
});

export default router;
