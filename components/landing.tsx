"use client";

import { signIn } from "next-auth/react";
import { useEffect, useState } from "react";
import { DEMO_PEOPLE } from "@/lib/demo-people";

const features = [
  "Make your weekly meal plan ahead",
  "Sync them with your family",
  "Manage meals and food without stress",
];

function GoogleMark() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path fill="#4285F4" d="M23 12.3c0-.8-.1-1.6-.2-2.3H12v4.4h6.2a5.3 5.3 0 0 1-2.3 3.5v2.9h3.7c2.2-2 3.4-5 3.4-8.5Z" />
      <path fill="#34A853" d="M12 24c3.1 0 5.7-1 7.6-2.8l-3.7-2.9c-1 .7-2.4 1.2-3.9 1.2-3 0-5.6-2-6.5-4.8H1.7v3c1.9 3.8 5.8 6.3 10.3 6.3Z" />
      <path fill="#FBBC05" d="M5.5 14.7a7.2 7.2 0 0 1 0-4.6v-3H1.7a12 12 0 0 0 0 10.6l3.8-3Z" />
      <path fill="#EA4335" d="M12 4.8c1.7 0 3.2.6 4.4 1.7l3.3-3.3C17.7 1.1 15.1 0 12 0 7.5 0 3.6 2.5 1.7 6.3l3.8 3c.9-2.8 3.5-4.5 6.5-4.5Z" />
    </svg>
  );
}

export function Landing() {
  const [googleReady, setGoogleReady] = useState(false);
  const [demoReady, setDemoReady] = useState(false);
  const [notice, setNotice] = useState("");

  useEffect(() => {
    void fetch("/api/auth/providers")
      .then((res) => res.json())
      .then((providers: Record<string, unknown>) => {
        setGoogleReady(Boolean(providers.google));
        setDemoReady(Boolean(providers.credentials));
      })
      .catch(() => setNotice("Sign-in is not available yet."));
  }, []);

  return (
    <main className="relative overflow-hidden">
      <div className="pointer-events-none absolute left-1/2 top-8 h-64 w-64 -translate-x-1/2 rounded-full bg-[#fdecee] sm:h-80 sm:w-80" />
      <div className="pointer-events-none absolute -bottom-24 -right-16 h-64 w-64 rounded-full bg-[#fdecee]" />
      <div className="relative mx-auto flex max-w-3xl flex-col items-center px-6 pb-24 pt-16 text-center sm:pt-20">
        <p className="text-5xl font-extrabold tracking-tight text-[#e10600] sm:text-6xl">7Meals.</p>
        <p className="mt-3 text-sm text-[#8b919a] sm:text-base">Your Family&apos;s Meal Planner</p>
        <h1 className="mt-12 text-4xl font-extrabold leading-tight tracking-tight sm:text-5xl">
          Plan Meals,
          <br />
          Skip the Stress.
        </h1>
        <p className="mt-4 max-w-md text-sm text-[#8b919a] sm:text-base">
          Sign in to get your family&apos;s meals sorted in minutes
        </p>
        <button
          type="button"
          onClick={() => {
            if (!googleReady) {
              setNotice("Add AUTH_GOOGLE_ID and AUTH_GOOGLE_SECRET, then restart the app.");
              return;
            }
            void signIn("google", { callbackUrl: "/dashboard" });
          }}
          className="mt-8 inline-flex items-center gap-2 rounded-full border border-[#ece7e4] bg-white px-5 py-2.5 text-sm font-medium shadow-sm hover:bg-[#fafafa]"
        >
          <GoogleMark />
          Sign in with Google
        </button>
        {notice ? <p className="mt-3 max-w-sm text-sm text-[#9f1239]">{notice}</p> : null}
        <ul className="mt-10 flex w-full max-w-sm flex-col gap-2 text-left">
          {features.map((feature) => (
            <li key={feature} className="flex items-center gap-3 rounded-full bg-[#f6f7f8] px-4 py-2 text-sm text-[#3f4652]">
              <span className="text-[#1f9d55]" aria-hidden="true">
                ✓
              </span>
              {feature}
            </li>
          ))}
        </ul>
        {demoReady ? (
          <div className="mt-8">
            <p className="text-xs uppercase tracking-wide text-[#9aa1ab]">Preview the sample family</p>
            <div className="mt-3 flex flex-wrap justify-center gap-2">
              {DEMO_PEOPLE.map((person) => (
                <button
                  key={person.email}
                  type="button"
                  onClick={() => void signIn("credentials", { email: person.email, callbackUrl: "/dashboard" })}
                  className="rounded-full border border-[#ece7e4] px-4 py-2 text-sm font-medium hover:bg-[#fff6f6]"
                >
                  Continue as {person.name.split(" ")[0]}
                </button>
              ))}
            </div>
          </div>
        ) : null}
      </div>
    </main>
  );
}
