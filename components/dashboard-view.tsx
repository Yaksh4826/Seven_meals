"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { NoGroup } from "@/components/auth-gate";
import { useGroups } from "@/components/group-context";
import { api } from "@/lib/api-client";
import { addDays, formatWeekday, todayISO, weekDates, weekStartMonday } from "@/lib/dates";
import type { Ingredient } from "@/lib/types";

type Meal = { date: string; title: string; ingredients: Ingredient[] };
type GroceryItem = { checked: boolean };
type ChatMessage = { id: string; text: string; userName: string; mine: boolean };

export function DashboardView() {
  const { user, activeGroup, loading } = useGroups();
  const [meals, setMeals] = useState<Meal[]>([]);
  const [packed, setPacked] = useState(0);
  const [total, setTotal] = useState(0);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const weekStart = weekStartMonday(todayISO());
  const today = todayISO();

  useEffect(() => {
    if (!activeGroup) return;
    let stopped = false;
    async function load() {
      const [mealData, groceryData, chatData] = await Promise.all([
        api<{ meals: Meal[] }>(`/api/meals?groupId=${activeGroup!.id}&from=${weekStart}&to=${addDays(weekStart, 6)}`),
        api<{ items: GroceryItem[] }>(`/api/grocery?groupId=${activeGroup!.id}&weekStart=${weekStart}`),
        api<{ messages: ChatMessage[] }>(`/api/messages?groupId=${activeGroup!.id}`),
      ]);
      if (stopped) return;
      setMeals(mealData.meals);
      setTotal(groceryData.items.length);
      setPacked(groceryData.items.filter((item) => item.checked).length);
      setMessages(chatData.messages.slice(-3));
    }
    void load().catch(() => undefined);
    return () => {
      stopped = true;
    };
  }, [activeGroup, weekStart]);

  if (loading && !activeGroup) {
    return <p className="px-6 py-16 text-center text-sm text-[#6b7280]">Loading your kitchen…</p>;
  }
  if (!activeGroup) return <NoGroup />;

  const tonight = meals.find((meal) => meal.date === today);
  const openNights = 7 - meals.length;

  return (
    <main className="mx-auto w-full max-w-6xl px-4 pb-16 pt-8">
      <p className="text-sm font-medium text-[#e10600]">{activeGroup.name}</p>
      <h1 className="mt-1 text-3xl font-extrabold tracking-tight">
        {greeting()}, {user?.name.split(" ")[0] ?? "there"}.
      </h1>
      <p className="mt-2 max-w-xl text-[#6b7280]">
        {tonight ? `Tonight is ${tonight.title}.` : "Tonight is still open."}{" "}
        {openNights === 0 ? "The whole week of dinners is planned." : `${openNights} dinner${openNights === 1 ? "" : "s"} still open this week.`}
      </p>
      <div className="mt-8 grid gap-4 lg:grid-cols-3">
        <section className="rounded-3xl border border-[#ece7e4] p-5 lg:col-span-2">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">This week&apos;s dinners</h2>
            <Link href="/meals" className="text-sm font-semibold text-[#e10600]">
              Open calendar
            </Link>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-7">
            {weekDates(weekStart).map((date) => {
              const meal = meals.find((item) => item.date === date);
              return (
                <Link
                  key={date}
                  href="/meals"
                  className={`rounded-2xl border px-2 py-3 ${date === today ? "border-[#e10600] bg-[#fff8f8]" : "border-[#f0ecea]"}`}
                >
                  <p className="text-xs font-semibold uppercase text-[#9aa1ab]">{formatWeekday(date)}</p>
                  <p className="mt-2 text-sm font-semibold">{meal?.title ?? "Open"}</p>
                </Link>
              );
            })}
          </div>
        </section>
        <section className="rounded-3xl border border-[#ece7e4] p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Grocery</h2>
            <Link href="/grocery" className="text-sm font-semibold text-[#e10600]">
              Open list
            </Link>
          </div>
          <p className="mt-6 text-4xl font-extrabold">
            {packed}
            <span className="text-lg text-[#9aa1ab]">/{total}</span>
          </p>
          <p className="mt-1 text-sm text-[#6b7280]">items packed for this week</p>
          <div className="mt-4 h-2 overflow-hidden rounded-full bg-[#f3f4f6]">
            <div className="h-full rounded-full bg-[#1f9d55]" style={{ width: total ? `${(packed / total) * 100}%` : "0%" }} />
          </div>
        </section>
        <section className="rounded-3xl border border-[#ece7e4] p-5 lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Deciding together</h2>
            <Link href={`/groups/${activeGroup.id}`} className="text-sm font-semibold text-[#e10600]">
              Open chat
            </Link>
          </div>
          <div className="mt-4 flex flex-col gap-2">
            {messages.length === 0 ? (
              <p className="text-sm text-[#6b7280]">No messages yet. Use chat to pick the open nights.</p>
            ) : (
              messages.map((message) => (
                <p key={message.id} className="text-sm">
                  <span className="font-semibold">{message.mine ? "You" : message.userName.split(" ")[0]}: </span>
                  {message.text}
                </p>
              ))
            )}
          </div>
        </section>
      </div>
    </main>
  );
}

function greeting() {
  const hour = new Date().getHours();
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}
