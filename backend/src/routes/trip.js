import express from 'express';
import { v4 as uuid } from 'uuid';
import { db } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const router = express.Router();

// Public/Group Trip summary
router.get('/', async (_req, res) => {
  const trip = await db.get('TripDetails', 'araku-2026');
  const friends = await db.list('Friends');
  const destinations = await db.list('Destinations');
  const photos = await db.list('Photos');
  res.json({
    trip,
    destinations,
    stats: {
      totalFriends: friends.length,
      confirmedFriends: friends.filter((f) => f.status === 'confirmed').length,
      destinationsCount: destinations.length,
      visitedCount: destinations.filter((d) => d.visited).length,
      photosCount: photos.length,
    },
  });
});

let weatherCache = { data: null, expiresAt: 0 };

// Live Araku Valley Weather (10-minute in-memory cache; Open-Meteo live fetch only)
router.get('/weather', async (_req, res) => {
  if (weatherCache.data && Date.now() < weatherCache.expiresAt) {
    return res.json(weatherCache.data);
  }
  try {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 4000);
    const resp = await fetch(
      'https://api.open-meteo.com/v1/forecast?latitude=18.3273&longitude=82.8775&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,precipitation_probability_max&timezone=Asia%2FKolkata',
      { signal: controller.signal }
    );
    clearTimeout(timeout);
    if (resp.ok) {
      const data = await resp.json();
      const payload = {
        available: true,
        source: 'live',
        location: 'Araku Valley (911m)',
        current: {
          tempC: Math.round(data.current?.temperature_2m ?? 0),
          feelsLikeC: Math.round(data.current?.apparent_temperature ?? 0),
          humidity: data.current?.relative_humidity_2m ?? 0,
          windKmh: Math.round(data.current?.wind_speed_10m ?? 0),
          condition: 'Live Open-Meteo Telemetry',
        },
        forecast: (data.daily?.time || []).slice(0, 4).map((date, idx) => ({
          date,
          maxC: Math.round(data.daily.temperature_2m_max[idx]),
          minC: Math.round(data.daily.temperature_2m_min[idx]),
          rainChance: data.daily.precipitation_probability_max[idx] ?? 0,
        })),
      };
      weatherCache = { data: payload, expiresAt: Date.now() + 10 * 60 * 1000 };
      return res.json(payload);
    }
  } catch {
    // Live weather unavailable offline
  }

  res.json({
    available: false,
    location: 'Araku Valley (911m)',
    error: 'Live Open-Meteo weather telemetry is currently unreachable.',
  });
});

// Update trip dates / details (Admin)
router.put('/', requireAuth, requireAdmin, async (req, res) => {
  const updated = await db.update('TripDetails', 'araku-2026', req.body);
  await db.put('ActivityLogs', {
    logId: `log-${uuid().slice(0, 8)}`,
    actor: req.user.name,
    action: 'Updated trip details & dates',
    createdAt: new Date().toISOString(),
  });
  res.json({ trip: updated });
});

// Add announcement (Admin)
router.post('/announcements', requireAuth, requireAdmin, async (req, res) => {
  const trip = await db.get('TripDetails', 'araku-2026');
  const announcements = trip?.announcements || [];
  const next = {
    id: `ann-${uuid().slice(0, 8)}`,
    title: req.body.title,
    message: req.body.message,
    priority: req.body.priority || 'normal',
    createdAt: new Date().toISOString(),
  };
  const updated = await db.update('TripDetails', 'araku-2026', {
    announcements: [next, ...announcements],
  });
  const io = req.app.get('io');
  io?.emit('notification:new', {
    notificationId: `notif-${uuid().slice(0, 8)}`,
    title: `Admin Announcement: ${next.title}`,
    message: next.message,
    type: 'announcement',
    read: false,
    createdAt: next.createdAt,
  });
  res.status(201).json({ announcement: next, trip: updated });
});

router.delete('/announcements/:id', requireAuth, requireAdmin, async (req, res) => {
  const trip = await db.get('TripDetails', 'araku-2026');
  const filtered = (trip?.announcements || []).filter((a) => a.id !== req.params.id);
  const updated = await db.update('TripDetails', 'araku-2026', { announcements: filtered });
  res.json({ trip: updated });
});

export default router;
