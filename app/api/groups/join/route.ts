import { NextResponse } from "next/server";
import { newId } from "@/lib/groups";
import { fail } from "@/lib/http";
import { getDb } from "@/lib/mongodb";
import { clean } from "@/lib/text";
import type { GroupDoc, MembershipDoc, UserDoc } from "@/lib/types";
import { requireUser } from "@/lib/users";

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

    const body = (await request.json()) as { code?: string };
    const code = clean(body.code, 12).toUpperCase();
    if (code.length < 4) {
      return NextResponse.json({ error: "Enter the invite code." }, { status: 400 });
    }

    const db = await getDb();
    const group = await db.collection<GroupDoc>("groups").findOne({ inviteCode: code });
    if (!group) return NextResponse.json({ error: "That invite code doesn't match a group." }, { status: 404 });

    const memberships = db.collection<MembershipDoc>("memberships");
    const existing = await memberships.findOne({ groupId: group._id, userId: user._id });
    if (!existing) {
      await memberships.insertOne({
        _id: newId(),
        groupId: group._id,
        userId: user._id,
        role: "member",
        joinedAt: new Date(),
      });
    }

    await db.collection<UserDoc>("users").updateOne({ _id: user._id }, { $set: { activeGroupId: group._id } });
    return NextResponse.json({ groupId: group._id, name: group.name });
  } catch (error) {
    return fail(error);
  }
}
