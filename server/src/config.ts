export interface Config {
  jwtSecret: string;
  /** Origins besides the app's own that may call the API with cookies. */
  corsOrigins: string[];
  /** Send the session cookie over HTTPS only. */
  secureCookies: boolean;
  /** Number of reverse proxies in front of the server. */
  trustProxy: number;
  /** Failed sign-ins allowed per address in 15 minutes. */
  loginLimit: number;
  /** Accounts one address may create in an hour. */
  registerLimit: number;
}

const MIN_SECRET_LENGTH = 32;

export function loadConfig(env: NodeJS.ProcessEnv = process.env): Config {
  const jwtSecret = env.JWT_SECRET ?? '';
  if (jwtSecret.length < MIN_SECRET_LENGTH) {
    throw new Error(
      `JWT_SECRET must be set to at least ${MIN_SECRET_LENGTH} random characters. See .env.example.`,
    );
  }

  const trustProxy = Number(env.TRUST_PROXY ?? 0);
  if (!Number.isInteger(trustProxy) || trustProxy < 0) {
    throw new Error('TRUST_PROXY must be a whole number of proxies, such as 0 or 1.');
  }

  return {
    jwtSecret,
    corsOrigins: (env.CORS_ORIGINS ?? '')
      .split(',')
      .map((origin) => origin.trim())
      .filter(Boolean),
    secureCookies: env.INSECURE_COOKIES !== 'true',
    trustProxy,
    loginLimit: 10,
    registerLimit: 20,
  };
}

export function requireMongoUri(env: NodeJS.ProcessEnv = process.env): string {
  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI must be set. See .env.example, or use "npm run dev".');
  }
  return env.MONGODB_URI;
}
