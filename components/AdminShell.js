"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/lib/auth";
import { api, STORE_URL } from "@/lib/api";
import { Spinner, Toast } from "./ui";
import { ChangeOwnPasswordModal } from "./PasswordModal";

const POLL_MS = 30000;

// Short two-note chime for a new order. Browsers may block sound until the
// page has been clicked once; that failure is harmless.
function chime() {
  try {
    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    const ctx = new Ctx();
    [880, 1320].forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
      gain.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + i * 0.18 + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.3);
      osc.connect(gain).connect(ctx.destination);
      osc.start(ctx.currentTime + i * 0.18);
      osc.stop(ctx.currentTime + i * 0.18 + 0.32);
    });
    setTimeout(() => ctx.close(), 1000);
  } catch {
    /* no sound available */
  }
}

const NAV = [
  { href: "/", label: "Dashboard", icon: "📊" },
  { href: "/orders", label: "Orders", icon: "🧾" },
  { href: "/products", label: "Products", icon: "🏏" },
  { href: "/categories", label: "Categories", icon: "🗂️" },
  { href: "/customers", label: "Customers", icon: "👥" },
  { href: "/settings", label: "Settings", icon: "⚙️" },
];

function isActive(pathname, href) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`);
}

// Wraps every page: sends logged-out visitors to /login and draws the sidebar.
export default function AdminShell({ children }) {
  const { user, isLoaded, logout } = useAuth();
  const pathname = usePathname();
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pwOpen, setPwOpen] = useState(false);
  const [toast, setToast] = useState("");
  const [newOrders, setNewOrders] = useState(null); // orders waiting to be confirmed
  const lastCount = useRef(null);
  const isLogin = pathname === "/login";

  // Keep an eye on new (unconfirmed) orders while the panel is open.
  const checkOrders = useCallback(async () => {
    try {
      const r = await api("/admin/orders?status=pending&limit=1");
      if (lastCount.current !== null && r.total > lastCount.current) {
        const added = r.total - lastCount.current;
        setToast(added === 1 ? "🔔 New order received" : `🔔 ${added} new orders received`);
        chime();
      }
      lastCount.current = r.total;
      setNewOrders(r.total);
    } catch {
      /* offline or logged out — try again next time */
    }
  }, []);

  useEffect(() => {
    if (!user || isLogin) return;
    checkOrders();
    const t = setInterval(checkOrders, POLL_MS);
    const onFocus = () => checkOrders();
    window.addEventListener("focus", onFocus);
    return () => {
      clearInterval(t);
      window.removeEventListener("focus", onFocus);
    };
  }, [user, isLogin, checkOrders]);

  // Re-count after moving between pages (e.g. after confirming an order).
  useEffect(() => {
    if (user && !isLogin) checkOrders();
  }, [pathname, user, isLogin, checkOrders]);

  useEffect(() => {
    const base = "RPM Sports — Admin";
    document.title = newOrders ? `(${newOrders}) ${base}` : base;
  }, [newOrders, pathname]);

  useEffect(() => {
    if (isLoaded && !user && !isLogin) router.replace(`/login?next=${encodeURIComponent(pathname)}`);
  }, [isLoaded, user, isLogin, pathname, router]);

  useEffect(() => setOpen(false), [pathname]);

  if (isLogin) return children;
  if (!isLoaded || !user) return <Spinner />;

  const sidebar = (
    <nav className="flex h-full flex-col">
      <Link href="/" className="flex items-center gap-3 px-5 py-5">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src="/logo.jpg" alt="" className="h-10 w-10 rounded-full ring-2 ring-brand-red/40" />
        <span className="leading-tight">
          <span className="block font-extrabold text-white">RPM Sports</span>
          <span className="block text-[11px] font-semibold uppercase tracking-widest text-gray-400">Admin</span>
        </span>
      </Link>
      <ul className="flex-1 space-y-1 px-3">
        {NAV.map((n) => {
          const active = isActive(pathname, n.href);
          return (
            <li key={n.href}>
              <Link
                href={n.href}
                className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                  active ? "bg-brand-red text-white" : "text-gray-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="text-base">{n.icon}</span>
                <span className="flex-1">{n.label}</span>
                {n.href === "/orders" && newOrders > 0 && (
                  <span
                    className={`min-w-[1.5rem] rounded-full px-1.5 py-0.5 text-center text-xs font-bold ${active ? "bg-white text-brand-red" : "bg-brand-red text-white"}`}
                    title={`${newOrders} new order${newOrders === 1 ? "" : "s"} to confirm`}
                  >
                    {newOrders}
                  </span>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
      <div className="space-y-1 border-t border-white/10 p-3">
        <a
          href={STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-300 hover:bg-white/10 hover:text-white"
        >
          🌐 View website ↗
        </a>
        <button
          onClick={() => setPwOpen(true)}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-left text-sm text-gray-300 hover:bg-white/10 hover:text-white"
        >
          🔑 Change password
        </button>
        <div className="flex items-center justify-between gap-2 rounded-lg px-3 py-2">
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold text-white">{user.name}</span>
            <span className="block text-xs text-gray-400">{user.phone}</span>
          </span>
          <button
            onClick={() => {
              logout();
              router.replace("/login");
            }}
            className="shrink-0 rounded-md px-2 py-1 text-xs font-semibold text-gray-300 hover:bg-white/10 hover:text-white"
          >
            Log out
          </button>
        </div>
      </div>
    </nav>
  );

  return (
    <div className="min-h-screen lg:pl-64">
      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 hidden w-64 bg-gray-900 lg:block">{sidebar}</aside>

      {/* mobile top bar + drawer */}
      <header className="sticky top-0 z-30 flex items-center justify-between border-b border-gray-200 bg-white px-4 py-3 lg:hidden">
        <button onClick={() => setOpen(true)} className="rounded-lg p-2 hover:bg-gray-100" aria-label="Open menu">
          <span className="block h-0.5 w-5 bg-gray-800" />
          <span className="mt-1 block h-0.5 w-5 bg-gray-800" />
          <span className="mt-1 block h-0.5 w-5 bg-gray-800" />
        </button>
        <span className="font-extrabold">RPM Sports Admin</span>
        {newOrders > 0 ? (
          <Link href="/orders?status=pending" className="min-w-[2.25rem] rounded-full bg-brand-red px-2 py-1 text-center text-xs font-bold text-white" aria-label={`${newOrders} new orders`}>
            🔔 {newOrders}
          </Link>
        ) : (
          <span className="w-9" />
        )}
      </header>
      {open && (
        <div className="fixed inset-0 z-40 lg:hidden" onClick={() => setOpen(false)}>
          <div className="absolute inset-0 bg-black/50" />
          <aside className="absolute inset-y-0 left-0 w-64 bg-gray-900" onClick={(e) => e.stopPropagation()}>
            {sidebar}
          </aside>
        </div>
      )}

      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8 lg:py-8">{children}</main>
      <ChangeOwnPasswordModal open={pwOpen} onClose={() => setPwOpen(false)} onDone={() => setToast("Password changed")} />
      <Toast message={toast} onDone={() => setToast("")} />
    </div>
  );
}
