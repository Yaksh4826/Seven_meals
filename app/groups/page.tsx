import { AuthGate } from "@/components/auth-gate";
import { GroupsView } from "@/components/groups-view";

export default function GroupsPage() {
  return (
    <AuthGate>
      <GroupsView />
    </AuthGate>
  );
}
