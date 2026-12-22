"use client";

import { useSession } from "next-auth/react";
import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { api } from "@/lib/api-client";

export type GroupSummary = {
  id: string;
  name: string;
  inviteCode: string;
  role: "owner" | "member";
  memberCount: number;
};

type AppUser = {
  id: string;
  name: string;
  email: string;
  image: string | null;
};

type Bootstrap = {
  user: AppUser;
  groups: GroupSummary[];
  activeGroupId: string | null;
};

type GroupContextValue = {
  user: AppUser | null;
  groups: GroupSummary[];
  activeGroup: GroupSummary | null;
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  setActive: (id: string) => Promise<void>;
};

const GroupContext = createContext<GroupContextValue | null>(null);

export function GroupProvider({ children }: { children: React.ReactNode }) {
  const { status, data } = useSession();
  const [user, setUser] = useState<AppUser | null>(null);
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [activeGroupId, setActiveGroupId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const payload = await api<Bootstrap>("/api/bootstrap");
      setUser(payload.user);
      setGroups(payload.groups);
      setActiveGroupId(payload.activeGroupId);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't load your family.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (status === "authenticated") {
      void refresh();
      return;
    }
    if (status === "unauthenticated") {
      setUser(null);
      setGroups([]);
      setActiveGroupId(null);
      setLoading(false);
    }
  }, [status, data?.user?.email, refresh]);

  const setActive = useCallback(async (id: string) => {
    setActiveGroupId(id);
    await api("/api/bootstrap", { method: "PATCH", body: JSON.stringify({ activeGroupId: id }) });
  }, []);

  const value = useMemo<GroupContextValue>(() => {
    return {
      user,
      groups,
      activeGroup: groups.find((group) => group.id === activeGroupId) ?? null,
      loading: status === "loading" || loading,
      error,
      refresh,
      setActive,
    };
  }, [user, groups, activeGroupId, status, loading, error, refresh, setActive]);

  return <GroupContext.Provider value={value}>{children}</GroupContext.Provider>;
}

export function useGroups() {
  const value = useContext(GroupContext);
  if (!value) throw new Error("useGroups must be used inside GroupProvider");
  return value;
}
