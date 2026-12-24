import mongoose from 'mongoose';
import { createApp } from './app.ts';
import { loadConfig, requireMongoUri } from './config.ts';

const config = loadConfig();
await mongoose.connect(requireMongoUri());

const port = Number(process.env.PORT ?? 8080);
const server = createApp(config).listen(port, (error) => {
  if (error) throw error;
  console.log(`Notes is running on http://localhost:${port}`);
});

for (const signal of ['SIGINT', 'SIGTERM'] as const) {
  process.once(signal, () => {
    server.close(() => void mongoose.disconnect());
  });
}
