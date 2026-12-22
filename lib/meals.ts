import { randomUUID } from "crypto";
import type { Db } from "mongodb";
import { weekStartMonday } from "@/lib/dates";
import type { GroceryDoc, MealDoc } from "@/lib/types";

export async function syncMealGroceries(db: Db, meal: MealDoc) {
  const grocery = db.collection<GroceryDoc>("grocery");
  const weekStart = weekStartMonday(meal.date);
  const existing = await grocery.find({ groupId: meal.groupId, source: "meal", date: meal.date }).toArray();
  const used = new Set<string>();

  const desired = meal.ingredients
    .map((item) => ({
      name: item.name.trim(),
      quantity: item.quantity.trim(),
      unit: item.unit.trim(),
    }))
    .filter((item) => item.name);

  for (const item of desired) {
    const sourceKey = `${item.name.toLowerCase()}|${item.unit.toLowerCase()}`;
    const match = existing.find((row) => row.sourceKey === sourceKey);
    if (match) {
      used.add(match._id);
      await grocery.updateOne(
        { _id: match._id },
        {
          $set: {
            name: item.name,
            quantity: item.quantity,
            unit: item.unit,
            weekStart,
            mealTitle: meal.title,
            date: meal.date,
          },
        },
      );
      continue;
    }

    await grocery.insertOne({
      _id: randomUUID(),
      groupId: meal.groupId,
      weekStart,
      date: meal.date,
      name: item.name,
      quantity: item.quantity,
      unit: item.unit,
      checked: false,
      source: "meal",
      sourceKey,
      mealTitle: meal.title,
      addedBy: meal.updatedBy,
      createdAt: new Date(),
    });
  }

  const stale = existing.filter((row) => !used.has(row._id)).map((row) => row._id);
  if (stale.length) {
    await grocery.deleteMany({ _id: { $in: stale } });
  }
}

export async function clearMealGroceries(db: Db, groupId: string, date: string) {
  await db.collection<GroceryDoc>("grocery").deleteMany({ groupId, source: "meal", date });
}
