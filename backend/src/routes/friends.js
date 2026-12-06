import express from 'express';
import { v4 as uuid } from 'uuid';
import bcrypt from 'bcryptjs';
import { db } from '../config/db.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';
import { requireFields } from '../middleware/validate.js';
import { makeInitialsAvatar } from '../utils/avatar.js';

const router = express.Router();

router.get('/', async (_req, res) => {
  const friends = await db.list('Friends');
  const photos = await db.list('Photos');
  const enriched = friends.map((f) => ({
    ...f,
    galleryPhotos: photos.filter((p) => p.uploadedBy === f.friendId),
  }));
  res.json({ friends: enriched });
});

// Add friend (Admin)
router.post('/', requireAuth, requireAdmin, requireFields(['name', 'nickname']), async (req, res) => {
  const friendId = `friend-${uuid().slice(0, 8)}`;
  const userId = `user-${uuid().slice(0, 8)}`;
  const now = new Date().toISOString();
  const email = (
    req.body.email ||
    `${req.body.nickname.toLowerCase().replace(/[^a-z0-9]/g, '') || friendId}@araku.local`
  ).toLowerCase();
  const avatar = req.body.avatar || makeInitialsAvatar(req.body.name);

  const friend = {
    friendId,
    userId,
    name: req.body.name,
    nickname: req.body.nickname,
    email,
    role: req.body.role === 'super_admin' ? 'super_admin' : 'member',
    avatar,
    status: req.body.status || 'confirmed',
    tags: Array.isArray(req.body.tags)
      ? req.body.tags
      : String(req.body.tags || '')
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
    bio: req.body.bio || '',
    points: Number(req.body.points || 0),
    photosCount: 0,
    phone: req.body.phone || '',
    createdAt: now,
  };

  await db.put('Friends', friend);
  const rawPassword = req.body.password ? String(req.body.password) : uuid();
  const passwordHash = await bcrypt.hash(rawPassword, 10);
  await db.put('Users', {
    userId,
    friendId,
    name: friend.name,
    nickname: friend.nickname,
    email,
    passwordHash,
    role: friend.role,
    avatar,
    provider: 'local',
    createdAt: now,
  });

  await db.put('ActivityLogs', {
    logId: `log-${uuid().slice(0, 8)}`,
    actor: req.user.name,
    action: `Added friend ${friend.name} (${friend.nickname})`,
    createdAt: now,
  });

  res.status(201).json({ friend });
});

// Edit friend (Admin, or friend editing own status/bio/avatar)
router.put('/:id', requireAuth, async (req, res) => {
  const existing = await db.get('Friends', req.params.id);
  if (!existing) return res.status(404).json({ error: 'Friend not found' });

  const isAdmin = req.user.role === 'super_admin';
  const isSelf = req.user.friendId === req.params.id;
  if (!isAdmin && !isSelf) {
    return res.status(403).json({ error: 'Only Super Admin or the member can edit this profile' });
  }

  const allowedUpdates = isAdmin
    ? {
        name: req.body.name ?? existing.name,
        nickname: req.body.nickname ?? existing.nickname,
        status: req.body.status ?? existing.status,
        avatar: req.body.avatar ?? existing.avatar,
        bio: req.body.bio ?? existing.bio,
        role: req.body.role ?? existing.role,
        tags: Array.isArray(req.body.tags)
          ? req.body.tags
          : typeof req.body.tags === 'string'
          ? req.body.tags.split(',').map((t) => t.trim()).filter(Boolean)
          : existing.tags,
      }
    : {
        status: req.body.status ?? existing.status,
        bio: req.body.bio ?? existing.bio,
        nickname: req.body.nickname ?? existing.nickname,
        avatar: req.body.avatar ?? existing.avatar,
      };

  const updated = await db.update('Friends', req.params.id, allowedUpdates);
  if (existing.userId) {
    await db.update('Users', existing.userId, {
      name: updated.name,
      nickname: updated.nickname,
      role: updated.role,
      avatar: updated.avatar,
    });
  }
  res.json({ friend: updated });
});

// Remove friend (Admin)
router.delete('/:id', requireAuth, requireAdmin, async (req, res) => {
  const existing = await db.get('Friends', req.params.id);
  if (!existing) return res.status(404).json({ error: 'Friend not found' });
  if (existing.userId === req.user.userId) {
    return res.status(400).json({ error: 'Cannot remove the active Super Admin account.' });
  }
  await db.delete('Friends', req.params.id);
  if (existing.userId) {
    await db.delete('Users', existing.userId);
  }
  await db.put('ActivityLogs', {
    logId: `log-${uuid().slice(0, 8)}`,
    actor: req.user.name,
    action: `Removed friend ${existing.name}`,
    createdAt: new Date().toISOString(),
  });
  res.json({ success: true });
});

export default router;
