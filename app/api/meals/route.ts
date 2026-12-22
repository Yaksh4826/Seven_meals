import { randomUUID } from "crypto";
import { NextResponse } from "next/server";
import { isISODate, weekStartMonday } from "@/lib/dates";
import { fail } from "@/lib/http";
import { clearMealGroceries, syncMealGroceries } from "@/lib/meals";
import { clean, isId } from "@/lib/text";
import type { Ingredient, MealDoc, UserDoc } from "@/lib/types";
import { requireMembership, requireUser } from "@/lib/users";

function parseIngredients(value: unknown): Ingredient[] | null {
  if (!Array.isArray(value)) return null;
  if (value.length > 30) return null;
  const ingredients: Ingredient[] = [];
  for (const item of value) {
    if (!item || typeof item !== "object") return null;
    const record = item as Record<string, unknown>;
    const name = clean(record.name, 60);
    if (!name) continue;
    ingredients.push({
      name,
      quantity: clean(record.quantity, 20),
      unit: clean(record.unit, 20),
    });
  }
  return ingredients;
}

export async function GET(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const groupId = searchParams.get("groupId") ?? "";
    const from = searchParams.get("from") ?? "";
    const to = searchParams.get("to") ?? "";
    if (!isId(groupId) || !isISODate(from) || !isISODate(to)) {
      return NextResponse.json({ error: "Choose a group and a week." }, { status: 400 });
    }

    const access = await requireMembership(user._id, groupId);
    if (!access) return NextResponse.json({ error: "You are not in that group." }, { status: 403 });

    const meals = await access.db
      .collection<MealDoc>("meals")
      .find({ groupId, date: { $gte: from, $lte: to } })
      .sort({ date: 1 })
      .toArray();
    const userIds = [...new Set(meals.map((meal) => meal.updatedBy))];
    const people = await access.db
      .collection<UserDoc>("users")
      .find({ _id: { $in: userIds } })
      .toArray();

    return NextResponse.json({
      meals: meals.map((meal) => ({
        id: meal._id,
        date: meal.date,
        title: meal.title,
        notes: meal.notes,
        ingredients: meal.ingredients,
        updatedByName: people.find((person) => person._id === meal.updatedBy)?.name ?? "Someone",
        updatedAt: meal.updatedAt,
      })),
    });
  } catch (error) {
    return fail(error);
  }
}

export async function PUT(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

    const body = (await request.json()) as {
      groupId?: string;
      date?: string;
      title?: string;
      notes?: string;
      ingredients?: unknown;
    };
    const groupId = body.groupId ?? "";
    const date = body.date ?? "";
    const title = clean(body.title, 80);
    const notes = clean(body.notes, 400);
    const ingredients = parseIngredients(body.ingredients);

    if (!isId(groupId) || !isISODate(date) || !ingredients) {
      return NextResponse.json({ error: "Dinner details are incomplete." }, { status: 400 });
    }
    if (!title) return NextResponse.json({ error: "Name the dinner." }, { status: 400 });

    const access = await requireMembership(user._id, groupId);
    if (!access) return NextResponse.json({ error: "You are not in that group." }, { status: 403 });

    const existing = await access.db.collection<MealDoc>("meals").findOne({ groupId, date });
    const meal: MealDoc = {
      _id: existing?._id ?? randomUUID(),
      groupId,
      date,
      title,
      notes,
      ingredients,
      updatedBy: user._id,
      updatedAt: new Date(),
    };

    await access.db.collection<MealDoc>("meals").replaceOne({ groupId, date }, meal, { upsert: true });
    await syncMealGroceries(access.db, meal);

    return NextResponse.json({
      meal: {
        id: meal._id,
        date: meal.date,
        title: meal.title,
        notes: meal.notes,
        ingredients: meal.ingredients,
        updatedByName: user.name,
        updatedAt: meal.updatedAt,
      },
      weekStart: weekStartMonday(date),
    });
  } catch (error) {
    return fail(error);
  }
}

export async function DELETE(request: Request) {
  try {
    const user = await requireUser();
    if (!user) return NextResponse.json({ error: "Sign in required." }, { status: 401 });

    const { searchParams } = new URL(request.url);
    const groupId = searchParams.get("groupId") ?? "";
    const date = searchParams.get("date") ?? "";
    if (!isId(groupId) || !isISODate(date)) {
      return NextResponse.json({ error: "Choose the dinner to clear." }, { status: 400 });
    }

    const access = await requireMembership(user._id, groupId);
    if (!access) return NextResponse.json({ error: "You are not in that group." }, { status: 403 });

    await access.db.collection<MealDoc>("meals").deleteOne({ groupId, date });
    await clearMealGroceries(access.db, groupId, date);
    return NextResponse.json({ ok: true, weekStart: weekStartMonday(date) });
  } catch (error) {
    return fail(error);
  }
}
