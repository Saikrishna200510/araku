import express from 'express';
import { v4 as uuid } from 'uuid';
import { db } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = express.Router();

router.get('/', async (_req, res) => {
  const days = (await db.list('Itinerary')).sort((a, b) => a.dayNumber - b.dayNumber);
  const destinations = await db.list('Destinations');
  res.json({ days, destinations });
});

router.patch('/destinations/:id/visited', requireAuth, async (req, res) => {
  const dest = await db.get('Destinations', req.params.id);
  if (!dest) return res.status(404).json({ error: 'Destination not found' });
  const visited = typeof req.body.visited === 'boolean' ? req.body.visited : !dest.visited;
  const updated = await db.update('Destinations', req.params.id, { visited });
  const io = req.app.get('io');
  io?.emit('itinerary:updated', { destination: updated });
  res.json({ destination: updated });
});

router.post('/destinations', requireAuth, requireAdmin, async (req, res) => {
  const dest = {
    destinationId: `dest-${uuid().slice(0, 8)}`,
    name: req.body.name,
    day: Number(req.body.day || 1),
    timeSlot: req.body.timeSlot || '',
    location: req.body.location || '',
    lat: Number(req.body.lat || 18.3273),
    lng: Number(req.body.lng || 82.8775),
    distanceFromVizag: req.body.distanceFromVizag || '',
    visitTiming: req.body.visitTiming || '',
    estimatedBudget: Number(req.body.estimatedBudget || 0),
    visited: false,
    image: req.body.image || '/images/hero-araku.png',
    description: req.body.description || '',
    highlights: Array.isArray(req.body.highlights) ? req.body.highlights : [],
  };
  await db.put('Destinations', dest);
  res.status(201).json({ destination: dest });
});

router.put('/destinations/:id', requireAuth, requireAdmin, async (req, res) => {
  const updated = await db.update('Destinations', req.params.id, req.body);
  if (!updated) return res.status(404).json({ error: 'Destination not found' });
  res.json({ destination: updated });
});

router.delete('/destinations/:id', requireAuth, requireAdmin, async (req, res) => {
  const ok = await db.delete('Destinations', req.params.id);
  if (!ok) return res.status(404).json({ error: 'Destination not found' });
  res.json({ success: true });
});

router.put('/days/:dayId', requireAuth, requireAdmin, async (req, res) => {
  const updated = await db.update('Itinerary', req.params.dayId, req.body);
  if (!updated) return res.status(404).json({ error: 'Itinerary day not found' });
  res.json({ day: updated });
});

router.post('/days', requireAuth, requireAdmin, async (req, res) => {
  const day = {
    dayId: `day-${uuid().slice(0, 8)}`,
    dayNumber: Number(req.body.dayNumber || 1),
    date: req.body.date || '',
    title: req.body.title || '',
    summary: req.body.summary || '',
    schedule: Array.isArray(req.body.schedule) ? req.body.schedule : [],
  };
  await db.put('Itinerary', day);
  res.status(201).json({ day });
});

router.delete('/days/:dayId', requireAuth, requireAdmin, async (req, res) => {
  const ok = await db.delete('Itinerary', req.params.dayId);
  if (!ok) return res.status(404).json({ error: 'Itinerary day not found' });
  res.json({ success: true });
});

export default router;
