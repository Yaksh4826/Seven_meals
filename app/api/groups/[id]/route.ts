import { NextResponse } from "next/server";
import { deleteGroup, membersForGroup } from "@/lib/groups";
import { fail } from "@/lib/http";
import { isId } from "@/lib/text";
import type { GroupDoc, MembershipDoc, UserDoc } from "@/lib/types";
import { requireMembership, requireUser } from "@/lib/users";

type Context = { params: Promise<{ id: string }> };

export async function GET(_request: Request, context: Context) {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    const { id } = await context.params;
    if (!isId(id)) return NextResponse.json({ error: "Group not found." }, { status: 404 });

    const access = await requireMembership(user._id, id);
    if (!access) return NextResponse.json({ error: "You are not in that group." }, { status: 403 });

    const group = await access.db.collection<GroupDoc>("groups").findOne({ _id: id });
    if (!group) return NextResponse.json({ error: "Group not found." }, { status: 404 });
    const members = await membersForGroup(access.db, id);

    return NextResponse.json({
      group: {
        id: group._id,
        name: group.name,
        inviteCode: group.inviteCode,
        role: access.membership.role,
        memberCount: members.length,
      },
      members,
    });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request, context: Context) {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    const { id } = await context.params;
    if (!isId(id)) return NextResponse.json({ error: "Group not found." }, { status: 404 });

    const body = (await request.json()) as { action?: string };
    if (body.action !== "leave") {
      return NextResponse.json({ error: "Unsupported action." }, { status: 400 });
    }

    const access = await requireMembership(user._id, id);
    if (!access) return NextResponse.json({ error: "You are not in that group." }, { status: 403 });

    const others = await access.db
      .collection<MembershipDoc>("memberships")
      .find({ groupId: id, userId: { $ne: user._id } })
      .sort({ joinedAt: 1 })
      .toArray();

    if (!others.length) {
      await deleteGroup(access.db, id);
    } else {
      if (access.membership.role === "owner") {
        await access.db.collection<MembershipDoc>("memberships").updateOne(
          { _id: others[0]._id },
          { $set: { role: "owner" } },
        );
        await access.db.collection<GroupDoc>("groups").updateOne(
          { _id: id },
          { $set: { ownerId: others[0].userId } },
        );
      }
      await access.db.collection<MembershipDoc>("memberships").deleteOne({ groupId: id, userId: user._id });
      await access.db.collection<UserDoc>("users").updateOne(
        { _id: user._id, activeGroupId: id },
        { $set: { activeGroupId: null } },
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(_request: Request, context: Context) {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });
    const { id } = await context.params;
    if (!isId(id)) return NextResponse.json({ error: "Group not found." }, { status: 404 });

    const access = await requireMembership(user._id, id);
    if (!access) return NextResponse.json({ error: "You are not in that group." }, { status: 403 });
    if (access.membership.role !== "owner") {
      return NextResponse.json({ error: "Only the group owner can delete it." }, { status: 403 });
    }

    await deleteGroup(access.db, id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
