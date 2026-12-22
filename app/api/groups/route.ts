import { NextResponse } from "next/server";
import { listGroupsForUser, newId, newInviteCode } from "@/lib/groups";
import { fail } from "@/lib/http";
import { getDb } from "@/lib/mongodb";
import { clean } from "@/lib/text";
import type { GroupDoc, MembershipDoc, UserDoc } from "@/lib/types";
import { requireUser } from "@/lib/users";

export async function GET() {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    const db = await getDb();
    const groups = await listGroupsForUser(db, user._id);
    return NextResponse.json({ groups });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

    const body = (await request.json()) as { name?: string };
    const name = clean(body.name, 40);
    if (name.length < 2) {
      return NextResponse.json({ error: "Give the family group a name." }, { status: 400 });
    }

    const db = await getDb();
    const group: GroupDoc = {
      _id: newId(),
      name,
      inviteCode: newInviteCode(),
      ownerId: user._id,
      createdAt: new Date(),
    };
    const membership: MembershipDoc = {
      _id: newId(),
      groupId: group._id,
      userId: user._id,
      role: "owner",
      joinedAt: new Date(),
    };

    await db.collection<GroupDoc>("groups").insertOne(group);
    await db.collection<MembershipDoc>("memberships").insertOne(membership);
    await db.collection<UserDoc>("users").updateOne({ _id: user._id }, { $set: { activeGroupId: group._id } });

    return NextResponse.json({
      group: { id: group._id, name: group.name, inviteCode: group.inviteCode, role: "owner", memberCount: 1 },
    });
  } catch (error) {
    return fail(error);
  }
}
