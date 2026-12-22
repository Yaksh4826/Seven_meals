"use client";

import { useEffect, useState } from "react";
import { GroupSwitcher, NoGroup } from "@/components/auth-gate";
import { ChatPanel } from "@/components/chat-panel";
import { useGroups } from "@/components/group-context";
import { WeekSwitcher } from "@/components/week-switcher";
import { api } from "@/lib/api-client";
import { addDays, formatLong, formatWeekday, todayISO, weekDates, weekStartMonday } from "@/lib/dates";
import type { Ingredient } from "@/lib/types";

type Meal = {
  id: string;
  date: string;
  title: string;
  notes: string;
  ingredients: Ingredient[];
  updatedByName: string;
  updatedAt: string;
};

const UNITS = ["", "lb", "oz", "g", "cups", "tbsp", "tsp", "cloves", "cans", "bunch", "pack", "jar", "bag", "bottle"];

type DraftIngredient = Ingredient & { key: string };

export function MealBoard() {
  const { activeGroup, loading } = useGroups();
  const [weekStart, setWeekStart] = useState(() => weekStartMonday(todayISO()));
  const [meals, setMeals] = useState<Meal[]>([]);
  const [error, setError] = useState("");
  const [editing, setEditing] = useState<string | null>(null);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    if (!activeGroup) return;
    let stopped = false;
    async function load() {
      try {
        const data = await api<{ meals: Meal[] }>(
          `/api/meals?groupId=${activeGroup!.id}&from=${weekStart}&to=${addDays(weekStart, 6)}`,
        );
        if (!stopped) {
          setMeals(data.meals);
          setError("");
        }
      } catch (err) {
        if (!stopped) setError(err instanceof Error ? err.message : "Couldn't load dinners.");
      }
    }
    void load();
    const timer = window.setInterval(() => void load(), 8000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [activeGroup, weekStart]);

  if (loading && !activeGroup) {
    return <p className="px-6 py-16 text-center text-sm text-[#6b7280]">Loading your week…</p>;
  }
  if (!activeGroup) return <NoGroup />;

  const today = todayISO();

  return (
    <main className="mx-auto grid w-full max-w-6xl items-start gap-6 px-4 pb-16 pt-8 lg:grid-cols-[minmax(0,1fr)_320px]">
      <section>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#e10600]">{activeGroup.name}</p>
            <h1 className="text-3xl font-extrabold tracking-tight">Dinner plan</h1>
            <p className="mt-1 max-w-xl text-sm text-[#6b7280]">
              One dinner each day. Ingredients are added to the grocery list for that same date.
            </p>
          </div>
          <GroupSwitcher />
        </div>
        <div className="mt-5">
          <WeekSwitcher weekStart={weekStart} onChange={setWeekStart} />
        </div>
        {error ? <p className="mt-4 text-sm text-[#9f1239]">{error}</p> : null}
        {notice ? <p className="mt-4 text-sm text-[#1f7a45]">{notice}</p> : null}
        <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
          {weekDates(weekStart).map((date) => {
            const meal = meals.find((item) => item.date === date);
            return (
              <button
                key={date}
                type="button"
                onClick={() => {
                  setNotice("");
                  setEditing(date);
                }}
                className={`flex min-h-44 flex-col rounded-3xl border p-3 text-left hover:border-[#e10600] ${
                  date === today ? "border-[#e10600] bg-[#fff8f8]" : "border-[#ece7e4] bg-white"
                }`}
              >
                <span className="text-xs font-semibold uppercase tracking-wide text-[#9aa1ab]">{formatWeekday(date)}</span>
                <span className="text-2xl font-extrabold">{date.slice(-2).replace(/^0/, "")}</span>
                {date === today ? <span className="mt-1 text-xs font-semibold text-[#e10600]">Tonight</span> : null}
                <span className={`mt-3 text-sm font-semibold ${meal ? "" : "text-[#e10600]"}`}>
                  {meal?.title || "Plan dinner"}
                </span>
                {meal ? (
                  <span className="mt-2 line-clamp-3 text-xs text-[#6b7280]">
                    {meal.ingredients.map((item) => item.name).join(", ") || "No ingredients yet"}
                  </span>
                ) : (
                  <span className="mt-2 text-xs text-[#9aa1ab]">Nothing planned</span>
                )}
              </button>
            );
          })}
        </div>
      </section>
      <ChatPanel groupId={activeGroup.id} />
      {editing ? (
        <MealEditor
          groupId={activeGroup.id}
          date={editing}
          meal={meals.find((item) => item.date === editing) ?? null}
          onClose={() => setEditing(null)}
          onSaved={(meal) => {
            setMeals((current) => [...current.filter((item) => item.date !== meal.date), meal].sort((a, b) => a.date.localeCompare(b.date)));
            setNotice(`${meal.title} is on the grocery list for ${formatLong(meal.date)}.`);
            setEditing(null);
          }}
          onCleared={(date) => {
            setMeals((current) => current.filter((item) => item.date !== date));
            setNotice(`Cleared dinner for ${formatLong(date)}. Those ingredients left the grocery list.`);
            setEditing(null);
          }}
        />
      ) : null}
    </main>
  );
}

