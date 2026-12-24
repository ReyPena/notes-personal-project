// Runs the API with a temporary in-memory database, so nothing has to be
// installed or configured. Everything is lost when it stops.
import { randomBytes } from 'node:crypto';
import { MongoMemoryServer } from 'mongodb-memory-server-core';

console.log('Starting a temporary MongoDB. The first run downloads it, which can take a minute.');
const database = await MongoMemoryServer.create();

process.env.MONGODB_URI = database.getUri('notes');
// PORT belongs to the Angular development server, which reads it too.
process.env.PORT = process.env.API_PORT ?? '8080';
process.env.JWT_SECRET ??= randomBytes(32).toString('hex');
process.env.INSECURE_COOKIES ??= 'true';

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    void database.stop().then(() => process.exit());
  });
}

await import('./index.ts');
