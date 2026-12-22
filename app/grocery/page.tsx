import { AuthGate } from "@/components/auth-gate";
import { GroceryBoard } from "@/components/grocery-board";

export default function GroceryPage() {
  return (
    <AuthGate>
      <GroceryBoard />
    </AuthGate>
  );
}
