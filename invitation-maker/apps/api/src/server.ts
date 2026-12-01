import { createApp } from './app.js';
import { config } from './config.js';
import { connectDatabase } from './db.js';

const database = await connectDatabase();
const server = createApp(database).listen(config.PORT, '0.0.0.0', () => {
  console.log(`Kindred API listening on port ${config.PORT}`);
});

function shutdown() {
  server.close(() => {
    void database.client.close().catch(() => { process.exitCode = 1; });
  });
}

process.once('SIGTERM', shutdown);
process.once('SIGINT', shutdown);
