"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { useAuth } from "@/lib/auth";
import { dateOnly, dateTime, money, phone } from "@/lib/format";
import { ResetPasswordModal } from "@/components/PasswordModal";
import { Badge, ErrorBox, Modal, PageHeader, PaymentBadge, Spinner, StatusBadge, Toast } from "@/components/ui";

export default function CustomerDetail() {
  const { id } = useParams();
  const { user: me } = useAuth();
  const { data: u, setData, error, loading, reload } = useApi(`/admin/users/${id}`);
  const { data: orders } = useApi(`/admin/orders?userId=${id}&limit=50`);
  const [confirm, setConfirm] = useState(null); // { body, title, text }
  const [resetOpen, setResetOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [toast, setToast] = useState("");
  const [actionError, setActionError] = useState("");

  if (loading && !u) return <Spinner />;
  if (!u) return <ErrorBox error={error || "Customer not found."} onRetry={reload} />;
  const isMe = me?.id === u.id;

  async function apply() {
    setBusy(true);
    setActionError("");
    try {
      setData(await api(`/admin/users/${u.id}`, { method: "PATCH", body: confirm.body }));
      setToast("Saved");
      setConfirm(null);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <Link href="/customers" className="mb-3 inline-block text-sm text-gray-500 hover:text-gray-900">
        ← All customers
      </Link>
      <PageHeader
        title={
          <span className="flex flex-wrap items-center gap-2">
            {u.name}
            {u.role === "admin" && <Badge className="bg-gray-900 text-white ring-gray-900">Admin</Badge>}
            {!u.isActive && <Badge className="bg-red-50 text-red-700 ring-red-200">Blocked</Badge>}
          </span>
        }
        subtitle={`Joined ${dateOnly(u.createdAt)}${u.lastLoginAt ? ` · last login ${dateTime(u.lastLoginAt)}` : ""}`}
      />

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6">
          <div className="card p-5">
            <h2 className="mb-3 font-bold">Contact</h2>
            <p className="text-sm">{phone(u.phone)}</p>
            {u.email && <p className="text-sm text-gray-600">{u.email}</p>}
            <div className="mt-3 flex gap-2">
              <a href={`tel:+91${u.phone}`} className="btn-secondary btn-sm flex-1">
                📞 Call
              </a>
              <a href={`https://wa.me/91${u.phone}`} target="_blank" rel="noopener noreferrer" className="btn-secondary btn-sm flex-1">
                💬 WhatsApp
              </a>
            </div>
          </div>

          <div className="card grid grid-cols-2 divide-x divide-gray-100">
            <div className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Orders</p>
              <p className="mt-1 text-2xl font-extrabold">{u.orderCount}</p>
            </div>
            <div className="p-5">
              <p className="text-xs font-semibold uppercase tracking-wide text-gray-500">Spent</p>
              <p className="mt-1 text-2xl font-extrabold">{money(u.totalSpent)}</p>
            </div>
          </div>

          {u.addresses?.length > 0 && (
            <div className="card p-5">
              <h2 className="mb-3 font-bold">Saved addresses</h2>
              <ul className="space-y-3">
                {u.addresses.map((a) => (
                  <li key={a.id} className="text-sm leading-relaxed text-gray-700">
                    {a.isDefault && <Badge className="mb-1 bg-gray-100 text-gray-700 ring-gray-200">Default</Badge>}
                    <span className="block font-semibold text-gray-900">{a.name}</span>
                    {a.address}
                    {a.landmark ? `, ${a.landmark}` : ""}, {a.city} — {a.pincode}
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="card space-y-2 p-5">
            <h2 className="mb-1 font-bold">Account</h2>
            <ErrorBox error={actionError && !confirm ? actionError : ""} />
            {isMe ? (
              <p className="text-sm text-gray-500">This is your own account. Change your password from the menu (🔑 Change password).</p>
            ) : (
              <>
                <button className="btn-secondary w-full" onClick={() => setResetOpen(true)}>
                  🔑 Reset password
                </button>
                <button
                  className="btn-secondary w-full"
                  onClick={() =>
                    setConfirm(
                      u.role === "admin"
                        ? { body: { role: "customer" }, title: "Remove admin access?", text: `${u.name} will no longer be able to open this admin panel.` }
                        : { body: { role: "admin" }, title: "Make admin?", text: `${u.name} will be able to see all orders, change products and manage customers. Only do this for people you trust.` }
                    )
                  }
                >
                  {u.role === "admin" ? "Remove admin access" : "Make admin"}
                </button>
                <button
                  className={u.isActive ? "btn-danger w-full" : "btn-secondary w-full"}
                  onClick={() =>
                    setConfirm(
                      u.isActive
                        ? { body: { isActive: false }, title: "Block this account?", text: `${u.name} won't be able to log in or place orders. Their past orders stay.` }
                        : { body: { isActive: true }, title: "Unblock this account?", text: `${u.name} will be able to log in and order again.` }
                    )
                  }
                >
                  {u.isActive ? "Block account" : "Unblock account"}
                </button>
              </>
            )}
          </div>
        </div>

        <div className="card min-w-0 lg:col-span-2">
          <h2 className="border-b border-gray-100 px-5 py-4 font-bold">Orders</h2>
          {!orders ? (
            <Spinner />
          ) : !orders.items.length ? (
            <p className="px-5 py-10 text-center text-sm text-gray-500">No orders yet.</p>
          ) : (
            <ul className="divide-y divide-gray-100">
              {orders.items.map((o) => (
                <li key={o.orderNumber}>
                  <Link href={`/orders/${o.orderNumber}`} className="flex items-center justify-between gap-3 px-5 py-3 hover:bg-gray-50">
                    <span>
                      <span className="block font-mono text-sm font-semibold">{o.orderNumber}</span>
                      <span className="block text-xs text-gray-500">
                        {dateTime(o.createdAt)} · {o.itemCount} item{o.itemCount === 1 ? "" : "s"}
                      </span>
                    </span>
                    <span className="flex flex-wrap items-center justify-end gap-2">
                      <span className="text-sm font-bold">{money(o.total)}</span>
                      <PaymentBadge status={o.paymentStatus} />
                      <StatusBadge status={o.status} />
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <Modal
        open={!!confirm}
        onClose={() => setConfirm(null)}
        title={confirm?.title}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setConfirm(null)}>
              Cancel
            </button>
            <button className={confirm?.body.isActive === false ? "btn-danger" : "btn-primary"} disabled={busy} onClick={apply}>
              {busy ? "Saving…" : "Yes, continue"}
            </button>
          </>
        }
      >
        <p className="text-sm text-gray-600">{confirm?.text}</p>
        {actionError && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{actionError}</p>}
      </Modal>
      <ResetPasswordModal open={resetOpen} onClose={() => setResetOpen(false)} user={u} />
      <Toast message={toast} onDone={() => setToast("")} />
    </div>
  );
}
