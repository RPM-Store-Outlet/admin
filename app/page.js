"use client";

import Link from "next/link";
import { useApi } from "@/lib/useApi";
import { money, timeAgo } from "@/lib/format";
import { ORDER_STATUS } from "@/lib/constants";
import { ErrorBox, PageHeader, Spinner, StatusBadge } from "@/components/ui";

function StatCard({ label, value, sub, href, accent }) {
  const body = (
    <div className={`card h-full p-5 ${href ? "transition-shadow hover:shadow-md" : ""}`}>
      <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">{label}</p>
      <p className={`mt-2 text-2xl font-extrabold sm:text-3xl ${accent ? "text-brand-red" : ""}`}>{value}</p>
      {sub && <p className="mt-1 text-xs text-gray-500">{sub}</p>}
    </div>
  );
  return href ? <Link href={href}>{body}</Link> : body;
}

function SalesChart({ days }) {
  // fill the last 7 days, including days with no orders
  const map = Object.fromEntries(days.map((d) => [d.day, d]));
  const list = [];
  for (let i = 6; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
    list.push({ key, label: d.toLocaleDateString("en-IN", { weekday: "short" }), revenue: map[key]?.revenue || 0, orders: map[key]?.orders || 0 });
  }
  const max = Math.max(1, ...list.map((d) => d.revenue));
  return (
    <div className="flex items-end gap-2 sm:gap-4">
      {list.map((d) => (
        <div key={d.key} className="group flex flex-1 flex-col items-center gap-2">
          <span className="text-[10px] font-semibold text-gray-500 opacity-0 transition-opacity group-hover:opacity-100 sm:text-xs">
            {money(d.revenue)}
          </span>
          <div className="flex h-36 w-full items-end">
            <div
              className="w-full rounded-t-md bg-brand-red/80 transition-colors group-hover:bg-brand-red"
              style={{ height: `${Math.max(d.revenue ? 4 : 1, (d.revenue / max) * 100)}%` }}
              title={`${d.orders} orders · ${money(d.revenue)}`}
            />
          </div>
          <span className="text-xs text-gray-500">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const { data: s, error, loading, reload } = useApi("/admin/stats");

  if (loading && !s) return <Spinner />;

  return (
    <div>
      <PageHeader
        title="Dashboard"
        subtitle="How the shop is doing today"
        actions={
          <button onClick={reload} className="btn-secondary">
            ↻ Refresh
          </button>
        }
      />
      <ErrorBox error={error} onRetry={reload} />

      {s && (
        <>
          <div className="grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
            <StatCard label="Needs action" value={s.orders.needsAction} sub="New, confirmed & packed orders" href="/orders?status=pending" accent={s.orders.needsAction > 0} />
            <StatCard label="Today's orders" value={s.orders.today} sub={`${money(s.revenue.today)} today`} href="/orders" />
            <StatCard label="Total sales" value={money(s.revenue.total)} sub={`${money(s.revenue.collected)} collected`} />
            <StatCard label="Customers" value={s.customers} sub={`${s.activeProducts} products live`} href="/customers" />
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-3">
            <div className="card p-5 lg:col-span-2">
              <div className="mb-4 flex items-center justify-between">
                <h2 className="font-bold">Sales — last 7 days</h2>
                <span className="text-xs text-gray-500">Cancelled orders not counted</span>
              </div>
              <SalesChart days={s.last7Days} />
            </div>

            <div className="card p-5">
              <h2 className="mb-4 font-bold">Orders by status</h2>
              <ul className="space-y-2">
                {Object.entries(s.orders.byStatus).map(([status, n]) => (
                  <li key={status}>
                    <Link href={`/orders?status=${status}`} className="flex items-center justify-between rounded-lg px-2 py-1.5 hover:bg-gray-50">
                      <span className="text-sm">{ORDER_STATUS[status]?.label || status}</span>
                      <span className="text-sm font-bold">{n}</span>
                    </Link>
                  </li>
                ))}
              </ul>
              <div className="mt-3 border-t border-gray-100 pt-3 text-sm font-semibold">Total: {s.orders.total}</div>
            </div>
          </div>

          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <div className="card">
              <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                <h2 className="font-bold">Recent orders</h2>
                <Link href="/orders" className="text-sm font-semibold text-brand-red">
                  View all →
                </Link>
              </div>
              {s.recentOrders.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-gray-500">No orders yet. They'll show up here as soon as customers order.</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {s.recentOrders.map((o) => (
                    <li key={o.orderNumber}>
                      <Link href={`/orders/${o.orderNumber}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-gray-50">
                        <span className="min-w-0">
                          <span className="block truncate text-sm font-semibold">{o.customerName}</span>
                          <span className="block font-mono text-xs text-gray-500">
                            {o.orderNumber} · {timeAgo(o.createdAt)}
                          </span>
                        </span>
                        <span className="flex shrink-0 items-center gap-3">
                          <span className="text-sm font-bold">{money(o.total)}</span>
                          <StatusBadge status={o.status} />
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="card">
              <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
                <h2 className="font-bold">Low stock (5 or less)</h2>
                <Link href="/products" className="text-sm font-semibold text-brand-red">
                  Products →
                </Link>
              </div>
              {s.lowStock.length === 0 ? (
                <p className="px-5 py-8 text-center text-sm text-gray-500">All products have enough stock. 👍</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {s.lowStock.map((p) => (
                    <li key={p.id}>
                      <Link href={`/products/${p.id}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-gray-50">
                        <span className="truncate text-sm">{p.name}</span>
                        <span className={`shrink-0 text-sm font-bold ${p.stock === 0 ? "text-red-600" : "text-amber-600"}`}>
                          {p.stock === 0 ? "Out of stock" : `${p.stock} left`}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
