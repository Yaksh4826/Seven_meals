export const DEMO_GROUP_ID = "group-demo";

export const DEMO_PEOPLE = [
  { id: "user-maya", email: "maya@7meals.app", name: "Maya Chen", role: "owner" as const },
  { id: "user-alex", email: "alex@7meals.app", name: "Alex Chen", role: "member" as const },
];

export function demoPerson(email: string | null | undefined) {
  return DEMO_PEOPLE.find((person) => person.email === email) ?? null;
}
