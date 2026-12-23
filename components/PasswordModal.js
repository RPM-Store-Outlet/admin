"use client";

import { useEffect, useState } from "react";
import { api } from "@/lib/api";
import { Field, Modal } from "./ui";

// Easy-to-read temporary password: no 0/O or 1/l mix-ups.
function makePassword() {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  const pick = () => chars[Math.floor(Math.random() * chars.length)];
  return `rpm-${Array.from({ length: 6 }, pick).join("")}`;
}

// Admin sets a new password for a customer (or another admin) who forgot theirs.
export function ResetPasswordModal({ open, onClose, user }) {
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  useEffect(() => {
    if (open) {
      setPassword(makePassword());
      setError("");
      setDone(false);
    }
  }, [open]);

  async function save() {
    if (password.trim().length < 6) return setError("Password must be at least 6 characters.");
    setBusy(true);
    setError("");
    try {
      await api(`/admin/users/${user.id}/password`, { method: "POST", body: { password: password.trim() } });
      setDone(true);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const message = `Hi ${user?.name?.split(" ")[0] || ""}, your RPM Sports Outlet password has been reset.\n\nMobile: ${user?.phone}\nNew password: ${password.trim()}\n\nPlease log in and change it from My Account.`;

  return (
    <Modal
      open={open}
      onClose={onClose}
      title={done ? "Password changed" : `Reset password for ${user?.name || ""}`}
      footer={
        done ? (
          <>
            <button className="btn-secondary" onClick={onClose}>
              Done
            </button>
            <a className="btn-primary" href={`https://wa.me/91${user?.phone}?text=${encodeURIComponent(message)}`} target="_blank" rel="noopener noreferrer">
              💬 Send on WhatsApp
            </a>
          </>
        ) : (
          <>
            <button className="btn-secondary" onClick={onClose}>
              Cancel
            </button>
            <button className="btn-primary" disabled={busy} onClick={save}>
              {busy ? "Saving…" : "Set new password"}
            </button>
          </>
        )
      }
    >
      {done ? (
        <div className="space-y-3 text-sm">
          <p className="text-gray-600">They can now log in with:</p>
          <div className="rounded-lg bg-gray-50 px-4 py-3 font-mono text-sm">
            <div>Mobile: {user?.phone}</div>
            <div>Password: {password.trim()}</div>
          </div>
          <p className="text-gray-500">Send it to them yourself — only do this after checking it's really them (e.g. they called from their registered number).</p>
        </div>
      ) : (
        <div className="space-y-3 text-sm">
          <p className="text-gray-600">Use this when someone has forgotten their password. Their old password stops working.</p>
          <Field label="New password" error={error}>
            <div className="flex gap-2">
              <input className="input font-mono" value={password} onChange={(e) => setPassword(e.target.value)} maxLength={100} />
              <button type="button" className="btn-secondary shrink-0" onClick={() => setPassword(makePassword())}>
                New
              </button>
            </div>
          </Field>
        </div>
      )}
    </Modal>
  );
}

// The logged-in admin changes their own password.
export function ChangeOwnPasswordModal({ open, onClose, onDone }) {
  const [f, setF] = useState({ current: "", next: "", confirm: "" });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (open) {
      setF({ current: "", next: "", confirm: "" });
      setError("");
    }
  }, [open]);

  async function save(e) {
    e.preventDefault();
    if (!f.current) return setError("Enter your current password.");
    if (f.next.length < 6) return setError("New password must be at least 6 characters.");
    if (f.next !== f.confirm) return setError("The new passwords don't match.");
    setBusy(true);
    setError("");
    try {
      await api("/auth/change-password", { method: "POST", body: { currentPassword: f.current, newPassword: f.next } });
      onDone?.();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Change your password"
      footer={
        <>
          <button className="btn-secondary" onClick={onClose}>
            Cancel
          </button>
          <button className="btn-primary" form="own-password-form" disabled={busy}>
            {busy ? "Saving…" : "Change password"}
          </button>
        </>
      }
    >
      <form id="own-password-form" onSubmit={save} className="space-y-3" noValidate>
        {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{error}</p>}
        <Field label="Current password">
          <input className="input" type="password" autoComplete="current-password" value={f.current} onChange={set("current")} autoFocus />
        </Field>
        <Field label="New password">
          <input className="input" type="password" autoComplete="new-password" value={f.next} onChange={set("next")} />
        </Field>
        <Field label="New password again">
          <input className="input" type="password" autoComplete="new-password" value={f.confirm} onChange={set("confirm")} />
        </Field>
      </form>
    </Modal>
  );
}
