import express from 'express';
import { v4 as uuid } from 'uuid';
import { db } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (_req, res) => {
  const foods = await db.list('Foods');
  foods.sort((a, b) => (b.votes?.length || 0) - (a.votes?.length || 0));
  res.json({ foods });
});

router.post('/:id/vote', requireAuth, async (req, res) => {
  const food = await db.get('Foods', req.params.id);
  if (!food) return res.status(404).json({ error: 'Food item not found' });
  const votes = food.votes || [];
  const voted = votes.includes(req.user.friendId);
  const nextVotes = voted
    ? votes.filter((id) => id !== req.user.friendId)
    : [...votes, req.user.friendId];
  const updated = await db.update('Foods', req.params.id, { votes: nextVotes });
  const io = req.app.get('io');
  io?.emit('food:voted', { food: updated });
  res.json({ food: updated });
});

router.post('/', requireAuth, async (req, res) => {
  const food = {
    foodId: `food-${uuid().slice(0, 8)}`,
    name: req.body.name,
    type: req.body.type || 'Local Dish',
    spot: req.body.spot || '',
    priceRange: req.body.priceRange || '',
    image: req.body.image || '/images/bamboo-chicken.png',
    description: req.body.description || '',
    mustTry: Boolean(req.body.mustTry),
    createdBy: req.user.friendId,
    votes: [req.user.friendId],
  };
  await db.put('Foods', food);
  res.status(201).json({ food });
});

router.delete('/:id', requireAuth, async (req, res) => {
  const food = await db.get('Foods', req.params.id);
  if (!food) return res.status(404).json({ error: 'Food item not found' });
  if (req.user.role !== 'super_admin' && food.createdBy !== req.user.friendId) {
    return res.status(403).json({ error: 'Not authorized to remove this food spot' });
  }
  await db.delete('Foods', req.params.id);
  res.json({ success: true });
});

export default router;
