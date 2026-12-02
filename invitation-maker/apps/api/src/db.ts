import { MongoClient } from 'mongodb';
import type { ObjectId } from 'mongodb';
import { config } from './config.js';

type User = { _id: ObjectId; name: string; email: string; passwordHash: string };
type Session = { _id: string; userId: ObjectId; expiresAt: Date };

export async function connectDatabase(uri = config.MONGODB_URI) {
  const client = new MongoClient(uri, { serverSelectionTimeoutMS: 10_000 });
  try {
    await client.connect();
    // Older local configs use a URI without a database name.
    const hasDatabaseInUri = /^mongodb(?:\+srv)?:\/\/[^/?]+\/[^?]+/.test(uri);
    const db = client.db(config.MONGODB_DB ?? (hasDatabaseInUri ? undefined : 'kindred'));
    const users = db.collection<User>('users');
    const sessions = db.collection<Session>('sessions');
    await Promise.all([
      users.createIndex({ email: 1 }, { unique: true }),
      sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]);

    return { db, users, sessions, disconnect: () => client.close() };
  } catch (error) {
    await client.close();
    throw error;
  }
}

export type Database = Awaited<ReturnType<typeof connectDatabase>>;
