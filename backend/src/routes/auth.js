import express from 'express';
import bcrypt from 'bcryptjs';
import { v4 as uuid } from 'uuid';
import {
  InitiateAuthCommand,
  SignUpCommand,
} from '@aws-sdk/client-cognito-identity-provider';
import { db } from '../config/db.js';
import { env } from '../config/env.js';
import { cognitoClient } from '../config/aws.js';
import { requireAuth, signAppToken } from '../middleware/auth.js';
import { authLimiter } from '../middleware/rateLimiter.js';
import { requireFields, sanitizeString } from '../middleware/validate.js';
import { makeInitialsAvatar } from '../utils/avatar.js';

const router = express.Router();

// Get auth configuration (no mock/demo accounts)
router.get('/config', async (_req, res) => {
  const users = await db.list('Users');
  res.json({
    useCognito: env.useCognito,
    cognitoDomain: env.cognitoDomain,
    cognitoClientId: env.cognitoClientId,
    privateGroupRequired: true,
    hasUsers: users.length > 0,
  });
});

// Email + Password Login
router.post('/login', authLimiter, requireFields(['email', 'password']), async (req, res, next) => {
  try {
    const email = sanitizeString(req.body.email, 120).toLowerCase();
    const password = String(req.body.password);

    if (env.useCognito && env.cognitoClientId) {
      await cognitoClient.send(
        new InitiateAuthCommand({
          AuthFlow: 'USER_PASSWORD_AUTH',
          ClientId: env.cognitoClientId,
          AuthParameters: { USERNAME: email, PASSWORD: password },
        })
      );
    }

    const user = await db.findOne('Users', (u) => u.email.toLowerCase() === email);
    if (!user) {
      return res.status(401).json({ error: 'Account not found in private group.' });
    }

    if (!env.useCognito) {
      const ok = await bcrypt.compare(password, user.passwordHash || '');
      if (!ok) {
        return res.status(401).json({ error: 'Incorrect password.' });
      }
    }

    const token = signAppToken(user);
    res.json({
      token,
      user: {
        userId: user.userId,
        friendId: user.friendId,
        name: user.name,
        nickname: user.nickname,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Google OAuth / Private Invite Sign-in or Sign-up
router.post('/google', authLimiter, requireFields(['email', 'name']), async (req, res, next) => {
  try {
    const email = sanitizeString(req.body.email, 120).toLowerCase();
    const name = sanitizeString(req.body.name, 80);
    const inviteCode = sanitizeString(req.body.inviteCode || '', 40);
    const avatar = sanitizeString(req.body.avatar || '', 300) || makeInitialsAvatar(name);

    let user = await db.findOne('Users', (u) => u.email.toLowerCase() === email);
    if (!user) {
      const existingUsers = await db.list('Users');
      const isFirstUser = existingUsers.length === 0;

      if (!isFirstUser && inviteCode.toUpperCase() !== env.inviteCode.toUpperCase()) {
        return res.status(403).json({
          error: 'Valid private group invite code required to join.',
        });
      }

      const userId = `user-${uuid().slice(0, 8)}`;
      const friendId = `friend-${uuid().slice(0, 8)}`;
      const role = isFirstUser ? 'super_admin' : 'member';
      const now = new Date().toISOString();

      user = {
        userId,
        friendId,
        name,
        nickname: name.split(' ')[0],
        email,
        role,
        avatar,
        provider: 'google',
        createdAt: now,
      };
      await db.put('Users', user);
      await db.put('Friends', {
        friendId,
        userId,
        name,
        nickname: name.split(' ')[0],
        email,
        role,
        avatar,
        status: 'confirmed',
        tags: [],
        bio: '',
        points: 0,
        photosCount: 0,
        createdAt: now,
      });
    }

    const token = signAppToken(user);
    res.json({
      token,
      user: {
        userId: user.userId,
        friendId: user.friendId,
        name: user.name,
        nickname: user.nickname,
        email: user.email,
        role: user.role,
        avatar: user.avatar,
      },
    });
  } catch (err) {
    next(err);
  }
});

// Email Registration (first user becomes Super Admin; subsequent users require private invite code)
router.post(
  '/register',
  authLimiter,
  requireFields(['name', 'email', 'password']),
  async (req, res, next) => {
    try {
      const name = sanitizeString(req.body.name, 80);
      const nickname = sanitizeString(req.body.nickname || name.split(' ')[0], 40);
      const email = sanitizeString(req.body.email, 120).toLowerCase();
      const password = String(req.body.password);
      const inviteCode = sanitizeString(req.body.inviteCode || '', 40);

      const existingUsers = await db.list('Users');
      const isFirstUser = existingUsers.length === 0;

      if (!isFirstUser && inviteCode.toUpperCase() !== env.inviteCode.toUpperCase()) {
        return res.status(403).json({ error: 'Invalid private group invite code.' });
      }
      if (password.length < 6) {
        return res.status(400).json({ error: 'Password must be at least 6 characters.' });
      }

      const existing = await db.findOne('Users', (u) => u.email.toLowerCase() === email);
      if (existing) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
      }

      if (env.useCognito && env.cognitoClientId) {
        await cognitoClient.send(
          new SignUpCommand({
            ClientId: env.cognitoClientId,
            Username: email,
            Password: password,
            UserAttributes: [{ Name: 'name', Value: name }, { Name: 'email', Value: email }],
          })
        );
      }

      const passwordHash = await bcrypt.hash(password, 10);
      const userId = `user-${uuid().slice(0, 8)}`;
      const friendId = `friend-${uuid().slice(0, 8)}`;
      const role = isFirstUser ? 'super_admin' : 'member';
      const avatar = makeInitialsAvatar(name);
      const now = new Date().toISOString();

      const user = {
        userId,
        friendId,
        name,
        nickname,
        email,
        passwordHash,
        role,
        avatar,
        provider: 'local',
        createdAt: now,
      };
      await db.put('Users', user);
      await db.put('Friends', {
        friendId,
        userId,
        name,
        nickname,
        email,
        role,
        avatar,
        status: 'confirmed',
        tags: [],
        bio: '',
        points: 0,
        photosCount: 0,
        createdAt: now,
      });

      const token = signAppToken(user);
      res.status(201).json({
        token,
        user: {
          userId: user.userId,
          friendId: user.friendId,
          name: user.name,
          nickname: user.nickname,
          email: user.email,
          role: user.role,
          avatar: user.avatar,
        },
      });
    } catch (err) {
      next(err);
    }
  }
);

router.get('/me', requireAuth, async (req, res) => {
  res.json({ user: req.user });
});

export default router;
