import express from 'express';
import { db } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/overview', requireAuth, requireAdmin, async (_req, res) => {
  const [friends, destinations, photos, videos, albums, expenses, posts, questions, logs] =
    await Promise.all([
      db.list('Friends'),
      db.list('Destinations'),
      db.list('Photos'),
      db.list('Videos'),
      db.list('Albums'),
      db.list('Expenses'),
      db.list('Posts'),
      db.list('GameQuestions'),
      db.list('ActivityLogs'),
    ]);

  res.json({
    stats: {
      friendsCount: friends.length,
      destinationsCount: destinations.length,
      visitedCount: destinations.filter((d) => d.visited).length,
      mediaCount: photos.length + videos.length,
      albumsCount: albums.length,
      totalBudgetSpent: expenses.reduce((s, e) => s + Number(e.amount || 0), 0),
      postsCount: posts.length,
      questionsCount: questions.length,
    },
    logs: logs.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt)).slice(0, 40),
  });
});

export default router;
