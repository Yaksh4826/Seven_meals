"use client";

import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useGroups } from "@/components/group-context";

export function AuthGate({ children }: { children: React.ReactNode }) {
  const { status } = useSession();
  const { error } = useGroups();
  const router = useRouter();

  useEffect(() => {
    if (status === "unauthenticated") router.replace("/");
  }, [status, router]);

  if (status !== "authenticated") {
    return <p className="px-6 py-24 text-center text-sm text-[#6b7280]">Loading your kitchen…</p>;
  }

  return (
    <>
      {error ? (
        <p className="mx-auto mt-6 max-w-6xl rounded-2xl bg-[#fff4f4] px-4 py-3 text-sm text-[#9f1239]">{error}</p>
      ) : null}
      {children}
    </>
  );
}

export function NoGroup() {
  return (
    <div className="mx-auto max-w-lg px-6 py-16 text-center">
      <h1 className="text-3xl font-extrabold tracking-tight">Start with your family</h1>
      <p className="mt-3 text-[#6b7280]">
        Create a group or join one with an invite code. Everyone in the group shares the same dinners, grocery list, and chat.
      </p>
      <a
        href="/groups"
        className="mt-6 inline-flex rounded-full bg-[#e10600] px-5 py-2.5 text-sm font-semibold text-white"
      >
        Go to groups
      </a>
    </div>
  );
}

export function GroupSwitcher() {
  const { groups, activeGroup, setActive } = useGroups();
  if (groups.length < 2 || !activeGroup) return null;
  return (
    <label className="flex items-center gap-2 text-sm text-[#6b7280]">
      Family
      <select
        value={activeGroup.id}
        onChange={(event) => void setActive(event.target.value)}
        className="rounded-full border border-[#ece7e4] bg-white px-3 py-1.5 font-medium text-[#1c1917]"
      >
        {groups.map((group) => (
          <option key={group.id} value={group.id}>
            {group.name}
          </option>
        ))}
      </select>
    </label>
  );
}
