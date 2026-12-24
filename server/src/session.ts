import type { CookieOptions, RequestHandler, Response } from 'express';
import { jwtVerify, SignJWT } from 'jose';
import type { Types } from 'mongoose';
import type { Config } from './config.ts';
import { HttpError } from './errors.ts';
import { User, type UserDoc } from './models.ts';

const COOKIE = 'notes_session';
const LIFETIME_SECONDS = 60 * 60 * 12;

/**
 * The session is a signed JWT in a cookie that page scripts cannot read and
 * that browsers do not send with requests from other sites.
 */
export function createSessions(config: Config) {
  const key = new TextEncoder().encode(config.jwtSecret);
  const cookieOptions: CookieOptions = {
    httpOnly: true,
    sameSite: 'strict',
    secure: config.secureCookies,
    path: '/',
  };

  async function start(res: Response, userId: Types.ObjectId) {
    const token = await new SignJWT()
      .setProtectedHeader({ alg: 'HS256' })
      .setSubject(userId.toString())
      .setIssuedAt()
      .setExpirationTime(`${LIFETIME_SECONDS}s`)
      .sign(key);
    res.cookie(COOKIE, token, { ...cookieOptions, maxAge: LIFETIME_SECONDS * 1000 });
  }

  function end(res: Response) {
    res.clearCookie(COOKIE, cookieOptions);
  }

  /** Finds the signed-in user, if any. Accounts that were deleted do not count. */
  const loadUser: RequestHandler = async (req, res, next) => {
    const token: unknown = req.cookies?.[COOKIE];
    if (typeof token === 'string') {
      const userId = await jwtVerify(token, key, { algorithms: ['HS256'] }).then(
        ({ payload }) => payload.sub,
        () => undefined,
      );
      if (userId) res.locals.user = (await User.findById(userId)) ?? undefined;
    }
    next();
  };

  return { start, end, loadUser };
}

export type Sessions = ReturnType<typeof createSessions>;

export const requireUser: RequestHandler = (_req, res, next) => {
  if (!res.locals.user) throw new HttpError(401, 'Log in to continue.');
  next();
};

export const currentUser = (res: Response) => res.locals.user as UserDoc;
