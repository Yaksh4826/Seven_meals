"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useGroups } from "@/components/group-context";
import { api } from "@/lib/api-client";

export function GroupsView() {
  const { groups, refresh, setActive } = useGroups();
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function createGroup(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await api<{ group: { id: string } }>("/api/groups", {
        method: "POST",
        body: JSON.stringify({ name }),
      });
      await refresh();
      router.push(`/groups/${data.group.id}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't create the group.");
      setBusy(false);
    }
  }

  async function joinGroup(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await api<{ groupId: string }>("/api/groups/join", {
        method: "POST",
        body: JSON.stringify({ code }),
      });
      await refresh();
      await setActive(data.groupId);
      router.push(`/groups/${data.groupId}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't join that group.");
      setBusy(false);
    }
  }

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8">
      <h1 className="text-3xl font-extrabold tracking-tight">Family groups</h1>
      <p className="mt-2 max-w-xl text-sm text-[#6b7280]">
        A group shares one dinner calendar, one grocery list, and one chat. Invite the people who eat together.
      </p>
      {error ? <p className="mt-4 text-sm text-[#9f1239]">{error}</p> : null}
      <div className="mt-6 grid gap-4 lg:grid-cols-2">
        <form onSubmit={createGroup} className="rounded-3xl border border-[#ece7e4] p-5">
          <h2 className="font-semibold">Create a group</h2>
          <input
            value={name}
            onChange={(event) => setName(event.target.value)}
            placeholder="Chen Family"
            className="mt-4 w-full rounded-2xl border border-[#ece7e4] px-3 py-2 text-sm outline-none focus:border-[#e10600]"
          />
          <button
            type="submit"
            disabled={busy || name.trim().length < 2}
            className="mt-4 rounded-full bg-[#e10600] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            Create group
          </button>
        </form>
        <form onSubmit={joinGroup} className="rounded-3xl border border-[#ece7e4] p-5">
          <h2 className="font-semibold">Join with a code</h2>
          <input
            value={code}
            onChange={(event) => setCode(event.target.value.toUpperCase())}
            placeholder="FAMILY7"
            className="mt-4 w-full rounded-2xl border border-[#ece7e4] px-3 py-2 text-sm uppercase outline-none focus:border-[#e10600]"
          />
          <button
            type="submit"
            disabled={busy || code.trim().length < 4}
            className="mt-4 rounded-full bg-[#1c1917] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
          >
            Join group
          </button>
        </form>
      </div>
      <div className="mt-8 grid gap-3 sm:grid-cols-2">
        {groups.map((group) => (
          <Link key={group.id} href={`/groups/${group.id}`} className="rounded-3xl border border-[#ece7e4] p-5 hover:border-[#e10600]">
            <p className="text-lg font-semibold">{group.name}</p>
            <p className="mt-1 text-sm text-[#6b7280]">
              {group.memberCount} {group.memberCount === 1 ? "person" : "people"} · {group.role}
            </p>
            <p className="mt-3 text-sm font-medium text-[#e10600]">Code {group.inviteCode}</p>
          </Link>
        ))}
      </div>
    </main>
  );
}
