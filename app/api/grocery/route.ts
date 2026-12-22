import { NextResponse } from "next/server";
import { randomUUID } from "crypto";
import { addDays, isISODate } from "@/lib/dates";
import { fail } from "@/lib/http";
import { clean, isId } from "@/lib/text";
import type { GroceryDoc, MealDoc } from "@/lib/types";
import { requireMembership, requireUser } from "@/lib/users";

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const groupId = searchParams.get("groupId") ?? "";
    const weekStart = searchParams.get("weekStart") ?? "";
    if (!isId(groupId) || !isISODate(weekStart)) {
      return NextResponse.json({ error: "Choose a group and a week." }, { status: 400 });
    }

    const access = await requireMembership(user._id, groupId);
    if (!access) return NextResponse.json({ error: "You are not in that group." }, { status: 403 });

    const weekEnd = addDays(weekStart, 6);
    const [items, meals] = await Promise.all([
      access.db
        .collection<GroceryDoc>("grocery")
        .find({
          groupId,
          $or: [{ weekStart }, { date: { $gte: weekStart, $lte: weekEnd } }],
        })
        .toArray(),
      access.db
        .collection<MealDoc>("meals")
        .find({ groupId, date: { $gte: weekStart, $lte: weekEnd } })
        .toArray(),
    ]);

    return NextResponse.json({
      items: items
        .map((item) => ({
          id: item._id,
          name: item.name,
          quantity: item.quantity,
          unit: item.unit,
          checked: item.checked,
          date: item.date,
          source: item.source,
          mealTitle: item.mealTitle,
        }))
        .sort((a, b) => a.name.localeCompare(b.name)),
      meals: meals.map((meal) => ({ date: meal.date, title: meal.title })),
    });
  } catch (error) {
    return fail(error);
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

    const body = (await request.json()) as {
      groupId?: string;
      weekStart?: string;
      name?: string;
      quantity?: string;
      unit?: string;
      date?: string | null;
    };
    const groupId = body.groupId ?? "";
    const weekStart = body.weekStart ?? "";
    const name = clean(body.name, 60);
    const quantity = clean(body.quantity, 20);
    const unit = clean(body.unit, 20);
    const date = body.date ? clean(body.date, 10) : null;

    if (!isId(groupId) || !isISODate(weekStart) || !name) {
      return NextResponse.json({ error: "Add a name for the grocery item." }, { status: 400 });
    }
    if (date && !isISODate(date)) {
      return NextResponse.json({ error: "That date is not valid." }, { status: 400 });
    }

    const access = await requireMembership(user._id, groupId);
    if (!access) return NextResponse.json({ error: "You are not in that group." }, { status: 403 });

    const item: GroceryDoc = {
      _id: randomUUID(),
      groupId,
      weekStart,
      date,
      name,
      quantity,
      unit,
      checked: false,
      source: "manual",
      sourceKey: `manual-${randomUUID()}`,
      mealTitle: "",
      addedBy: user._id,
      createdAt: new Date(),
    };
    await access.db.collection<GroceryDoc>("grocery").insertOne(item);

    return NextResponse.json({
      item: {
        id: item._id,
        name: item.name,
        quantity: item.quantity,
        unit: item.unit,
        checked: false,
        date: item.date,
        source: item.source,
        mealTitle: "",
      },
    });
  } catch (error) {
    return fail(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

    const body = (await request.json()) as { id?: string; checked?: boolean };
    if (!body.id || typeof body.checked !== "boolean") {
      return NextResponse.json({ error: "Choose an item to update." }, { status: 400 });
    }

    const { getDb } = await import("@/lib/mongodb");
    const db = await getDb();
    const grocery = db.collection<GroceryDoc>("grocery");
    const item = await grocery.findOne({ _id: body.id });
    if (!item) return NextResponse.json({ error: "Item not found." }, { status: 404 });

    const access = await requireMembership(user._id, item.groupId);
    if (!access) return NextResponse.json({ error: "You are not in that group." }, { status: 403 });

    await grocery.updateOne({ _id: item._id }, { $set: { checked: body.checked } });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id") ?? "";
    if (!id) return NextResponse.json({ error: "Choose an item to remove." }, { status: 400 });

    const { getDb } = await import("@/lib/mongodb");
    const db = await getDb();
    const grocery = db.collection<GroceryDoc>("grocery");
    const item = await grocery.findOne({ _id: id });
    if (!item) return NextResponse.json({ error: "Item not found." }, { status: 404 });
    if (item.source !== "manual") {
      return NextResponse.json(
        { error: "This item comes from a dinner. Edit that meal to change it." },
        { status: 400 },
      );
    }

    const access = await requireMembership(user._id, item.groupId);
    if (!access) return NextResponse.json({ error: "You are not in that group." }, { status: 403 });
    await grocery.deleteOne({ _id: id });
    return NextResponse.json({ ok: true });
  } catch (error) {
    return fail(error);
  }
}
