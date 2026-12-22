export function clean(value: unknown, max: number) {
  if (typeof value !== "string") return "";
  return value.replace(/\s+/g, " ").trim().slice(0, max);
}

export function isId(value: string) {
  return /^[a-zA-Z0-9-]{6,80}$/.test(value);
}
