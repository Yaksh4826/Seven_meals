"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ChatPanel } from "@/components/chat-panel";
import { useGroups } from "@/components/group-context";
import { api } from "@/lib/api-client";

type Member = {
  id: string;
  name: string;
  email: string;
  role: "owner" | "member";
};

type GroupInfo = {
  id: string;
  name: string;
  inviteCode: string;
  role: "owner" | "member";
  memberCount: number;
};

export function GroupDetail({ id }: { id: string }) {
  const { setActive, refresh } = useGroups();
  const router = useRouter();
  const [group, setGroup] = useState<GroupInfo | null>(null);
  const [members, setMembers] = useState<Member[]>([]);
  const [error, setError] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    let stopped = false;
    async function load() {
      try {
        const data = await api<{ group: GroupInfo; members: Member[] }>(`/api/groups/${id}`);
        if (stopped) return;
        setGroup(data.group);
        setMembers(data.members);
        await setActive(data.group.id);
      } catch (err) {
        if (!stopped) setError(err instanceof Error ? err.message : "Couldn't open this group.");
      }
    }
    void load();
    return () => {
      stopped = true;
    };
  }, [id, setActive]);

  async function leave() {
    if (!group) return;
    const message = group.role === "owner" ? "Leave and pass ownership to someone else?" : "Leave this group?";
    if (!window.confirm(message)) return;
    await api(`/api/groups/${group.id}`, { method: "POST", body: JSON.stringify({ action: "leave" }) });
    await refresh();
    router.push("/groups");
  }

  async function remove() {
    if (!group || !window.confirm("Delete this group, its dinners, grocery list, and chat?")) return;
    await api(`/api/groups/${group.id}`, { method: "DELETE" });
    await refresh();
    router.push("/groups");
  }

  if (error) return <p className="px-6 py-16 text-center text-sm text-[#9f1239]">{error}</p>;
  if (!group) return <p className="px-6 py-16 text-center text-sm text-[#6b7280]">Opening the group…</p>;

  return (
    <main className="mx-auto grid w-full max-w-6xl items-start gap-6 px-4 pb-16 pt-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section>
        <Link href="/groups" className="text-sm font-medium text-[#6b7280]">
          ← All groups
        </Link>
        <h1 className="mt-3 text-3xl font-extrabold tracking-tight">{group.name}</h1>
        <p className="mt-2 text-sm text-[#6b7280]">Share this code so family can join and see the same dinners.</p>
        <button
          type="button"
          onClick={() => {
            void navigator.clipboard.writeText(group.inviteCode);
            setCopied(true);
          }}
          className="mt-4 rounded-full bg-[#fdecee] px-4 py-2 text-sm font-semibold text-[#e10600]"
        >
          {copied ? "Copied" : `Invite code ${group.inviteCode}`}
        </button>
        <div className="mt-6 flex flex-wrap gap-3">
          <Link href="/meals" className="rounded-full bg-[#e10600] px-4 py-2 text-sm font-semibold text-white">
            Plan dinners
          </Link>
          <Link href="/grocery" className="rounded-full bg-[#1c1917] px-4 py-2 text-sm font-semibold text-white">
            Grocery list
          </Link>
        </div>
        <h2 className="mt-8 font-semibold">People</h2>
        <ul className="mt-3 flex flex-col gap-2">
          {members.map((member) => (
            <li key={member.id} className="flex items-center justify-between rounded-2xl border border-[#ece7e4] px-4 py-3">
              <div>
                <p className="font-medium">{member.name}</p>
                <p className="text-xs text-[#9aa1ab]">{member.email}</p>
              </div>
              <span className="text-xs font-semibold uppercase tracking-wide text-[#6b7280]">{member.role}</span>
            </li>
          ))}
        </ul>
        <div className="mt-6 flex gap-4">
          <button type="button" onClick={() => void leave()} className="text-sm font-medium text-[#6b7280]">
            Leave group
          </button>
          {group.role === "owner" ? (
            <button type="button" onClick={() => void remove()} className="text-sm font-medium text-[#9f1239]">
              Delete group
            </button>
          ) : null}
        </div>
      </section>
      <ChatPanel groupId={group.id} title={`${group.name} chat`} />
    </main>
  );
}
