import { Router, type Response } from 'express';
import { rateLimit } from 'express-rate-limit';
import type { Config } from '../config.ts';
import { HttpError } from '../errors.ts';
import { Book, hashPassword, Note, passwordMatches, User, type UserDoc } from '../models.ts';
import { currentUser, requireUser, type Sessions } from '../session.ts';
import { deleteAccountInput, loginInput, profileInput, registerInput } from '../validation.ts';

const toJson = (user: UserDoc) => ({
  id: user.id as string,
  firstName: user.firstName,
  lastName: user.lastName,
  email: user.email,
  birthDate: user.birthDate,
  gender: user.gender,
  createdAt: user.createdAt,
});

const limiter = (limit: number, minutes: number, skipSuccessfulRequests: boolean) =>
  rateLimit({
    windowMs: minutes * 60 * 1000,
    limit,
    skipSuccessfulRequests,
    standardHeaders: 'draft-8',
    legacyHeaders: false,
    message: { message: 'Too many attempts. Wait a few minutes and try again.' },
  });

export function userRoutes(config: Config, sessions: Sessions) {
  const router = Router();
  const passwordAttempts = limiter(config.loginLimit, 15, true);

  const respondSignedIn = async (res: Response, user: UserDoc, status = 200) => {
    await sessions.start(res, user._id);
    res.status(status).json({ user: toJson(user) });
  };

  router.post('/auth/register', limiter(config.registerLimit, 60, false), async (req, res) => {
    const { password, ...details } = registerInput.parse(req.body);
    const passwordHash = await hashPassword(password);
    const user = await User.create({ ...details, passwordHash }).catch((error) => {
      if (error?.code === 11000) {
        throw new HttpError(409, 'An account with this email already exists. Log in instead.');
      }
      throw error;
    });
    await respondSignedIn(res, user, 201);
  });

  router.post('/auth/login', passwordAttempts, async (req, res) => {
    const { email, password } = loginInput.parse(req.body);
    const user = await User.findOne({ email }).select('+passwordHash');
    if (!(await passwordMatches(password, user?.passwordHash)) || !user) {
      throw new HttpError(401, 'The email or password is not correct.');
    }
    await respondSignedIn(res, user);
  });

  router.post('/auth/logout', (_req, res) => {
    sessions.end(res);
    res.status(204).end();
  });

  // Answers 200 for visitors too: being signed out is not an error.
  router.get('/auth/session', (_req, res) => {
    const user = res.locals.user as UserDoc | undefined;
    res.json({ user: user ? toJson(user) : null });
  });

  router.put('/user', requireUser, async (req, res) => {
    const user = currentUser(res);
    user.set(profileInput.parse(req.body));
    await user.save();
    res.json({ user: toJson(user) });
  });

  router.delete('/user', requireUser, passwordAttempts, async (req, res) => {
    const { password } = deleteAccountInput.parse(req.body);
    const owner = currentUser(res)._id;
    const user = await User.findById(owner).select('+passwordHash');
    if (!(await passwordMatches(password, user?.passwordHash))) {
      throw new HttpError(403, 'The password is not correct.');
    }
    await Note.deleteMany({ owner });
    await Book.deleteMany({ owner });
    await User.deleteOne({ _id: owner });
    sessions.end(res);
    res.status(204).end();
  });

  return router;
}
