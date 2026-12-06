import express from 'express';
import { v4 as uuid } from 'uuid';
import { db } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (_req, res) => {
  const trip = await db.get('TripDetails', 'araku-2026');
  const friends = await db.list('Friends');
  const achievements = await db.list('Achievements');
  const challenges = await db.list('Challenges');
  const destinations = await db.list('Destinations');

  const leaderboard = [...friends]
    .sort((a, b) => (b.points || 0) - (a.points || 0))
    .map((f, index) => ({ ...f, rank: index + 1 }));

  res.json({
    leaderboard,
    achievements,
    challenges,
    playlist: trip?.playlist || [],
    emergencyContacts: trip?.emergencyContacts || [],
    destinations,
  });
});

router.post('/challenges', requireAuth, async (req, res) => {
  const ch = {
    challengeId: `ch-${uuid().slice(0, 8)}`,
    title: req.body.title,
    description: req.body.description || '',
    points: Number(req.body.points || 40),
    category: req.body.category || 'Fun',
    completedBy: [],
    createdAt: new Date().toISOString(),
  };
  await db.put('Challenges', ch);
  res.status(201).json({ challenge: ch });
});

router.post('/challenges/:id/complete', requireAuth, async (req, res) => {
  const ch = await db.get('Challenges', req.params.id);
  if (!ch) return res.status(404).json({ error: 'Challenge not found' });
  const completedBy = ch.completedBy || [];
  if (!completedBy.includes(req.user.friendId)) {
    const updated = await db.update('Challenges', req.params.id, {
      completedBy: [...completedBy, req.user.friendId],
    });
    const friend = await db.get('Friends', req.user.friendId);
    if (friend) {
      await db.update('Friends', friend.friendId, {
        points: (friend.points || 0) + (ch.points || 40),
      });
    }
    return res.json({ challenge: updated });
  }
  res.json({ challenge: ch });
});

router.delete('/challenges/:id', requireAuth, requireAdmin, async (req, res) => {
  await db.delete('Challenges', req.params.id);
  res.json({ success: true });
});

router.post('/achievements', requireAuth, requireAdmin, async (req, res) => {
  const ach = {
    achievementId: `ach-${uuid().slice(0, 8)}`,
    title: req.body.title,
    description: req.body.description || '',
    badge: req.body.badge || '🏆',
    recipientFriendId: req.body.recipientFriendId,
    recipientName: req.body.recipientName,
    points: Number(req.body.points || 50),
  };
  await db.put('Achievements', ach);
  res.status(201).json({ achievement: ach });
});

router.delete('/achievements/:id', requireAuth, requireAdmin, async (req, res) => {
  await db.delete('Achievements', req.params.id);
  res.json({ success: true });
});

router.post('/playlist', requireAuth, async (req, res) => {
  const trip = await db.get('TripDetails', 'araku-2026');
  const next = {
    id: `pl-${uuid().slice(0, 8)}`,
    title: req.body.title,
    artist: req.body.artist || '',
    platform: req.body.platform || 'Spotify',
    url: req.body.url,
  };
  const updated = await db.update('TripDetails', 'araku-2026', {
    playlist: [...(trip?.playlist || []), next],
  });
  res.status(201).json({ item: next, playlist: updated.playlist });
});

router.delete('/playlist/:id', requireAuth, requireAdmin, async (req, res) => {
  const trip = await db.get('TripDetails', 'araku-2026');
  const updated = await db.update('TripDetails', 'araku-2026', {
    playlist: (trip?.playlist || []).filter((p) => p.id !== req.params.id),
  });
  res.json({ playlist: updated.playlist });
});

router.post('/emergency', requireAuth, requireAdmin, async (req, res) => {
  const trip = await db.get('TripDetails', 'araku-2026');
  const next = {
    id: `ec-${uuid().slice(0, 8)}`,
    label: req.body.label,
    number: req.body.number,
    category: req.body.category || 'Emergency',
  };
  const updated = await db.update('TripDetails', 'araku-2026', {
    emergencyContacts: [...(trip?.emergencyContacts || []), next],
  });
  res.status(201).json({ contact: next, emergencyContacts: updated.emergencyContacts });
});

router.delete('/emergency/:id', requireAuth, requireAdmin, async (req, res) => {
  const trip = await db.get('TripDetails', 'araku-2026');
  const updated = await db.update('TripDetails', 'araku-2026', {
    emergencyContacts: (trip?.emergencyContacts || []).filter((c) => c.id !== req.params.id),
  });
  res.json({ emergencyContacts: updated.emergencyContacts });
});

export default router;
