import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { fail } from "@/lib/http";
import { clean, isId } from "@/lib/text";
import type { MessageDoc } from "@/lib/types";
import { requireMembership, requireUser } from "@/lib/users";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const groupId = searchParams.get("groupId") ?? "";
    const since = searchParams.get("since");
    if (!isId(groupId)) return NextResponse.json({ error: "Choose a group." }, { status: 400 });

    const access = await requireMembership(user._id, groupId);
    if (!access) return NextResponse.json({ error: "You are not in that group." }, { status: 403 });

    const messages = access.db.collection<MessageDoc>("messages");
    const rows = since
      ? await messages
          .find({ groupId, createdAt: { $gt: new Date(since) } })
          .sort({ createdAt: 1 })
          .limit(100)
          .toArray()
      : (await messages.find({ groupId }).sort({ createdAt: -1 }).limit(80).toArray()).reverse();

    return NextResponse.json({
      messages: rows.map((message) => ({
        id: message._id,
        text: message.text,
        userId: message.userId,
        userName: message.userName,
        createdAt: message.createdAt,
        mine: message.userId === user._id,
      })),
    });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

    const body = (await request.json()) as { groupId?: string; text?: string };
    const groupId = body.groupId ?? "";
    const text = clean(body.text, 1000);
    if (!isId(groupId) || !text) {
      return NextResponse.json({ error: "Write a message first." }, { status: 400 });
    }

    const access = await requireMembership(user._id, groupId);
    if (!access) return NextResponse.json({ error: "You are not in that group." }, { status: 403 });

    const message: MessageDoc = {
      _id: randomUUID(),
      groupId,
      userId: user._id,
      userName: user.name,
      text,
      createdAt: new Date(),
    };
    await access.db.collection<MessageDoc>("messages").insertOne(message);

    return NextResponse.json({
      message: {
        id: message._id,
        text: message.text,
        userId: message.userId,
        userName: message.userName,
        createdAt: message.createdAt,
        mine: true,
      },
    });
  } catch (error) {
    return fail(error);
  }
}
