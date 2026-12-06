import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import multer from 'multer';
import { v4 as uuid } from 'uuid';
import { PutObjectCommand } from '@aws-sdk/client-s3';
import { getSignedUrl } from '@aws-sdk/s3-request-presigner';
import { db } from '../config/db.js';
import { env } from '../config/env.js';
import { s3Client } from '../config/aws.js';
import { requireAdmin, requireAuth } from '../middleware/auth.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOAD_DIR = path.resolve(__dirname, '../../uploads');
if (!fs.existsSync(UPLOAD_DIR)) {
  fs.mkdirSync(UPLOAD_DIR, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOAD_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.jpg';
    cb(null, `${Date.now()}-${uuid().slice(0, 8)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 50 * 1024 * 1024 },
});

function normalizeMediaUrl(req, rawUrl) {
  if (!rawUrl || typeof rawUrl !== 'string') return rawUrl;
  const host = req.get('host');
  if (!host) return rawUrl;
  const proto = String(req.get('x-forwarded-proto') || req.protocol || 'https')
    .split(',')[0]
    .trim();
  if (rawUrl.startsWith('/uploads/')) {
    return `${proto}://${host}${rawUrl}`;
  }
  return rawUrl;
}

const router = express.Router();

router.get('/', async (req, res) => {
  const albums = (await db.list('Albums')).map((a) => ({
    ...a,
    coverImage: normalizeMediaUrl(req, a.coverImage),
  }));
  const photos = (await db.list('Photos'))
    .map((p) => ({ ...p, url: normalizeMediaUrl(req, p.url) }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  const videos = (await db.list('Videos'))
    .map((v) => ({
      ...v,
      url: normalizeMediaUrl(req, v.url),
      thumbnail: normalizeMediaUrl(req, v.thumbnail),
    }))
    .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
  res.json({ albums, photos, videos });
});

// Create album
router.post('/albums', requireAuth, async (req, res) => {
  const album = {
    albumId: `album-${uuid().slice(0, 8)}`,
    title: req.body.title || 'New Trip Album',
    description: req.body.description || '',
    coverImage: req.body.coverImage || '/images/hero-araku.png',
    createdBy: req.user.friendId,
    createdAt: new Date().toISOString(),
  };
  await db.put('Albums', album);
  res.status(201).json({ album });
});

router.delete('/albums/:id', requireAuth, requireAdmin, async (req, res) => {
  await db.delete('Albums', req.params.id);
  res.json({ success: true });
});

// S3 Presigned URL generator (production AWS S3 direct upload)
router.post('/presign', requireAuth, async (req, res, next) => {
  try {
    const { fileName, contentType, mediaType } = req.body;
    const key = `araku-2026/${mediaType || 'photos'}/${Date.now()}-${uuid().slice(0, 8)}-${
      fileName || 'upload.jpg'
    }`;

    if (env.useS3) {
      const command = new PutObjectCommand({
        Bucket: env.s3Bucket,
        Key: key,
        ContentType: contentType || 'image/jpeg',
      });
      const uploadUrl = await getSignedUrl(s3Client, command, { expiresIn: 300 });
      const publicUrl = env.cloudFrontDomain
        ? `https://${env.cloudFrontDomain}/${key}`
        : `https://${env.s3Bucket}.s3.${env.awsRegion}.amazonaws.com/${key}`;
      return res.json({ mode: 's3', uploadUrl, publicUrl, key });
    }

    return res.json({
      mode: 'local',
      uploadUrl: '/api/gallery/upload-local',
      key,
    });
  } catch (err) {
    next(err);
  }
});

// Local disk upload endpoint (used seamlessly when USE_S3=false)
router.post('/upload-local', requireAuth, upload.single('file'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No media file uploaded' });
  }
  const proto = String(req.get('x-forwarded-proto') || req.protocol || 'https')
    .split(',')[0]
    .trim();
  const host = req.get('host');
  const publicUrl = host
    ? `${proto}://${host}/uploads/${req.file.filename}`
    : `/uploads/${req.file.filename}`;
  res.json({ publicUrl, filename: req.file.filename, mimetype: req.file.mimetype });
});

// Save uploaded Photo or Video record
router.post('/media', requireAuth, async (req, res) => {
  const { mediaType, title, caption, url, albumId, location, date } = req.body;
  const now = new Date().toISOString();

  if (mediaType === 'video') {
    const video = {
      videoId: `video-${uuid().slice(0, 8)}`,
      albumId: albumId || 'album-1',
      title: title || 'Araku Trip Clip',
      caption: caption || '',
      url,
      thumbnail: req.body.thumbnail || '/images/hero-araku.png',
      uploadedBy: req.user.friendId,
      uploadedByName: req.user.name,
      date: date || now.slice(0, 10),
      duration: req.body.duration || '0:30',
      likes: [],
      createdAt: now,
    };
    await db.put('Videos', video);
    return res.status(201).json({ video });
  }

  const photo = {
    photoId: `photo-${uuid().slice(0, 8)}`,
    albumId: albumId || 'album-1',
    title: title || 'Araku Memory',
    caption: caption || '',
    url,
    uploadedBy: req.user.friendId,
    uploadedByName: req.user.name,
    date: date || now.slice(0, 10),
    location: location || 'Araku Valley',
    likes: [],
    comments: [],
    createdAt: now,
  };
  await db.put('Photos', photo);

  // Increment friend photo count & points
  const friend = await db.get('Friends', req.user.friendId);
  if (friend) {
    await db.update('Friends', friend.friendId, {
      photosCount: (friend.photosCount || 0) + 1,
      points: (friend.points || 0) + 15,
    });
  }

  const io = req.app.get('io');
  io?.emit('gallery:new', { photo });

  res.status(201).json({ photo });
});

// Like/Unlike photo
router.post('/photos/:id/like', requireAuth, async (req, res) => {
  const photo = await db.get('Photos', req.params.id);
  if (!photo) return res.status(404).json({ error: 'Photo not found' });
  const likes = photo.likes || [];
  const exists = likes.includes(req.user.friendId);
  const nextLikes = exists
    ? likes.filter((id) => id !== req.user.friendId)
    : [...likes, req.user.friendId];
  const updated = await db.update('Photos', req.params.id, { likes: nextLikes });
  res.json({ photo: updated });
});

// Comment on photo
router.post('/photos/:id/comments', requireAuth, async (req, res) => {
  const photo = await db.get('Photos', req.params.id);
  if (!photo) return res.status(404).json({ error: 'Photo not found' });
  const comment = {
    id: `pc-${uuid().slice(0, 8)}`,
    friendId: req.user.friendId,
    name: req.user.name,
    text: req.body.text,
    createdAt: new Date().toISOString(),
  };
  const updated = await db.update('Photos', req.params.id, {
    comments: [...(photo.comments || []), comment],
  });
  res.status(201).json({ photo: updated });
});

// Delete photo (Uploader or Admin)
router.delete('/photos/:id', requireAuth, async (req, res) => {
  const photo = await db.get('Photos', req.params.id);
  if (!photo) return res.status(404).json({ error: 'Photo not found' });
  if (photo.uploadedBy !== req.user.friendId && req.user.role !== 'super_admin') {
    return res.status(403).json({ error: 'Not authorized to delete this photo' });
  }
  await db.delete('Photos', req.params.id);
  res.json({ success: true });
});

export default router;
