"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { GroupSwitcher, NoGroup } from "@/components/auth-gate";
import { useGroups } from "@/components/group-context";
import { WeekSwitcher } from "@/components/week-switcher";
import { api } from "@/lib/api-client";
import { formatLong, todayISO, weekDates, weekStartMonday } from "@/lib/dates";

type GroceryItem = {
  id: string;
  name: string;
  quantity: string;
  unit: string;
  checked: boolean;
  date: string | null;
  source: "meal" | "manual";
  mealTitle: string;
};

type MealRef = { date: string; title: string };

const UNITS = ["", "lb", "oz", "g", "cups", "tbsp", "tsp", "cloves", "cans", "bunch", "pack", "jar", "bag", "bottle"];

export function GroceryBoard() {
  const { activeGroup, loading } = useGroups();
  const [weekStart, setWeekStart] = useState(() => weekStartMonday(todayISO()));
  const [items, setItems] = useState<GroceryItem[]>([]);
  const [meals, setMeals] = useState<MealRef[]>([]);
  const [error, setError] = useState("");
  const [hidePacked, setHidePacked] = useState(false);
  const [name, setName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [unit, setUnit] = useState("");
  const [date, setDate] = useState("");

  useEffect(() => {
    if (!activeGroup) return;
    let stopped = false;
    async function load() {
      try {
        const data = await api<{ items: GroceryItem[]; meals: MealRef[] }>(
          `/api/grocery?groupId=${activeGroup!.id}&weekStart=${weekStart}`,
        );
        if (!stopped) {
          setItems(data.items);
          setMeals(data.meals);
          setError("");
        }
      } catch (err) {
        if (!stopped) setError(err instanceof Error ? err.message : "Couldn't load groceries.");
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
    return <p className="px-6 py-16 text-center text-sm text-[#6b7280]">Loading the grocery list…</p>;
  }
  if (!activeGroup) return <NoGroup />;

  const visible = items.filter((item) => (hidePacked ? !item.checked : true));
  const packed = items.filter((item) => item.checked).length;
  const today = todayISO();
  const days = weekDates(weekStart);
  const loose = visible.filter((item) => !item.date || !days.includes(item.date));

  async function toggle(item: GroceryItem) {
    const checked = !item.checked;
    setItems((current) => current.map((row) => (row.id === item.id ? { ...row, checked } : row)));
    try {
      await api("/api/grocery", { method: "PATCH", body: JSON.stringify({ id: item.id, checked }) });
    } catch (err) {
      setItems((current) => current.map((row) => (row.id === item.id ? { ...row, checked: item.checked } : row)));
      setError(err instanceof Error ? err.message : "Couldn't update that item.");
    }
  }

  async function addItem(event: React.FormEvent) {
    event.preventDefault();
    if (!name.trim() || !activeGroup) return;
    try {
      const data = await api<{ item: GroceryItem }>("/api/grocery", {
        method: "POST",
        body: JSON.stringify({
          groupId: activeGroup.id,
          weekStart,
          name,
          quantity,
          unit,
          date: date || null,
        }),
      });
      setItems((current) => [...current, data.item]);
      setName("");
      setQuantity("");
      setUnit("");
      setError("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Couldn't add that item.");
    }
  }

  async function removeItem(id: string) {
    const previous = items;
    setItems((current) => current.filter((item) => item.id !== id));
    try {
      await api(`/api/grocery?id=${id}`, { method: "DELETE" });
    } catch (err) {
      setItems(previous);
      setError(err instanceof Error ? err.message : "Couldn't remove that item.");
    }
  }

  return (
    <main className="mx-auto w-full max-w-3xl px-4 pb-16 pt-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-medium text-[#e10600]">{activeGroup.name}</p>
          <h1 className="text-3xl font-extrabold tracking-tight">Grocery list</h1>
          <p className="mt-1 text-sm text-[#6b7280]">
            Built from this week&apos;s dinners, grouped by the night you&apos;ll cook them.
          </p>
        </div>
        <GroupSwitcher />
      </div>
      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        <WeekSwitcher weekStart={weekStart} onChange={setWeekStart} />
        <p className="text-sm font-medium">
          {packed}/{items.length} packed
        </p>
      </div>
      <div className="mt-3 h-2 overflow-hidden rounded-full bg-[#f3f4f6]">
        <div
          className="h-full rounded-full bg-[#1f9d55]"
          style={{ width: items.length ? `${(packed / items.length) * 100}%` : "0%" }}
        />
      </div>
      <div className="mt-4 flex gap-2">
        <button
          type="button"
          onClick={() => setHidePacked(false)}
          className={`rounded-full px-3 py-1.5 text-sm ${hidePacked ? "bg-[#f3f4f6]" : "bg-[#1c1917] text-white"}`}
        >
          All
        </button>
        <button
          type="button"
          onClick={() => setHidePacked(true)}
          className={`rounded-full px-3 py-1.5 text-sm ${hidePacked ? "bg-[#1c1917] text-white" : "bg-[#f3f4f6]"}`}
        >
          Still to buy
        </button>
      </div>
      {error ? <p className="mt-4 text-sm text-[#9f1239]">{error}</p> : null}
      <div className="mt-6 flex flex-col gap-6">
        {days.map((day) => {
          const meal = meals.find((item) => item.date === day);
          const rows = visible.filter((item) => item.date === day);
          return (
            <section key={day}>
              <div className="flex items-baseline justify-between gap-3">
                <h2 className={`font-semibold ${day === today ? "text-[#e10600]" : ""}`}>
                  {formatLong(day)}
                  {meal ? <span className="font-normal text-[#6b7280]"> · {meal.title}</span> : null}
                </h2>
                <Link href="/meals" className="text-sm font-medium text-[#e10600]">
                  {meal ? "Edit dinner" : "Plan dinner"}
                </Link>
              </div>
              {rows.length === 0 ? (
                <p className="mt-2 text-sm text-[#9aa1ab]">{meal ? "No ingredients on this dinner." : "No dinner planned."}</p>
              ) : (
                <ul className="mt-2 flex flex-col gap-2">
                  {rows.map((item) => (
                    <ItemRow key={item.id} item={item} onToggle={toggle} onRemove={removeItem} />
                  ))}
                </ul>
              )}
            </section>
          );
        })}
        <section>
          <h2 className="font-semibold">Anything else this week</h2>
          {loose.length === 0 ? <p className="mt-2 text-sm text-[#9aa1ab]">No extra items.</p> : null}
          <ul className="mt-2 flex flex-col gap-2">
            {loose.map((item) => (
              <ItemRow key={item.id} item={item} onToggle={toggle} onRemove={removeItem} />
            ))}
          </ul>
          <form onSubmit={addItem} className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-[1fr_5rem_6rem_8rem_auto]">
            <input
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Add an item"
              className="col-span-2 rounded-2xl border border-[#ece7e4] px-3 py-2 text-sm outline-none focus:border-[#e10600] sm:col-span-1"
            />
            <input
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
              placeholder="Qty"
              className="rounded-2xl border border-[#ece7e4] px-3 py-2 text-sm outline-none focus:border-[#e10600]"
            />
            <select value={unit} onChange={(event) => setUnit(event.target.value)} className="rounded-2xl border border-[#ece7e4] px-2 py-2 text-sm">
              {UNITS.map((option) => (
                <option key={option || "none"} value={option}>
                  {option || "unit"}
                </option>
              ))}
            </select>
            <select value={date} onChange={(event) => setDate(event.target.value)} className="rounded-2xl border border-[#ece7e4] px-2 py-2 text-sm">
              <option value="">No date</option>
              {days.map((day) => (
                <option key={day} value={day}>
                  {formatLong(day).split(",")[0]}
                </option>
              ))}
            </select>
            <button type="submit" className="rounded-full bg-[#1c1917] px-4 py-2 text-sm font-semibold text-white">
              Add
            </button>
          </form>
        </section>
      </div>
    </main>
  );
}

function ItemRow({
  item,
  onToggle,
  onRemove,
}: {
  item: GroceryItem;
  onToggle: (item: GroceryItem) => void;
  onRemove: (id: string) => void;
}) {
  const amount = [item.quantity, item.unit].filter(Boolean).join(" ");
  return (
    <li className="flex items-center gap-3 rounded-2xl border border-[#ece7e4] bg-white px-3 py-2">
      <button
        type="button"
        aria-pressed={item.checked}
        onClick={() => onToggle(item)}
        className={`flex h-5 w-5 shrink-0 items-center justify-center rounded-full border ${
          item.checked ? "border-[#1f9d55] bg-[#1f9d55] text-white" : "border-[#d6d3d1]"
        }`}
      >
        {item.checked ? "✓" : ""}
      </button>
      <div className="min-w-0 flex-1">
        <p className={`text-sm ${item.checked ? "text-[#9aa1ab] line-through" : "font-medium"}`}>{item.name}</p>
        <p className="text-xs text-[#9aa1ab]">
          {amount}
          {item.source === "meal" && item.mealTitle ? ` · from ${item.mealTitle}` : ""}
          {item.source === "manual" ? " · added by the family" : ""}
        </p>
      </div>
      {item.source === "manual" ? (
        <button type="button" onClick={() => onRemove(item.id)} className="text-xs font-medium text-[#9aa1ab] hover:text-[#9f1239]">
          Remove
        </button>
      ) : null}
    </li>
  );
}
