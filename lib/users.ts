import { randomUUID } from "crypto";
import { auth } from "@/auth";
import { demoPerson } from "@/lib/demo-people";
import { ensureDemo } from "@/lib/demo";
import { getDb } from "@/lib/mongodb";
import type { MembershipDoc, UserDoc } from "@/lib/types";

export async function upsertUser(input: { email: string; name: string; image: string | null }) {
  const db = await getDb();
  const email = input.email.toLowerCase();
  const person = demoPerson(email);
  const users = db.collection<UserDoc>("users");
  const existing = await users.findOne({ email });

  if (existing) {
    const name = input.name || existing.name;
    const image = input.image ?? existing.image;
    if (name !== existing.name || image !== existing.image) {
      await users.updateOne({ _id: existing._id }, { $set: { name, image } });
    }
    if (person) await ensureDemo(db);
    return { ...existing, name, image };
  }

  const user: UserDoc = {
    _id: person?.id ?? randomUUID(),
    email,
    name: input.name || "Family member",
    image: input.image,
    activeGroupId: person ? "group-demo" : null,
    createdAt: new Date(),
  };
  await users.insertOne(user);
  if (person) await ensureDemo(db);
  return user;
}

export async function requireUser() {
  const session = await auth();
  const email = session?.user?.email;
  if (!email) return null;
  return upsertUser({
    email,
    name: session.user.name || "Family member",
    image: session.user.image ?? null,
  });
}

export async function requireMembership(userId: string, groupId: string) {
  const db = await getDb();
  const membership = await db.collection<MembershipDoc>("memberships").findOne({ userId, groupId });
  if (!membership) return null;
  return { db, membership };
}
