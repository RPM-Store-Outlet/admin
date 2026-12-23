"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { money } from "@/lib/format";
import { ErrorBox, Field, PageHeader, Spinner, Toast, Toggle } from "@/components/ui";

const NUMBER_KEYS = ["freeShippingThreshold", "deliveryCharge"];

// Shows whether email is set up and lets the owner send a test email.
// It has its own button, separate from "Save settings".
function EmailTest({ orderEmail }) {
  const { data: status, reload } = useApi("/admin/email/status");
  const [to, setTo] = useState("");
  const [state, setState] = useState({ busy: false, ok: "", error: "" });

  async function send() {
    setState({ busy: true, ok: "", error: "" });
    try {
      const r = await api("/admin/email/test", { method: "POST", body: { to: to.trim() || undefined } });
      setState({ busy: false, ok: `Test email sent to ${r.to}. Check the inbox (and spam folder).`, error: "" });
    } catch (err) {
      setState({ busy: false, ok: "", error: err.message });
    }
  }

  if (!status) return null;
  return (
    <div className="space-y-3 rounded-lg border border-gray-200 bg-gray-50 p-4">
      {status.configured ? (
        <p className="text-sm">
          <span className="font-semibold text-emerald-700">● Email is set up{status.via ? ` (${status.via})` : ""}.</span> Emails are sent from{" "}
          <span className="font-mono">{status.from}</span>.
        </p>
      ) : (
        <p className="text-sm">
          <span className="font-semibold text-amber-700">● Email isn&apos;t set up yet.</span> Add <span className="font-mono">SMTP_USER</span> and{" "}
          <span className="font-mono">SMTP_PASS</span> to <span className="font-mono">backend/.env</span>, then restart the backend.{" "}
          <button type="button" onClick={reload} className="font-semibold underline">
            Check again
          </button>
        </p>
      )}
      {status.configured && (
        <div className="flex flex-col gap-2 sm:flex-row">
          <input
            className="input"
            type="email"
            value={to}
            onChange={(e) => setTo(e.target.value)}
            placeholder={`Send test to… (default: ${orderEmail || status.orderInbox || "you"})`}
          />
          <button type="button" className="btn-secondary shrink-0" onClick={send} disabled={state.busy}>
            {state.busy ? "Sending…" : "Send test email"}
          </button>
        </div>
      )}
      {state.ok && <p className="text-sm font-medium text-emerald-700">{state.ok}</p>}
      {state.error && <p className="text-sm text-red-700">{state.error}</p>}
    </div>
  );
}

