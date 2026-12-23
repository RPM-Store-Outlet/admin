"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { qs } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { dateTime, money, phone } from "@/lib/format";
import { DELIVERY_METHOD, ORDER_STATUS, paymentLabel } from "@/lib/constants";
import { Empty, ErrorBox, PageHeader, Pagination, PaymentBadge, Spinner, StatusBadge } from "@/components/ui";

const TABS = [["", "All"], ...Object.entries(ORDER_STATUS).map(([k, v]) => [k, v.label])];

function OrdersList() {
  const params = useSearchParams();
  const router = useRouter();
  const status = params.get("status") || "";
  const page = Number(params.get("page")) || 1;
  const paymentStatus = params.get("payment") || "";
  const q = params.get("q") || "";
  const [search, setSearch] = useState(q);

  useEffect(() => setSearch(q), [q]);

  const setParams = (changes) => {
    const next = { status, payment: paymentStatus, q, page: 1, ...changes };
    if (next.page === 1) delete next.page;
    router.replace(`/orders${qs(next)}`);
  };

  const { data, error, loading, reload } = useApi(
    `/admin/orders${qs({ status, paymentStatus, q, page, limit: 20 })}`
  );

  return (
    <div>
      <PageHeader
        title="Orders"
        subtitle="Confirm, pack and deliver customer orders"
        actions={
          <button onClick={reload} className="btn-secondary">
            ↻ Refresh
          </button>
        }
      />

      <div className="mb-4 -mx-4 flex gap-1 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        {TABS.map(([key, label]) => (
          <button
            key={key || "all"}
            onClick={() => setParams({ status: key })}
            className={`shrink-0 rounded-full px-4 py-1.5 text-sm font-semibold transition-colors ${
              status === key ? "bg-gray-900 text-white" : "bg-white text-gray-600 ring-1 ring-gray-200 hover:bg-gray-100"
            }`}
          >
            {label}
          </button>
        ))}
      </div>

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <form
          className="flex flex-1 gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setParams({ q: search.trim() });
          }}
        >
          <input className="input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search order no., customer name or phone" />
          <button className="btn-secondary">Search</button>
        </form>
        <select className="input sm:w-48" value={paymentStatus} onChange={(e) => setParams({ payment: e.target.value })}>
          <option value="">Any payment</option>
          <option value="unpaid">Unpaid</option>
          <option value="paid">Paid</option>
          <option value="refunded">Refunded</option>
        </select>
      </div>

      <ErrorBox error={error} onRetry={reload} />

      <div className="card overflow-hidden">
        {loading && !data ? (
          <Spinner />
        ) : !data?.items.length ? (
          <Empty icon="🧾" title="No orders found" text={q || status || paymentStatus ? "Try another filter or search." : "New orders from the website will appear here."} />
        ) : (
          <>
            {/* table on larger screens */}
            <div className="hidden overflow-x-auto md:block">
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="table-th">Order</th>
                    <th className="table-th">Customer</th>
                    <th className="table-th">Items</th>
                    <th className="table-th">Total</th>
                    <th className="table-th">Delivery</th>
                    <th className="table-th">Payment</th>
                    <th className="table-th">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.items.map((o) => (
                    <tr key={o.orderNumber} className="cursor-pointer hover:bg-gray-50" onClick={() => router.push(`/orders/${o.orderNumber}`)}>
                      <td className="table-td">
                        <Link href={`/orders/${o.orderNumber}`} className="font-mono font-semibold text-gray-900 hover:text-brand-red">
                          {o.orderNumber}
                        </Link>
                        <span className="block text-xs text-gray-500">{dateTime(o.createdAt)}</span>
                      </td>
                      <td className="table-td">
                        <span className="block font-medium">{o.customerName}</span>
                        <span className="block text-xs text-gray-500">
                          {phone(o.phone)}
                          {o.city ? ` · ${o.city}` : ""}
                        </span>
                      </td>
                      <td className="table-td">{o.itemCount}</td>
                      <td className="table-td font-semibold">{money(o.total)}</td>
                      <td className="table-td text-gray-600">{DELIVERY_METHOD[o.deliveryMethod]}</td>
                      <td className="table-td">
                        <span className="mr-2 text-xs text-gray-500">{paymentLabel(o)}</span>
                        <PaymentBadge status={o.paymentStatus} />
                      </td>
                      <td className="table-td">
                        <StatusBadge status={o.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* cards on phones */}
            <ul className="divide-y divide-gray-100 md:hidden">
              {data.items.map((o) => (
                <li key={o.orderNumber}>
                  <Link href={`/orders/${o.orderNumber}`} className="block px-4 py-3 hover:bg-gray-50">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-sm font-semibold">{o.orderNumber}</span>
                      <StatusBadge status={o.status} />
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-sm">
                      <span className="truncate">{o.customerName}</span>
                      <span className="font-bold">{money(o.total)}</span>
                    </div>
                    <div className="mt-1 flex items-center justify-between gap-2 text-xs text-gray-500">
                      <span>
                        {dateTime(o.createdAt)} · {o.itemCount} item{o.itemCount === 1 ? "" : "s"}
                      </span>
                      <PaymentBadge status={o.paymentStatus} />
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
            <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onPage={(p) => setParams({ page: p })} />
          </>
        )}
      </div>
    </div>
  );
}

export default function OrdersPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <OrdersList />
    </Suspense>
  );
}
