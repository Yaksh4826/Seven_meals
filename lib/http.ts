import { NextResponse } from "next/server";

export function fail(error: unknown) {
  console.error(error);
  const message = error instanceof Error ? error.message : "";
  const offline = /MONGODB|ECONNREFUSED|MongoServerSelection|connect/i.test(message);
  return NextResponse.json(
    {
      error: offline
        ? "Can't reach MongoDB. Start the local database, then try again."
        : "Something went wrong. Please try again.",
    },
    { status: 500 },
  );
}
