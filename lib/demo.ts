import type { Db } from "mongodb";
import { addDays, todayISO, weekStartMonday } from "@/lib/dates";
import { DEMO_GROUP_ID, DEMO_PEOPLE } from "@/lib/demo-people";
import type { Ingredient, MealDoc } from "@/lib/types";
import { syncMealGroceries } from "@/lib/meals";

type Plan = {
  offset: number;
  title: string;
  notes: string;
  updatedBy: string;
  ingredients: Ingredient[];
};

const WEEK_PLAN: Plan[] = [
  {
    offset: 0,
    title: "Honey garlic salmon",
    notes: "Serve with rice.",
    updatedBy: "user-maya",
    ingredients: [
      { name: "Salmon fillets", quantity: "1", unit: "lb" },
      { name: "Honey", quantity: "2", unit: "tbsp" },
      { name: "Garlic", quantity: "3", unit: "cloves" },
      { name: "Rice", quantity: "2", unit: "cups" },
    ],
  },
  {
    offset: 1,
    title: "Tomato basil pasta",
    notes: "The kids asked for this again.",
    updatedBy: "user-alex",
    ingredients: [
      { name: "Spaghetti", quantity: "1", unit: "lb" },
      { name: "Crushed tomatoes", quantity: "1", unit: "can" },
      { name: "Fresh basil", quantity: "1", unit: "bunch" },
      { name: "Mozzarella", quantity: "8", unit: "oz" },
    ],
  },
  {
    offset: 2,
    title: "Black bean tacos",
    notes: "Extra lime on the side.",
    updatedBy: "user-maya",
    ingredients: [
      { name: "Black beans", quantity: "2", unit: "cans" },
      { name: "Tortillas", quantity: "8", unit: "" },
      { name: "Salsa", quantity: "1", unit: "jar" },
      { name: "Avocados", quantity: "3", unit: "" },
      { name: "Limes", quantity: "2", unit: "" },
    ],
  },
  {
    offset: 4,
    title: "Vegetable fried rice",
    notes: "Use leftover rice if we have it.",
    updatedBy: "user-alex",
    ingredients: [
      { name: "Cooked rice", quantity: "3", unit: "cups" },
      { name: "Eggs", quantity: "4", unit: "" },
      { name: "Frozen peas", quantity: "1", unit: "bag" },
      { name: "Soy sauce", quantity: "1", unit: "bottle" },
      { name: "Carrots", quantity: "4", unit: "" },
    ],
  },
  {
    offset: 5,
    title: "Homemade pizza",
    notes: "Movie night.",
    updatedBy: "user-maya",
    ingredients: [
      { name: "Pizza dough", quantity: "2", unit: "" },
      { name: "Mozzarella", quantity: "16", unit: "oz" },
      { name: "Pepperoni", quantity: "1", unit: "pack" },
      { name: "Tomato sauce", quantity: "1", unit: "jar" },
    ],
  },
  {
    offset: 6,
    title: "Roast chicken",
    notes: "Sunday dinner.",
    updatedBy: "user-alex",
    ingredients: [
      { name: "Whole chicken", quantity: "1", unit: "" },
      { name: "Potatoes", quantity: "2", unit: "lb" },
      { name: "Carrots", quantity: "1", unit: "lb" },
      { name: "Onion", quantity: "2", unit: "" },
    ],
  },
];

export async function ensureDemo(db: Db) {
  await db.collection("groups").updateOne(
    { _id: DEMO_GROUP_ID },
    {
      $setOnInsert: {
        _id: DEMO_GROUP_ID,
        name: "Chen Family",
        inviteCode: "FAMILY7",
        ownerId: "user-maya",
        createdAt: new Date(),
      },
    },
    { upsert: true },
  );

  for (const person of DEMO_PEOPLE) {
    await db.collection("users").updateOne(
      { _id: person.id },
      {
        $setOnInsert: {
          _id: person.id,
          email: person.email,
          name: person.name,
          image: null,
          activeGroupId: DEMO_GROUP_ID,
          createdAt: new Date(),
        },
      },
      { upsert: true },
    );
    await db.collection("memberships").updateOne(
      { groupId: DEMO_GROUP_ID, userId: person.id },
      {
        $setOnInsert: {
          _id: `mem-${person.id}`,
          groupId: DEMO_GROUP_ID,
          userId: person.id,
          role: person.role,
          joinedAt: new Date(),
        },
      },
      { upsert: true },
    );
  }

  const weekStart = weekStartMonday(todayISO());
  const weekKey = `demo-week-${weekStart}`;
  const claimed = await db.collection("meta").findOneAndUpdate(
    { _id: weekKey },
    { $setOnInsert: { _id: weekKey, createdAt: new Date() } },
    { upsert: true, returnDocument: "before" },
  );

  if (!claimed) {
    try {
      await seedWeek(db, weekStart);
    } catch (error) {
      await db.collection("meta").deleteOne({ _id: weekKey });
      throw error;
    }
  }

  await db.collection("messages").updateOne(
    { _id: "msg-demo-1" },
    {
      $setOnInsert: {
        _id: "msg-demo-1",
        groupId: DEMO_GROUP_ID,
        userId: "user-alex",
        userName: "Alex Chen",
        text: "Thursday is still open. Chili, if that works for everyone?",
        createdAt: new Date(Date.now() - 1000 * 60 * 90),
      },
    },
    { upsert: true },
  );
  await db.collection("messages").updateOne(
    { _id: "msg-demo-2" },
    {
      $setOnInsert: {
        _id: "msg-demo-2",
        groupId: DEMO_GROUP_ID,
        userId: "user-maya",
        userName: "Maya Chen",
        text: "Chili sounds good. I'll add it once we agree, and the groceries will follow that date.",
        createdAt: new Date(Date.now() - 1000 * 60 * 40),
      },
    },
    { upsert: true },
  );
  await db.collection("grocery").updateOne(
    { _id: "grocery-demo-towels" },
    {
      $setOnInsert: {
        _id: "grocery-demo-towels",
        groupId: DEMO_GROUP_ID,
        weekStart,
        date: null,
        name: "Paper towels",
        quantity: "1",
        unit: "pack",
        checked: false,
        source: "manual",
        sourceKey: "manual-towels",
        mealTitle: "",
        addedBy: "user-maya",
        createdAt: new Date(),
      },
    },
    { upsert: true },
  );
}

async function seedWeek(db: Db, weekStart: string) {
  for (const plan of WEEK_PLAN) {
    const date = addDays(weekStart, plan.offset);
    const meal: MealDoc = {
      _id: `meal-demo-${date}`,
      groupId: DEMO_GROUP_ID,
      date,
      title: plan.title,
      notes: plan.notes,
      ingredients: plan.ingredients,
      updatedBy: plan.updatedBy,
      updatedAt: new Date(),
    };
    await db.collection<MealDoc>("meals").updateOne({ _id: meal._id }, { $setOnInsert: meal }, { upsert: true });
    await syncMealGroceries(db, meal);
  }
}
