import { NextFunction, Request, Response } from 'express';
import { randomUUID } from 'crypto';
import logger from '../config/logger';
import { runWithSession } from '../config/session';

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

    if (sessionId !== received) {
      res.cookie(SESSION_COOKIE, sessionId, {
        httpOnly: true,
        secure: process.env.NODE_ENV === 'production',
        maxAge: 1000 * 60 * 60 * 24,
        signed: true,
        sameSite: 'strict',
      });
      logger.info('Se ha creado una nueva sesión para el usuario');
    } else {
      logger.info('Se ha detectado una sesión existente para el usuario');
    }

    runWithSession(sessionId, () => next());
  };
