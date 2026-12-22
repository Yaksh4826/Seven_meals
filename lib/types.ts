export type Ingredient = {
  name: string;
  quantity: string;
  unit: string;
};

export type UserDoc = {
  _id: string;
  email: string;
  name: string;
  image: string | null;
  activeGroupId: string | null;
  createdAt: Date;
};

export type GroupDoc = {
  _id: string;
  name: string;
  inviteCode: string;
  ownerId: string;
  createdAt: Date;
};

export type MembershipDoc = {
  _id: string;
  groupId: string;
  userId: string;
  role: "owner" | "member";
  joinedAt: Date;
};

export type MealDoc = {
  _id: string;
  groupId: string;
  date: string;
  title: string;
  notes: string;
  ingredients: Ingredient[];
  updatedBy: string;
  updatedAt: Date;
};

export type GroceryDoc = {
  _id: string;
  groupId: string;
  weekStart: string;
  date: string | null;
  name: string;
  quantity: string;
  unit: string;
  checked: boolean;
  source: "meal" | "manual";
  sourceKey: string;
  mealTitle: string;
  addedBy: string;
  createdAt: Date;
};

export type MessageDoc = {
  _id: string;
  groupId: string;
  userId: string;
  userName: string;
  text: string;
  createdAt: Date;
};
