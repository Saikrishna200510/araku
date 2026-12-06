import jwt from 'jsonwebtoken';
import jwksRsa from 'jwks-rsa';
import { env } from '../config/env.js';
import { db } from '../config/db.js';

let jwksClient = null;
if (env.useCognito && env.cognitoPoolId) {
  jwksClient = jwksRsa({
    jwksUri: `https://cognito-idp.${env.awsRegion}.amazonaws.com/${env.cognitoPoolId}/.well-known/jwks.json`,
    cache: true,
    rateLimit: true,
  });
}

function getCognitoKey(header, callback) {
  if (!jwksClient) return callback(new Error('Cognito JWKS not configured'));
  jwksClient.getSigningKey(header.kid, (err, key) => {
    if (err) return callback(err);
    callback(null, key.getPublicKey());
  });
}

export function signAppToken(user) {
  return jwt.sign(
    {
      sub: user.userId,
      email: user.email,
      name: user.name,
      role: user.role,
      friendId: user.friendId,
    },
    env.jwtSecret,
    { expiresIn: '7d' }
  );
}

export async function verifyToken(token) {
  if (env.useCognito && env.cognitoPoolId) {
    try {
      return await new Promise((resolve, reject) => {
        jwt.verify(
          token,
          getCognitoKey,
          {
            issuer: `https://cognito-idp.${env.awsRegion}.amazonaws.com/${env.cognitoPoolId}`,
            algorithms: ['RS256'],
          },
          (err, decoded) => (err ? reject(err) : resolve(decoded))
        );
      });
    } catch {
      // Fallback to local app JWT if issued after Cognito verification
    }
  }
  return jwt.verify(token, env.jwtSecret);
}

export async function requireAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (!token) {
      return res.status(401).json({ error: 'Authentication required' });
    }
    const decoded = await verifyToken(token);
    const user = await db.get('Users', decoded.sub);
    if (!user) {
      return res.status(401).json({ error: 'User account not found in trip members' });
    }
    const friend = user.friendId ? await db.get('Friends', user.friendId) : null;
    if (!friend) {
      return res.status(403).json({ error: 'Access restricted to active trip members only' });
    }
    req.user = {
      userId: user.userId,
      email: user.email,
      name: user.name,
      nickname: user.nickname,
      role: user.role || 'member',
      friendId: user.friendId,
      avatar: user.avatar,
    };
    next();
  } catch (err) {
    return res.status(401).json({ error: 'Invalid or expired session token' });
  }
}

export async function optionalAuth(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7) : null;
    if (token) {
      const decoded = await verifyToken(token);
      const user = await db.get('Users', decoded.sub);
      if (user) {
        req.user = {
          userId: user.userId,
          email: user.email,
          name: user.name,
          nickname: user.nickname,
          role: user.role || 'member',
          friendId: user.friendId,
          avatar: user.avatar,
        };
      }
    }
  } catch {
    // Ignore optional auth failures
  }
  next();
}

export function requireAdmin(req, res, next) {
  if (!req.user || req.user.role !== 'super_admin') {
    return res.status(403).json({ error: 'Super Admin access required' });
  }
  next();
}
