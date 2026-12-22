"use client";

import { useParams } from "next/navigation";
import { AuthGate } from "@/components/auth-gate";
import { GroupDetail } from "@/components/group-detail";

export default function GroupPage() {
  const params = useParams<{ id: string }>();
  return (
    <AuthGate>
      <GroupDetail id={params.id} />
    </AuthGate>
  );
}
