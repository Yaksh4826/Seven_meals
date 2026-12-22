"use client";

import { SessionProvider } from "next-auth/react";
import { GroupProvider } from "@/components/group-context";

export function Providers({ children }: { children: React.ReactNode }) {
  return (
    <SessionProvider>
      <GroupProvider>{children}</GroupProvider>
    </SessionProvider>
  );
}