function MealEditor({
  groupId,
  date,
  meal,
  onClose,
  onSaved,
  onCleared,
}: {
  groupId: string;
  date: string;
  meal: Meal | null;
  onClose: () => void;
  onSaved: (meal: Meal) => void;
  onCleared: (date: string) => void;
}) {
  const [title, setTitle] = useState(meal?.title ?? "");
  const [notes, setNotes] = useState(meal?.notes ?? "");
  const [ingredients, setIngredients] = useState<DraftIngredient[]>(
    meal?.ingredients.map((item) => ({ ...item, key: crypto.randomUUID() })) ?? [
      { key: crypto.randomUUID(), name: "", quantity: "", unit: "" },
    ],
  );
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  async function save(event: React.FormEvent) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const data = await api<{ meal: Meal }>("/api/meals", {
        method: "PUT",
        body: JSON.stringify({
          groupId,
          date,
          title,
          notes,
          ingredients: ingredients.map(({ name, quantity, unit }) => ({ name, quantity, unit })),
        }),
      });
      onSaved(data.meal);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't save dinner.");
      setBusy(false);
    }
  }

  async function clearDinner() {
    setBusy(true);
    try {
      await api(`/api/meals?groupId=${groupId}&date=${date}`, { method: "DELETE" });
      onCleared(date);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't clear dinner.");
      setBusy(false);
    }
  }

  return (
    <div className="fixed inset-0 z-40 flex items-end justify-center bg-black/40 p-4 sm:items-center">
      <form onSubmit={save} className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-3xl bg-white p-6 shadow-xl">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-medium text-[#e10600]">Dinner</p>
            <h2 className="text-2xl font-extrabold">{formatLong(date)}</h2>
          </div>
          <button type="button" onClick={onClose} className="rounded-full px-3 py-1 text-sm text-[#6b7280] hover:bg-[#f6f6f7]">
            Close
          </button>
        </div>
        <label className="mt-5 block text-sm font-medium">
          What&apos;s for dinner?
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="Chili, tacos, roast chicken…"
            className="mt-1 w-full rounded-2xl border border-[#ece7e4] px-3 py-2 font-normal outline-none focus:border-[#e10600]"
          />
        </label>
        <label className="mt-4 block text-sm font-medium">
          Notes
          <textarea
            value={notes}
            onChange={(event) => setNotes(event.target.value)}
            rows={2}
            placeholder="Who's cooking, leftovers, kid notes"
            className="mt-1 w-full rounded-2xl border border-[#ece7e4] px-3 py-2 font-normal outline-none focus:border-[#e10600]"
          />
        </label>
        <div className="mt-4">
          <div className="flex items-center justify-between">
            <p className="text-sm font-medium">Ingredients for the grocery list</p>
            <button
              type="button"
              onClick={() => setIngredients((current) => [...current, { key: crypto.randomUUID(), name: "", quantity: "", unit: "" }])}
              className="text-sm font-semibold text-[#e10600]"
            >
              Add
            </button>
          </div>
          <div className="mt-2 flex flex-col gap-2">
            {ingredients.map((item, index) => (
              <div key={item.key} className="grid grid-cols-[1fr_4.5rem_5.5rem_auto] gap-2">
                <input
                  aria-label="Ingredient"
                  value={item.name}
                  onChange={(event) => updateIngredient(index, { name: event.target.value })}
                  placeholder="Name"
                  className="rounded-xl border border-[#ece7e4] px-2 py-2 text-sm outline-none focus:border-[#e10600]"
                />
                <input
                  aria-label="Quantity"
                  value={item.quantity}
                  onChange={(event) => updateIngredient(index, { quantity: event.target.value })}
                  placeholder="Qty"
                  className="rounded-xl border border-[#ece7e4] px-2 py-2 text-sm outline-none focus:border-[#e10600]"
                />
                <select
                  aria-label="Unit"
                  value={item.unit}
                  onChange={(event) => updateIngredient(index, { unit: event.target.value })}
                  className="rounded-xl border border-[#ece7e4] px-2 py-2 text-sm"
                >
                  {UNITS.map((unit) => (
                    <option key={unit || "none"} value={unit}>
                      {unit || "unit"}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-label="Remove ingredient"
                  onClick={() => setIngredients((current) => current.filter((row) => row.key !== item.key))}
                  className="rounded-xl px-2 text-[#9aa1ab] hover:bg-[#f6f6f7]"
                >
                  ×
                </button>
              </div>
            ))}
          </div>
        </div>
        {meal ? <p className="mt-3 text-xs text-[#9aa1ab]">Last edit by {meal.updatedByName}</p> : null}
        {error ? <p className="mt-3 text-sm text-[#9f1239]">{error}</p> : null}
        <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
          {meal ? (
            <button type="button" onClick={() => void clearDinner()} disabled={busy} className="text-sm font-medium text-[#9f1239]">
              Clear this dinner
            </button>
          ) : (
            <span />
          )}
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-[#e10600] px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            {busy ? "Saving…" : "Save dinner"}
          </button>
        </div>
      </form>
    </div>
  );

  function updateIngredient(index: number, patch: Partial<Ingredient>) {
    setIngredients((current) => current.map((item, itemIndex) => (itemIndex === index ? { ...item, ...patch } : item)));
  }
}
