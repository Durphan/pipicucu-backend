import { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'crypto';
import { runWithSession } from '../config/session';
import logger from '../config/logger';

export const SESSION_COOKIE = 'demo-session';

const UUID_RE: RegExp =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
export const sessionMiddleware =
  () => (req: Request, res: Response, next: NextFunction) => {
    const received = req.signedCookies?.[SESSION_COOKIE];
    const sessionId =
      typeof received === 'string' && UUID_RE.test(received)
        ? received
        : randomUUID();
        logger.info(`Session ID: ${sessionId}`);
    if (sessionId !== received) {
      res.cookie(SESSION_COOKIE, sessionId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 1000 * 60 * 60 * 24,
        signed: true,
        path: '/',
        sameSite: 'none',
      });
    }

    runWithSession(sessionId, () => next());
  };
