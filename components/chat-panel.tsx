"use client";

import { useEffect, useRef, useState } from "react";
import { api } from "@/lib/api-client";

type ChatMessage = {
  id: string;
  text: string;
  userId: string;
  userName: string;
  createdAt: string;
  mine: boolean;
};

export function ChatPanel({ groupId, title = "Family chat" }: { groupId: string; title?: string }) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const sinceRef = useRef<string | null>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);
  const stickRef = useRef(true);

  useEffect(() => {
    sinceRef.current = null;
    setMessages([]);
    let stopped = false;

    async function load() {
      const since = sinceRef.current;
      const query = since ? `&since=${encodeURIComponent(since)}` : "";
      try {
        const data = await api<{ messages: ChatMessage[] }>(`/api/messages?groupId=${groupId}${query}`);
        if (stopped) return;
        if (data.messages.length) {
          sinceRef.current = data.messages[data.messages.length - 1].createdAt;
          setMessages((current) => {
            const ids = new Set(current.map((message) => message.id));
            const next = data.messages.filter((message) => !ids.has(message.id));
            return since ? [...current, ...next] : data.messages;
          });
        } else if (!sinceRef.current) {
          sinceRef.current = new Date().toISOString();
        }
        setError("");
      } catch (err) {
        if (!stopped) setError(err instanceof Error ? err.message : "Chat is unavailable.");
      }
    }

    void load();
    const timer = window.setInterval(() => void load(), 4000);
    return () => {
      stopped = true;
      window.clearInterval(timer);
    };
  }, [groupId]);

  useEffect(() => {
    if (!stickRef.current) return;
    const node = scrollerRef.current;
    if (node) node.scrollTop = node.scrollHeight;
  }, [messages]);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    const value = text.trim();
    if (!value || sending) return;
    setSending(true);
    try {
      const data = await api<{ message: ChatMessage }>("/api/messages", {
        method: "POST",
        body: JSON.stringify({ groupId, text: value }),
      });
      setText("");
      setMessages((current) => (current.some((message) => message.id === data.message.id) ? current : [...current, data.message]));
      sinceRef.current = data.message.createdAt;
    } catch (err) {
      setError(err instanceof Error ? err.message : "Message was not sent.");
    } finally {
      setSending(false);
    }
  }

  return (
    <section className="flex h-[28rem] flex-col overflow-hidden rounded-3xl border border-[#ece7e4] bg-white lg:sticky lg:top-24 lg:h-[calc(100vh-8rem)]">
      <header className="border-b border-[#f3f0ee] px-4 py-3">
        <h2 className="font-semibold">{title}</h2>
        <p className="text-xs text-[#6b7280]">Decide dinners here. Everyone in the group sees it.</p>
      </header>
      <div
        ref={scrollerRef}
        onScroll={(event) => {
          const node = event.currentTarget;
          stickRef.current = node.scrollHeight - node.scrollTop - node.clientHeight < 48;
        }}
        className="flex flex-1 flex-col gap-3 overflow-y-auto px-4 py-4"
      >
        {messages.length === 0 ? (
          <p className="m-auto text-center text-sm text-[#6b7280]">No messages yet. Suggest a dinner.</p>
        ) : (
          messages.map((message) => (
            <article key={message.id} className={`max-w-[85%] ${message.mine ? "self-end" : "self-start"}`}>
              <p className={`mb-1 text-xs text-[#9aa1ab] ${message.mine ? "text-right" : ""}`}>
                {message.mine ? "You" : message.userName.split(" ")[0]} ·{" "}
                {new Date(message.createdAt).toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" })}
              </p>
              <p
                className={`rounded-2xl px-3 py-2 text-sm ${
                  message.mine ? "rounded-br-md bg-[#e10600] text-white" : "rounded-bl-md bg-[#f4f5f6] text-[#1c1917]"
                }`}
              >
                {message.text}
              </p>
            </article>
          ))
        )}
      </div>
      {error ? <p className="px-4 text-xs text-[#9f1239]">{error}</p> : null}
      <form onSubmit={send} className="flex gap-2 border-t border-[#f3f0ee] p-3">
        <input
          value={text}
          onChange={(event) => setText(event.target.value)}
          placeholder="What should we cook?"
          maxLength={1000}
          className="min-w-0 flex-1 rounded-full border border-[#ece7e4] px-4 py-2 text-sm outline-none focus:border-[#e10600]"
        />
        <button
          type="submit"
          disabled={sending || !text.trim()}
          className="rounded-full bg-[#1c1917] px-4 py-2 text-sm font-semibold text-white disabled:opacity-40"
        >
          Send
        </button>
      </form>
    </section>
  );
}