function Section({ title, text, children }) {
  return (
    <section className="card grid gap-4 p-5 md:grid-cols-3 md:gap-8">
      <div>
        <h2 className="font-bold">{title}</h2>
        {text && <p className="mt-1 text-sm text-gray-500">{text}</p>}
      </div>
      <div className="space-y-4 md:col-span-2">{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  const { data, setData, error, loading, reload } = useApi("/admin/settings");
  const [f, setF] = useState(null);
  const [busy, setBusy] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [toast, setToast] = useState("");

  useEffect(() => {
    if (data) setF(Object.fromEntries(Object.entries(data).map(([k, v]) => [k, typeof v === "number" ? String(v) : v])));
  }, [data]);

  if (loading && !f) return <Spinner />;
  if (!f) return <ErrorBox error={error || "Couldn't load settings."} onRetry={reload} />;

  const text = (key) => ({ value: f[key] ?? "", onChange: (e) => setF((s) => ({ ...s, [key]: e.target.value })) });
  const flag = (key) => ({ checked: !!f[key], onChange: (v) => setF((s) => ({ ...s, [key]: v })) });

  // only send what changed
  const changes = {};
  for (const [k, v] of Object.entries(f)) {
    const value = NUMBER_KEYS.includes(k) ? Math.round(Number(v) || 0) : typeof v === "string" ? v.trim() : v;
    if (value !== data[k]) changes[k] = value;
  }
  const dirty = Object.keys(changes).length > 0;

  async function save(e) {
    e.preventDefault();
    setSaveError("");
    if (!f.codEnabled && !f.upiEnabled) return setSaveError("Keep at least one payment method on.");
    if (!f.homeDeliveryEnabled && !f.pickupEnabled) return setSaveError("Keep at least one delivery option on.");
    if (changes.whatsapp !== undefined) changes.whatsapp = changes.whatsapp.replace(/\D/g, "");
    setBusy(true);
    try {
      setData(await api("/admin/settings", { method: "PATCH", body: changes }));
      setToast("Settings saved — the website updates within a minute");
    } catch (err) {
      setSaveError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} noValidate>
      <PageHeader
        title="Settings"
        subtitle="Shop details, delivery and payments shown on the website"
        actions={
          <>
            {dirty && (
              <button type="button" className="btn-secondary" onClick={() => setData({ ...data })}>
                Undo changes
              </button>
            )}
            <button className="btn-primary" disabled={!dirty || busy}>
              {busy ? "Saving…" : "Save settings"}
            </button>
          </>
        }
      />
      <ErrorBox error={saveError} />

      <div className="space-y-6">
        <Section title="Shop" text="Name and tagline used across the website.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Shop name">
              <input className="input" {...text("storeName")} maxLength={120} />
            </Field>
            <Field label="Tagline">
              <input className="input" {...text("tagline")} maxLength={200} />
            </Field>
          </div>
          <Field label="Opening hours">
            <input className="input" {...text("hours")} maxLength={200} />
          </Field>
        </Section>

        <Section title="Contact" text="Shown in the footer, contact page and WhatsApp buttons.">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Phone (as shown)">
              <input className="input" {...text("phone")} maxLength={30} />
            </Field>
            <Field label="WhatsApp number" hint="Digits with country code, e.g. 919305420714">
              <input className="input font-mono" inputMode="numeric" {...text("whatsapp")} maxLength={18} />
            </Field>
          </div>
          <Field label="Email">
            <input className="input" type="email" {...text("email")} maxLength={255} />
          </Field>
          <Field label="Shop address">
            <textarea className="input" rows={2} {...text("address")} maxLength={500} />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Instagram link">
              <input className="input" {...text("instagram")} maxLength={500} />
            </Field>
            <Field label="Facebook link">
              <input className="input" {...text("facebook")} maxLength={500} />
            </Field>
          </div>
        </Section>

        <Section
          title="Delivery"
          text={`Orders of ${money(f.freeShippingThreshold)} or more get free delivery; smaller orders pay ${money(f.deliveryCharge)}.`}
        >
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Free delivery above (₹)">
              <input className="input" type="number" min="0" {...text("freeShippingThreshold")} />
            </Field>
            <Field label="Delivery charge (₹)">
              <input className="input" type="number" min="0" {...text("deliveryCharge")} />
            </Field>
          </div>
          <Toggle {...flag("homeDeliveryEnabled")} label="Home delivery" description="Customers can get orders delivered." />
          <Toggle {...flag("pickupEnabled")} label="Store pickup" description="Customers can collect from the shop for free." />
        </Section>

        <Section title="Payments" text="Which payment options customers see at checkout.">
          <Toggle {...flag("codEnabled")} label="Cash on Delivery" />
          <Toggle {...flag("upiEnabled")} label="UPI" description="Customers pay to the UPI ID below." />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="UPI ID">
              <input className="input font-mono" {...text("upiId")} maxLength={100} placeholder="shopname@upi" />
            </Field>
            <Field label="UPI name">
              <input className="input" {...text("upiName")} maxLength={120} />
            </Field>
          </div>
        </Section>

        <Section title="Email" text="Order confirmations and updates for customers, and a copy of every new order for you.">
          <Toggle {...flag("emailOrderAlerts")} label="Email me new orders" description="Also when a customer cancels." />
          <Field label="Send order emails to" hint="Leave empty to use the Gmail account that sends the emails">
            <input className="input" type="email" {...text("orderEmail")} maxLength={255} placeholder="owner@gmail.com" />
          </Field>
          <Toggle
            {...flag("emailCustomers")}
            label="Email customers"
            description="Welcome email, order confirmation and status updates — only for customers who gave an email."
          />
          <EmailTest orderEmail={f.orderEmail} />
        </Section>
      </div>
      <Toast message={toast} onDone={() => setToast("")} />
    </form>
  );
}
