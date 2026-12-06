import express from 'express';
import { v4 as uuid } from 'uuid';
import { db } from '../config/db.js';
import { requireAuth } from '../middleware/auth.js';
import { requireFields } from '../middleware/validate.js';

const router = express.Router();

router.get('/', async (_req, res) => {
  const posts = (await db.list('Posts')).sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );
  const comments = await db.list('Comments');
  const reactions = await db.list('Reactions');
  const notifications = (await db.list('Notifications')).sort(
    (a, b) => new Date(b.createdAt) - new Date(a.createdAt)
  );

  const enriched = posts.map((post) => ({
    ...post,
    comments: comments
      .filter((c) => c.postId === post.postId)
      .sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt)),
    reactions: reactions.filter((r) => r.postId === post.postId),
  }));

  res.json({ posts: enriched, notifications });
});

router.post('/', requireAuth, requireFields(['content']), async (req, res) => {
  const now = new Date().toISOString();
  const post = {
    postId: `post-${uuid().slice(0, 8)}`,
    friendId: req.user.friendId,
    authorName: req.user.name,
    authorAvatar: req.user.avatar,
    content: req.body.content,
    image: req.body.image || null,
    location: req.body.location || 'Araku Valley',
    createdAt: now,
  };
  await db.put('Posts', post);

  const friend = await db.get('Friends', req.user.friendId);
  if (friend) {
    await db.update('Friends', friend.friendId, { points: (friend.points || 0) + 10 });
  }

  const notif = {
    notificationId: `notif-${uuid().slice(0, 8)}`,
    title: `${req.user.name} posted an update`,
    message: post.content.slice(0, 90),
    type: 'feed',
    read: false,
    createdAt: now,
  };
  await db.put('Notifications', notif);

  const io = req.app.get('io');
  io?.emit('feed:post', { ...post, comments: [], reactions: [] });
  io?.emit('notification:new', notif);

  res.status(201).json({ post: { ...post, comments: [], reactions: [] } });
});

router.post('/:id/comments', requireAuth, requireFields(['text']), async (req, res) => {
  const post = await db.get('Posts', req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  const comment = {
    commentId: `cmt-${uuid().slice(0, 8)}`,
    postId: req.params.id,
    friendId: req.user.friendId,
    authorName: req.user.name,
    text: req.body.text,
    createdAt: new Date().toISOString(),
  };
  await db.put('Comments', comment);
  const io = req.app.get('io');
  io?.emit('feed:comment', comment);
  res.status(201).json({ comment });
});

router.post('/:id/reactions', requireAuth, requireFields(['emoji']), async (req, res) => {
  const existing = await db.findOne(
    'Reactions',
    (r) =>
      r.postId === req.params.id &&
      r.friendId === req.user.friendId &&
      r.emoji === req.body.emoji
  );
  if (existing) {
    await db.delete('Reactions', existing.reactionId);
    const io = req.app.get('io');
    io?.emit('feed:reaction_removed', { postId: req.params.id, reactionId: existing.reactionId });
    return res.json({ removed: true, reactionId: existing.reactionId });
  }
  const reaction = {
    reactionId: `react-${uuid().slice(0, 8)}`,
    postId: req.params.id,
    friendId: req.user.friendId,
    emoji: req.body.emoji,
    createdAt: new Date().toISOString(),
  };
  await db.put('Reactions', reaction);
  const io = req.app.get('io');
  io?.emit('feed:reaction', reaction);
  res.status(201).json({ reaction });
});

router.post('/notifications/read-all', requireAuth, async (_req, res) => {
  const notifs = await db.list('Notifications');
  for (const n of notifs) {
    if (!n.read) await db.update('Notifications', n.notificationId, { read: true });
  }
  res.json({ success: true });
});

router.delete('/:id', requireAuth, async (req, res) => {
  const post = await db.get('Posts', req.params.id);
  if (!post) return res.status(404).json({ error: 'Post not found' });
  if (post.friendId !== req.user.friendId && req.user.role !== 'super_admin') {
    return res.status(403).json({ error: 'Not authorized' });
  }
  await db.delete('Posts', req.params.id);
  res.json({ success: true });
});

export default router;
