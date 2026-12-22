import { AuthGate } from "@/components/auth-gate";
import { MealBoard } from "@/components/meal-board";

export default function MealsPage() {
  return (
    <AuthGate>
      <MealBoard />
    </AuthGate>
  );
}
