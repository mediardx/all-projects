import {
  getFieldErrors, loginSchema, signupSchema,
} from '@kindred/contracts';
import { createHash, randomBytes } from 'node:crypto';
import { Router } from 'express';
import type { CookieOptions, Request, Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import { MongoServerError, ObjectId } from 'mongodb';
import { config } from '../../config.js';
import type { Database } from '../../db.js';
import { hashPassword, verifyPassword } from './passwords.js';

const cookieName = 'kindred_session';
const duration = 7 * 24 * 60 * 60 * 1000;
const cookieOptions: CookieOptions = {
  httpOnly: true,
  sameSite: 'lax',
  secure: config.COOKIE_SECURE,
  path: '/api/v1/auth',
};

function tokenHash(token: string) {
  return createHash('sha256').update(token).digest('hex');
}

function readSessionId(req: Request) {
  const token: unknown = req.cookies[cookieName];
  return typeof token === 'string' && /^[A-Za-z0-9_-]{43}$/.test(token) ? tokenHash(token) : null;
}

export function authRouter({ users, sessions }: Database) {
  const router = Router();
  const credentialLimit = rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 15,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Please try again in 15 minutes.' },
  });

  router.use((req, res, next) => {
    res.set('Cache-Control', 'no-store');
    if (req.method === 'POST' && req.get('Sec-Fetch-Site') === 'cross-site') {
      res.status(403).json({ message: 'Please submit this form from Kindred.' });
      return;
    }

    if (req.method === 'POST' && !req.is('application/json')) {
      res.status(415).json({ message: 'Send this request as JSON.' });
      return;
    }

    next();
  });

  async function establishSession(req: Request, res: Response, userId: ObjectId) {
    const oldSession = readSessionId(req);
    if (oldSession) await sessions.deleteOne({ _id: oldSession });

    const token = randomBytes(32).toString('base64url');
    await sessions.insertOne({ _id: tokenHash(token), userId, expiresAt: new Date(Date.now() + duration) });
    res.cookie(cookieName, token, { ...cookieOptions, maxAge: duration });
  }

  router.post('/signup', credentialLimit, async (req, res) => {
    const parsed = signupSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: 'Check your details and try again.', fields: getFieldErrors(parsed.error) });
      return;
    }

    const { name, email, password } = parsed.data;
    const _id = new ObjectId();
    try {
      await users.insertOne({ _id, name, email, passwordHash: await hashPassword(password) });
    } catch (error) {
      if (error instanceof MongoServerError && error.code === 11000) {
        res.status(409).json({
          message: 'An account already uses this email address.',
          fields: { email: 'An account already uses this email. You can log in instead.' },
        });
        return;
      }
      throw error;
    }

    await establishSession(req, res, _id);
    res.status(201).json({ account: { name, email } });
  });

  router.post('/login', credentialLimit, async (req, res) => {
    const parsed = loginSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ message: 'Check your details and try again.', fields: getFieldErrors(parsed.error) });
      return;
    }

    const { email, password } = parsed.data;
    const user = await users.findOne({ email });
    const verified = await verifyPassword(password, user?.passwordHash);
    if (!user || !verified) {
      res.status(401).json({ message: 'The email or password is incorrect. Please try again.' });
      return;
    }

    await establishSession(req, res, user._id);
    res.json({ account: { name: user.name, email: user.email } });
  });

  router.get('/session', async (req, res) => {
    const sessionId = readSessionId(req);
    const session = sessionId
      ? await sessions.findOne({ _id: sessionId, expiresAt: { $gt: new Date() } })
      : null;
    const user = session
      ? await users.findOne({ _id: session.userId }, { projection: { name: 1, email: 1 } })
      : null;
    res.json({ account: user ? { name: user.name, email: user.email } : null });
  });

  router.post('/logout', async (req, res) => {
    const sessionId = readSessionId(req);
    if (sessionId) await sessions.deleteOne({ _id: sessionId });
    res.clearCookie(cookieName, cookieOptions).status(204).end();
  });

  return router;
}
