"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { qs } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { dateOnly, money, phone, timeAgo } from "@/lib/format";
import { Badge, Empty, ErrorBox, PageHeader, Pagination, Spinner } from "@/components/ui";

function CustomersList() {
  const params = useSearchParams();
  const router = useRouter();
  const q = params.get("q") || "";
  const role = params.get("role") || "";
  const page = Number(params.get("page")) || 1;
  const [search, setSearch] = useState(q);
  useEffect(() => setSearch(q), [q]);

  const setParams = (changes) => {
    const next = { q, role, page: 1, ...changes };
    if (next.page === 1) delete next.page;
    router.replace(`/customers${qs(next)}`);
  };

  const { data, error, loading, reload } = useApi(`/admin/users${qs({ q, role, page, limit: 25 })}`);

  return (
    <div>
      <PageHeader title="Customers" subtitle="Everyone who signed up on the website" />

      <div className="mb-4 flex flex-col gap-2 sm:flex-row">
        <form
          className="flex flex-1 gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            setParams({ q: search.trim() });
          }}
        >
          <input className="input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, phone or email" />
          <button className="btn-secondary">Search</button>
        </form>
        <select className="input sm:w-44" value={role} onChange={(e) => setParams({ role: e.target.value })}>
          <option value="">Everyone</option>
          <option value="customer">Customers</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      <ErrorBox error={error} onRetry={reload} />

      <div className="card overflow-hidden">
        {loading && !data ? (
          <Spinner />
        ) : !data?.items.length ? (
          <Empty icon="👥" title="No customers found" text={q || role ? "Try another search." : "Customers appear here after they sign up."} />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="table-th">Name</th>
                    <th className="table-th">Orders</th>
                    <th className="table-th">Spent</th>
                    <th className="table-th hidden md:table-cell">Joined</th>
                    <th className="table-th hidden lg:table-cell">Last login</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.items.map((u) => (
                    <tr key={u.id} className="cursor-pointer hover:bg-gray-50" onClick={() => router.push(`/customers/${u.id}`)}>
                      <td className="table-td">
                        <Link href={`/customers/${u.id}`} className="font-semibold hover:text-brand-red" onClick={(e) => e.stopPropagation()}>
                          {u.name}
                        </Link>
                        {u.role === "admin" && <Badge className="ml-2 bg-gray-900 text-white ring-gray-900">Admin</Badge>}
                        {!u.isActive && <Badge className="ml-2 bg-red-50 text-red-700 ring-red-200">Blocked</Badge>}
                        <span className="block text-xs text-gray-500">
                          {phone(u.phone)}
                          {u.email ? ` · ${u.email}` : ""}
                        </span>
                      </td>
                      <td className="table-td">{u.orderCount}</td>
                      <td className="table-td font-semibold">{money(u.totalSpent)}</td>
                      <td className="table-td hidden text-gray-600 md:table-cell">{dateOnly(u.createdAt)}</td>
                      <td className="table-td hidden text-gray-600 lg:table-cell">{u.lastLoginAt ? timeAgo(u.lastLoginAt) : "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onPage={(p) => setParams({ page: p })} />
          </>
        )}
      </div>
    </div>
  );
}

export default function CustomersPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <CustomersList />
    </Suspense>
  );
}
