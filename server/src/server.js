import mongoose from 'mongoose';
import { createApp } from './app.js';
import { config } from './config.js';
import { User } from './models/User.js';

await mongoose.connect(config.mongoUrl);
await User.syncIndexes(); // the unique email index must exist before the first sign-up
const server = createApp().listen(config.port, () => {
  console.log(`API listening on :${config.port}`);
});

// docker compose stop sends SIGTERM: finish in-flight requests, then close the DB.
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.on(signal, () => {
    server.close(async () => {
      await mongoose.disconnect();
      process.exit(0);
    });
  });
}
