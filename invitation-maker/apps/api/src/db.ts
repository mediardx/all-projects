import { MongoClient } from 'mongodb';
import type { ObjectId } from 'mongodb';
import { config } from './config.js';

type User = { _id: ObjectId; name: string; email: string; passwordHash: string };
type Session = { _id: string; userId: ObjectId; expiresAt: Date };

export async function connectDatabase() {
  const client = new MongoClient(config.MONGODB_URI, { serverSelectionTimeoutMS: 5000 });
  try {
    await client.connect();
    const db = client.db();
    const users = db.collection<User>('users');
    const sessions = db.collection<Session>('sessions');
    await Promise.all([
      users.createIndex({ email: 1 }, { unique: true }),
      sessions.createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 }),
    ]);

    return { client, db, users, sessions };
  } catch (error) {
    await client.close();
    throw error;
  }
}

export type Database = Awaited<ReturnType<typeof connectDatabase>>;
