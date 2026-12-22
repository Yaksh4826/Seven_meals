"use client";

import { signIn, signOut, useSession } from "next-auth/react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { DEMO_PEOPLE } from "@/lib/demo-people";

const links = [
  { href: "/dashboard", label: "Dashboard" },
  { href: "/groups", label: "Groups" },
  { href: "/meals", label: "Meal Plans" },
  { href: "/grocery", label: "Grocery" },
];

function initials(name: string) {
  return name
    .split(" ")
    .map((part) => part[0])
    .filter(Boolean)
    .slice(0, 2)
    .join("")
    .toUpperCase();
}

export function SiteHeader() {
  const pathname = usePathname();
  const { data, status } = useSession();
  const signedIn = status === "authenticated";
  const demo = DEMO_PEOPLE.find((person) => person.email === data?.user?.email);
  const other = DEMO_PEOPLE.find((person) => person.email !== data?.user?.email);

  return (
    <header className="sticky top-0 z-30 px-4 pt-4">
      <div className="mx-auto flex max-w-6xl items-center justify-between gap-3 rounded-full border border-black/5 bg-white px-3 py-2 shadow-[0_8px_30px_rgba(28,25,23,0.06)] sm:px-4">
        <Link href={signedIn ? "/dashboard" : "/"} className="pl-2 text-xl font-extrabold tracking-tight text-[#e10600]">
          7Meals.
        </Link>
        <nav className="hidden items-center rounded-full bg-[#f3f4f6] p-1 md:flex">
          {links.map((link) => {
            const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
            return (
              <Link
                key={link.href}
                href={link.href}
                className={`rounded-full px-4 py-1.5 text-sm font-medium ${
                  active ? "bg-white text-[#1c1917] shadow-sm" : "text-[#5c6370] hover:text-[#1c1917]"
                }`}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>
        {signedIn ? (
          <div className="flex items-center gap-2 pr-1">
            {demo && other && process.env.NEXT_PUBLIC_DEMO_LOGIN === "true" ? (
              <button
                type="button"
                onClick={() => void signIn("credentials", { email: other.email, callbackUrl: pathname })}
                className="hidden rounded-full px-3 py-1.5 text-sm font-medium text-[#5c6370] hover:bg-[#f6f6f7] sm:inline"
              >
                Switch to {other.name.split(" ")[0]}
              </button>
            ) : null}
            <button
              type="button"
              onClick={() => void signOut({ callbackUrl: "/" })}
              className="flex items-center gap-2 rounded-full py-1 pl-1 pr-3 hover:bg-[#f6f6f7]"
            >
              {data?.user?.image ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={data.user.image} alt="" className="h-8 w-8 rounded-full object-cover" />
              ) : (
                <span className="flex h-8 w-8 items-center justify-center rounded-full bg-[#fdecee] text-xs font-bold text-[#e10600]">
                  {initials(data?.user?.name || "Me")}
                </span>
              )}
              <span className="hidden text-sm font-medium sm:inline">{data?.user?.name?.split(" ")[0]}</span>
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => void signIn("google", { callbackUrl: "/dashboard" })}
            className="rounded-full bg-[#e10600] px-4 py-2 text-sm font-semibold text-white hover:bg-[#c10500]"
          >
            Continue with Google
          </button>
        )}
      </div>
      <nav className="mx-auto mt-3 flex max-w-6xl justify-center gap-1 md:hidden">
        {links.map((link) => {
          const active = pathname === link.href || pathname.startsWith(`${link.href}/`);
          return (
            <Link
              key={link.href}
              href={link.href}
              className={`rounded-full px-3 py-1.5 text-xs font-medium ${
                active ? "bg-[#1c1917] text-white" : "bg-[#f3f4f6] text-[#5c6370]"
              }`}
            >
              {link.label}
            </Link>
          );
        })}
      </nav>
    </header>
  );
}
