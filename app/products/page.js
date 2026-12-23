"use client";

import Link from "next/link";
import { Suspense, useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api, qs } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { money } from "@/lib/format";
import { Badge, Empty, ErrorBox, PageHeader, Pagination, Spinner, Thumb, Toast } from "@/components/ui";

function StockCell({ product, onSaved, onError }) {
  const [busy, setBusy] = useState(false);
  async function change(delta) {
    setBusy(true);
    try {
      const r = await api(`/admin/products/${product.id}/stock`, { method: "POST", body: { change: delta } });
      onSaved(r.stock);
    } catch (err) {
      onError(err.message);
    } finally {
      setBusy(false);
    }
  }
  const color = product.stock === 0 ? "text-red-600" : product.stock <= 5 ? "text-amber-600" : "text-gray-900";
  return (
    <span className="inline-flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
      <button className="h-7 w-7 rounded-md border border-gray-300 text-sm hover:bg-gray-100 disabled:opacity-40" disabled={busy || product.stock === 0} onClick={() => change(-1)} aria-label="Less stock">
        −
      </button>
      <span className={`w-10 text-center text-sm font-bold ${color}`}>{product.stock}</span>
      <button className="h-7 w-7 rounded-md border border-gray-300 text-sm hover:bg-gray-100 disabled:opacity-40" disabled={busy} onClick={() => change(1)} aria-label="More stock">
        +
      </button>
    </span>
  );
}

function ProductsList() {
  const params = useSearchParams();
  const router = useRouter();
  const category = params.get("category") || "";
  const status = params.get("status") || "all";
  const inStock = params.get("inStock") || "";
  const q = params.get("q") || "";
  const page = Number(params.get("page")) || 1;
  const [search, setSearch] = useState(q);
  const [toast, setToast] = useState("");
  useEffect(() => setSearch(q), [q]);

  const setParams = (changes) => {
    const next = { category, status: status === "all" ? "" : status, inStock, q, page: 1, ...changes };
    if (next.page === 1) delete next.page;
    if (next.status === "all") next.status = "";
    router.replace(`/products${qs(next)}`);
  };

  const { data: cats } = useApi("/admin/categories");
  const { data, setData, error, loading, reload } = useApi(`/admin/products${qs({ category, status, inStock, q, page, limit: 25 })}`);

  const updateItem = (id, patch) => setData((d) => ({ ...d, items: d.items.map((p) => (p.id === id ? { ...p, ...patch } : p)) }));

  async function toggleActive(p) {
    try {
      await api(`/admin/products/${p.id}`, { method: "PATCH", body: { isActive: !p.isActive } });
      updateItem(p.id, { isActive: !p.isActive });
      setToast(p.isActive ? "Hidden from the website" : "Visible on the website");
    } catch (err) {
      setToast(err.message);
    }
  }

  return (
    <div>
      <PageHeader
        title="Products"
        subtitle="Prices, stock and what shows on the website"
        actions={
          <Link href="/products/new" className="btn-primary">
            + Add product
          </Link>
        }
      />

      <div className="mb-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-[1fr_auto_auto_auto]">
        <form
          className="flex gap-2 sm:col-span-2 lg:col-span-1"
          onSubmit={(e) => {
            e.preventDefault();
            setParams({ q: search.trim() });
          }}
        >
          <input className="input" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search products" />
          <button className="btn-secondary">Search</button>
        </form>
        <select className="input lg:w-44" value={category} onChange={(e) => setParams({ category: e.target.value })}>
          <option value="">All categories</option>
          {cats?.items.map((c) => (
            <option key={c.id} value={c.slug}>
              {c.name}
            </option>
          ))}
        </select>
        <select className="input lg:w-36" value={status} onChange={(e) => setParams({ status: e.target.value })}>
          <option value="all">Any status</option>
          <option value="active">Live</option>
          <option value="inactive">Hidden</option>
        </select>
        <select className="input lg:w-40" value={inStock} onChange={(e) => setParams({ inStock: e.target.value })}>
          <option value="">Any stock</option>
          <option value="true">In stock</option>
          <option value="false">Out of stock</option>
        </select>
      </div>

      <ErrorBox error={error} onRetry={reload} />

      <div className="card overflow-hidden">
        {loading && !data ? (
          <Spinner />
        ) : !data?.items.length ? (
          <Empty
            icon="🏏"
            title="No products found"
            text={q || category || inStock || status !== "all" ? "Try clearing the filters." : "Add your first product."}
            action={
              <Link href="/products/new" className="btn-primary">
                + Add product
              </Link>
            }
          />
        ) : (
          <>
            <div className="overflow-x-auto">
              <table className="min-w-full divide-y divide-gray-100">
                <thead className="bg-gray-50">
                  <tr>
                    <th className="table-th">Product</th>
                    <th className="table-th hidden md:table-cell">Category</th>
                    <th className="table-th hidden sm:table-cell">Price</th>
                    <th className="table-th">Stock</th>
                    <th className="table-th hidden sm:table-cell">On website</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100">
                  {data.items.map((p) => (
                    <tr key={p.id} className={`cursor-pointer hover:bg-gray-50 ${p.isActive ? "" : "opacity-60"}`} onClick={() => router.push(`/products/${p.id}`)}>
                      <td className="table-td">
                        <div className="flex items-center gap-3">
                          <Thumb src={p.image} icon={p.icon} size={44} />
                          <div className="min-w-0 max-w-[8.5rem] sm:max-w-xs">
                            <Link href={`/products/${p.id}`} className="block truncate font-semibold hover:text-brand-red" onClick={(e) => e.stopPropagation()}>
                              {p.name}
                            </Link>
                            <span className="flex items-center gap-2 text-xs text-gray-500">
                              <span className="font-semibold text-gray-900 sm:hidden">{money(p.price)}</span>
                              <span className="md:hidden">{p.categoryName}</span>
                              {p.badge && <Badge className="hidden bg-brand-red/10 text-brand-red ring-brand-red/20 sm:inline-flex">{p.badge}</Badge>}
                            </span>
                          </div>
                        </div>
                      </td>
                      <td className="table-td hidden text-gray-600 md:table-cell">{p.categoryName}</td>
                      <td className="table-td hidden sm:table-cell">
                        <span className="font-semibold">{money(p.price)}</span>
                        {p.mrp > p.price && <span className="ml-1 text-xs text-gray-400 line-through">{money(p.mrp)}</span>}
                      </td>
                      <td className="table-td">
                        <StockCell product={p} onSaved={(stock) => updateItem(p.id, { stock })} onError={setToast} />
                      </td>
                      <td className="table-td hidden sm:table-cell" onClick={(e) => e.stopPropagation()}>
                        <button
                          onClick={() => toggleActive(p)}
                          className={`rounded-full px-3 py-1 text-xs font-semibold ring-1 ring-inset ${
                            p.isActive ? "bg-emerald-50 text-emerald-700 ring-emerald-200 hover:bg-emerald-100" : "bg-gray-100 text-gray-600 ring-gray-200 hover:bg-gray-200"
                          }`}
                          title="Click to switch"
                        >
                          {p.isActive ? "● Live" : "○ Hidden"}
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <Pagination page={data.page} totalPages={data.totalPages} total={data.total} onPage={(pg) => setParams({ page: pg })} />
          </>
        )}
      </div>
      <Toast message={toast} onDone={() => setToast("")} />
    </div>
  );
}

export default function ProductsPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <ProductsList />
    </Suspense>
  );
}
