import { MongoClient, type Db } from "mongodb";

const uri = process.env.MONGODB_URI;

declare global {
  var _mongoClient: MongoClient | undefined;
  var _mongoIndexes: Promise<void> | undefined;
}

export async function getDb(): Promise<Db> {
  if (!uri) {
    throw new Error("MONGODB_URI is not set. Add it to .env.local.");
  }

  if (!global._mongoClient) {
    const client = new MongoClient(uri);
    await client.connect();
    global._mongoClient = client;
  }

  const db = global._mongoClient.db(process.env.MONGODB_DB || "sevenmeals");
  if (!global._mongoIndexes) {
    global._mongoIndexes = ensureIndexes(db).catch((error) => {
      global._mongoIndexes = undefined;
      throw error;
    });
  }
  await global._mongoIndexes;
  return db;
}

async function ensureIndexes(db: Db) {
  await Promise.all([
    db.collection("users").createIndex({ email: 1 }, { unique: true }),
    db.collection("groups").createIndex({ inviteCode: 1 }, { unique: true }),
    db.collection("memberships").createIndex({ groupId: 1, userId: 1 }, { unique: true }),
    db.collection("memberships").createIndex({ userId: 1 }),
    db.collection("meals").createIndex({ groupId: 1, date: 1 }, { unique: true }),
    db.collection("grocery").createIndex({ groupId: 1, weekStart: 1 }),
    db.collection("messages").createIndex({ groupId: 1, createdAt: 1 }),
  ]);
}
