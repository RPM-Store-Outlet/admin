"use client";

import Link from "next/link";
import { useState } from "react";
import { useParams } from "next/navigation";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { dateTime, money, phone } from "@/lib/format";
import { DELIVERY_METHOD, ORDER_STATUS, STATUS_ACTION, paymentLabel } from "@/lib/constants";
import { ErrorBox, Modal, PageHeader, PaymentBadge, Spinner, StatusBadge, Thumb, Toast } from "@/components/ui";

export default function OrderDetail() {
  const { orderNumber } = useParams();
  const { data: o, setData, error, loading, reload } = useApi(`/admin/orders/${encodeURIComponent(orderNumber)}`);
  const [pending, setPending] = useState(null); // status waiting for confirmation
  const [note, setNote] = useState("");
  const [busy, setBusy] = useState(false);
  const [actionError, setActionError] = useState("");
  const [toast, setToast] = useState("");
  const [adminNote, setAdminNote] = useState(null);

  if (loading && !o) return <Spinner />;
  if (!o) return <ErrorBox error={error || "Order not found."} onRetry={reload} />;

  const c = o.customer;
  const waNumber = `91${c.phone}`;

  async function run(fn, msg) {
    setBusy(true);
    setActionError("");
    try {
      setData(await fn());
      setToast(msg);
      return true;
    } catch (err) {
      setActionError(err.message);
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function changeStatus() {
    const ok = await run(
      () => api(`/admin/orders/${o.orderNumber}/status`, { method: "PATCH", body: { status: pending, note: note.trim() || undefined } }),
      `Order marked as ${ORDER_STATUS[pending].label.toLowerCase()}`
    );
    if (ok) {
      setPending(null);
      setNote("");
    }
  }

  const noteValue = adminNote ?? o.adminNote ?? "";

  return (
    <div>
      <Link href="/orders" className="mb-3 inline-block text-sm text-gray-500 hover:text-gray-900">
        ← All orders
      </Link>
      <PageHeader
        title={<span className="font-mono">{o.orderNumber}</span>}
        subtitle={`Placed ${dateTime(o.createdAt)}`}
        actions={
          <>
            <StatusBadge status={o.status} />
            <PaymentBadge status={o.paymentStatus} />
          </>
        }
      />
      <ErrorBox error={actionError} />

      {/* next steps */}
      {o.nextStatuses.length > 0 && (
        <div className="card mb-6 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-gray-600">
            <span className="font-semibold text-gray-900">Next step:</span> {ORDER_STATUS[o.status].label} →{" "}
            {o.nextStatuses.filter((s) => s !== "cancelled").map((s) => ORDER_STATUS[s].label).join(" / ") || "—"}
          </p>
          <div className="flex flex-wrap gap-2">
            {o.nextStatuses.map((s) =>
              s === "cancelled" ? (
                <button key={s} className="btn-danger" disabled={busy} onClick={() => setPending(s)}>
                  {STATUS_ACTION[s]}
                </button>
              ) : (
                <button key={s} className="btn-primary" disabled={busy} onClick={() => setPending(s)}>
                  {s === "delivered" && o.deliveryMethod === "pickup" ? "Mark collected" : STATUS_ACTION[s]}
                </button>
              )
            )}
          </div>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="min-w-0 space-y-6 lg:col-span-2">
          {/* items */}
          <div className="card">
            <h2 className="border-b border-gray-100 px-5 py-4 font-bold">Items</h2>
            <ul className="divide-y divide-gray-100">
              {o.items.map((i, idx) => (
                <li key={`${i.productId}-${idx}`} className="flex items-center gap-3 px-5 py-3">
                  <Thumb src={i.image} icon={i.icon} size={48} />
                  <div className="min-w-0 flex-1">
                    {i.productId ? (
                      <Link href={`/products/${i.productId}`} className="block truncate text-sm font-semibold hover:text-brand-red">
                        {i.name}
                      </Link>
                    ) : (
                      <span className="block truncate text-sm font-semibold">{i.name}</span>
                    )}
                    <span className="text-xs text-gray-500">
                      {money(i.price)} × {i.quantity}
                    </span>
                  </div>
                  <span className="text-sm font-bold">{money(i.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1 border-t border-gray-100 px-5 py-4 text-sm">
              <div className="flex justify-between text-gray-600">
                <dt>Subtotal</dt>
                <dd>{money(o.subtotal)}</dd>
              </div>
              <div className="flex justify-between text-gray-600">
                <dt>Delivery</dt>
                <dd>{o.shipping ? money(o.shipping) : "Free"}</dd>
              </div>
              <div className="flex justify-between pt-1 text-base font-bold">
                <dt>Total</dt>
                <dd>{money(o.total)}</dd>
              </div>
            </dl>
          </div>

          {/* history */}
          <div className="card p-5">
            <h2 className="mb-4 font-bold">History</h2>
            <ol className="relative space-y-4 border-l-2 border-gray-100 pl-5">
              {o.history.map((h, i) => (
                <li key={i} className="relative">
                  <span className="absolute -left-[27px] top-1 h-3 w-3 rounded-full bg-brand-red ring-4 ring-white" />
                  <div className="flex flex-wrap items-center gap-2">
                    <StatusBadge status={h.status} />
                    <span className="text-xs text-gray-500">{dateTime(h.at)}</span>
                  </div>
                  {h.note && <p className="mt-1 text-sm text-gray-600">{h.note}</p>}
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="min-w-0 space-y-6">
          {/* customer */}
          <div className="card p-5">
            <h2 className="mb-3 font-bold">Customer</h2>
            <p className="font-semibold">{c.name}</p>
            <p className="text-sm text-gray-600">{phone(c.phone)}</p>
            {o.user && (
              <Link href={`/customers/${o.user.id}`} className="mt-1 inline-block text-xs font-semibold text-brand-red">
                View customer →
              </Link>
            )}
            <div className="mt-3 flex gap-2">
              <a href={`tel:+91${c.phone}`} className="btn-secondary btn-sm flex-1">
                📞 Call
              </a>
              <a
                href={`https://wa.me/${waNumber}?text=${encodeURIComponent(`Hi ${c.name.split(" ")[0]}, this is RPM Sports Outlet about your order ${o.orderNumber}.`)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="btn-secondary btn-sm flex-1"
              >
                💬 WhatsApp
              </a>
            </div>
          </div>

          {/* delivery */}
          <div className="card p-5">
            <h2 className="mb-3 font-bold">{DELIVERY_METHOD[o.deliveryMethod]}</h2>
            {o.deliveryMethod === "home" ? (
              <p className="text-sm leading-relaxed text-gray-700">
                {c.address}
                {c.landmark ? `, ${c.landmark}` : ""}
                <br />
                {c.city} — {c.pincode}
              </p>
            ) : (
              <p className="text-sm text-gray-600">Customer will collect from the shop.</p>
            )}
            {o.note && (
              <div className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-sm text-amber-900">
                <span className="font-semibold">Customer note:</span> {o.note}
              </div>
            )}
          </div>

          {/* payment */}
          <div className="card p-5">
            <h2 className="mb-3 font-bold">Payment</h2>
            <p className="text-sm text-gray-600">
              {paymentLabel(o)} · <span className="font-semibold text-gray-900">{money(o.total)}</span>
            </p>
            <div className="mt-3 flex items-center gap-2">
              <select
                className="input"
                value={o.paymentStatus}
                disabled={busy}
                onChange={(e) =>
                  run(() => api(`/admin/orders/${o.orderNumber}/payment`, { method: "PATCH", body: { paymentStatus: e.target.value } }), "Payment status updated")
                }
              >
                <option value="unpaid">Unpaid</option>
                <option value="paid">Paid</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
            {o.paymentMethod === "cod" && o.paymentStatus === "unpaid" && (
              <p className="mt-2 text-xs text-gray-500">Marked paid automatically when the order is delivered.</p>
            )}
          </div>

          {/* private note */}
          <div className="card p-5">
            <h2 className="mb-1 font-bold">Private note</h2>
            <p className="mb-3 text-xs text-gray-500">Only admins see this.</p>
            <textarea
              className="input"
              rows={3}
              value={noteValue}
              onChange={(e) => setAdminNote(e.target.value)}
              placeholder="e.g. Delivered by Ravi, paid via GPay"
            />
            <button
              className="btn-secondary btn-sm mt-2"
              disabled={busy || noteValue === (o.adminNote ?? "")}
              onClick={async () => {
                const ok = await run(
                  () => api(`/admin/orders/${o.orderNumber}/note`, { method: "PATCH", body: { adminNote: noteValue.trim() || null } }),
                  "Note saved"
                );
                if (ok) setAdminNote(null);
              }}
            >
              Save note
            </button>
          </div>
        </div>
      </div>

      <Modal
        open={!!pending}
        onClose={() => setPending(null)}
        title={pending ? `${pending === "cancelled" ? "Cancel" : "Update"} order ${o.orderNumber}?` : ""}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setPending(null)}>
              Back
            </button>
            <button className={pending === "cancelled" ? "btn-danger" : "btn-primary"} disabled={busy} onClick={changeStatus}>
              {busy ? "Saving…" : pending ? STATUS_ACTION[pending] : ""}
            </button>
          </>
        }
      >
        {pending && (
          <div className="space-y-3 text-sm">
            <p>
              Status will change from <b>{ORDER_STATUS[o.status].label}</b> to <b>{ORDER_STATUS[pending].label}</b>.
            </p>
            {pending === "cancelled" && (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700">
                The items go back into stock.{o.paymentStatus === "paid" ? " The payment will be marked as refunded — remember to return the money." : ""}
              </p>
            )}
            {pending === "delivered" && o.paymentMethod === "cod" && o.paymentStatus === "unpaid" && (
              <p className="rounded-lg bg-emerald-50 px-3 py-2 text-emerald-800">Cash on Delivery — payment will be marked as paid.</p>
            )}
            <label className="block">
              <span className="label">Note (optional, saved in history)</span>
              <input className="input" value={note} onChange={(e) => setNote(e.target.value)} placeholder={pending === "cancelled" ? "Reason for cancelling" : "e.g. Sent with Ravi"} />
            </label>
          </div>
        )}
      </Modal>
      <Toast message={toast} onDone={() => setToast("")} />
    </div>
  );
}
