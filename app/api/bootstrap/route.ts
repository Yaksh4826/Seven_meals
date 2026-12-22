import { NextResponse } from "next/server";
import { listGroupsForUser } from "@/lib/groups";
import { fail } from "@/lib/http";
import { getDb } from "@/lib/mongodb";
import { isId } from "@/lib/text";
import type { UserDoc } from "@/lib/types";
import { requireUser } from "@/lib/users";

export async function GET() {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

    const db = await getDb();
    const groups = await listGroupsForUser(db, user._id);
    let activeGroupId = user.activeGroupId;
    if (!groups.some((group) => group.id === activeGroupId)) {
      activeGroupId = groups[0]?.id ?? null;
      if (activeGroupId !== user.activeGroupId) {
        await db.collection<UserDoc>("users").updateOne({ _id: user._id }, { $set: { activeGroupId } });
      }
    }

    return NextResponse.json({
      user: { id: user._id, name: user.name, email: user.email, image: user.image },
      groups,
      activeGroupId,
    });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

    const body = (await request.json()) as { activeGroupId?: string };
    const activeGroupId = body.activeGroupId ?? "";
    if (!isId(activeGroupId)) {
      return NextResponse.json({ error: "Choose a group." }, { status: 400 });
    }

    const db = await getDb();
    const groups = await listGroupsForUser(db, user._id);
    if (!groups.some((group) => group.id === activeGroupId)) {
      return NextResponse.json({ error: "You are not in that group." }, { status: 403 });
    }

    await db.collection<UserDoc>("users").updateOne({ _id: user._id }, { $set: { activeGroupId } });
    return NextResponse.json({ activeGroupId });
  } catch (error) {
    return fail(error);
  }
}
