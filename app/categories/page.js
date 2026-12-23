"use client";

import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { slugify } from "@/lib/format";
import { Empty, ErrorBox, Field, Modal, PageHeader, Spinner, Thumb, Toast, Toggle } from "@/components/ui";
import ImageUpload from "@/components/ImageUpload";

const blank = { name: "", slug: "", icon: "", image: "", description: "", sortOrder: "0", isActive: true };

export default function CategoriesPage() {
  const { data, error, loading, reload } = useApi("/admin/categories");
  const [editing, setEditing] = useState(null); // null | "new" | category
  const [f, setF] = useState(blank);
  const [slugTouched, setSlugTouched] = useState(false);
  const [formError, setFormError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [toast, setToast] = useState("");
  const [deleting, setDeleting] = useState(null);

  const open = (c) => {
    setEditing(c || "new");
    setSlugTouched(!!c);
    setFormError("");
    setF(
      c
        ? { name: c.name, slug: c.slug, icon: c.icon || "", image: c.image || "", description: c.description || "", sortOrder: String(c.sortOrder ?? 0), isActive: c.isActive }
        : { ...blank, sortOrder: String((data?.items.length || 0) + 1) }
    );
  };
  const set = (k) => (e) => setF((s) => ({ ...s, [k]: e.target.value }));

  async function save(e) {
    e.preventDefault();
    if (!f.name.trim() || !f.slug.trim()) return setFormError("Name and slug are required.");
    const body = {
      name: f.name.trim(),
      slug: f.slug.trim(),
      icon: f.icon.trim() || null,
      image: f.image.trim() || null,
      description: f.description.trim() || null,
      sortOrder: Math.round(Number(f.sortOrder) || 0),
      isActive: f.isActive,
    };
    setBusy(true);
    setFormError("");
    try {
      if (editing === "new") await api("/admin/categories", { method: "POST", body });
      else await api(`/admin/categories/${editing.id}`, { method: "PATCH", body });
      setEditing(null);
      setToast(editing === "new" ? "Category added" : "Category saved");
      reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function toggle(c) {
    try {
      await api(`/admin/categories/${c.id}`, { method: "PATCH", body: { isActive: !c.isActive } });
      setToast(c.isActive ? "Category hidden from the website" : "Category is live");
      reload();
    } catch (err) {
      setToast(err.message);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await api(`/admin/categories/${deleting.id}`, { method: "DELETE" });
      setDeleting(null);
      setToast("Category deleted");
      reload();
    } catch (err) {
      setDeleting((d) => ({ ...d, error: err.message }));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader
        title="Categories"
        subtitle="The sports shown in the website menu"
        actions={
          <button className="btn-primary" onClick={() => open(null)}>
            + Add category
          </button>
        }
      />
      <ErrorBox error={error} onRetry={reload} />

      {loading && !data ? (
        <Spinner />
      ) : !data?.items.length ? (
        <div className="card">
          <Empty icon="🗂️" title="No categories yet" text="Add a category like Cricket or Football first, then add products to it." />
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {data.items.map((c) => (
            <div key={c.id} className={`card flex flex-col p-4 ${c.isActive ? "" : "opacity-60"}`}>
              <div className="flex items-start gap-3">
                <Thumb src={c.image} icon={c.icon} size={56} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold">
                    {c.icon} {c.name}
                  </p>
                  <p className="font-mono text-xs text-gray-500">/{c.slug}</p>
                  <Link href={`/products?category=${c.slug}`} className="mt-1 inline-block text-xs font-semibold text-brand-red">
                    {c.productCount} product{c.productCount === 1 ? "" : "s"} →
                  </Link>
                </div>
                <span className="text-xs text-gray-400">#{c.sortOrder}</span>
              </div>
              {c.description && <p className="mt-3 line-clamp-2 text-sm text-gray-600">{c.description}</p>}
              <div className="mt-auto flex flex-wrap gap-2 pt-4">
                <button className="btn-secondary btn-sm" onClick={() => open(c)}>
                  Edit
                </button>
                <button className="btn-secondary btn-sm" onClick={() => toggle(c)}>
                  {c.isActive ? "Hide" : "Show"}
                </button>
                <button className="btn-danger btn-sm ml-auto" onClick={() => setDeleting(c)}>
                  Delete
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <Modal
        open={!!editing}
        onClose={() => setEditing(null)}
        title={editing === "new" ? "Add category" : "Edit category"}
        footer={
          <>
            <button className="btn-secondary" onClick={() => setEditing(null)}>
              Cancel
            </button>
            <button className="btn-primary" form="category-form" disabled={busy || uploading}>
              {busy ? "Saving…" : uploading ? "Uploading image…" : "Save"}
            </button>
          </>
        }
      >
        <form id="category-form" onSubmit={save} className="space-y-4" noValidate>
          {formError && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{formError}</p>}
          <div className="grid grid-cols-[1fr_5rem] gap-3">
            <Field label="Name">
              <input
                className="input"
                value={f.name}
                autoFocus
                onChange={(e) => {
                  const name = e.target.value;
                  setF((s) => ({ ...s, name, slug: slugTouched ? s.slug : slugify(name) }));
                }}
                placeholder="Table Tennis"
              />
            </Field>
            <Field label="Icon">
              <input className="input text-center" value={f.icon} onChange={set("icon")} maxLength={16} placeholder="🏓" />
            </Field>
          </div>
          <div className="grid grid-cols-[1fr_6rem] gap-3">
            <Field label="Slug (web address)">
              <input
                className="input font-mono"
                value={f.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setF((s) => ({ ...s, slug: e.target.value.toLowerCase().replace(/\s+/g, "-") }));
                }}
              />
            </Field>
            <Field label="Order">
              <input className="input" type="number" value={f.sortOrder} onChange={set("sortOrder")} />
            </Field>
          </div>
          <Field label="Upload photo">
            <div className="flex items-center gap-3">
              <Thumb src={f.image} icon={f.icon} size={64} />
              <div className="min-w-0 flex-1">
                <ImageUpload value={f.image} onChange={(image) => setF((s) => ({ ...s, image }))} onUploading={setUploading} disabled={busy} />
              </div>
            </div>
          </Field>
          <Field label="Or use a photo URL" hint="Also used for products that have no photo of their own">
            <input className="input" value={f.image} onChange={set("image")} placeholder="https://…" />
          </Field>
          <Field label="Description">
            <textarea className="input" rows={2} value={f.description} onChange={set("description")} maxLength={1000} />
          </Field>
          <Toggle checked={f.isActive} onChange={(v) => setF((s) => ({ ...s, isActive: v }))} label="Show on website" />
        </form>
      </Modal>

      <Modal
        open={!!deleting}
        onClose={() => setDeleting(null)}
        title="Delete category?"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setDeleting(null)}>
              Keep it
            </button>
            <button className="btn-danger" disabled={busy} onClick={remove}>
              Delete
            </button>
          </>
        }
      >
        {deleting && (
          <div className="space-y-3 text-sm text-gray-600">
            <p>
              <b className="text-gray-900">{deleting.name}</b> will be deleted. Only empty categories can be deleted — use <b>Hide</b> to take a category with products off the website.
            </p>
            {deleting.error && <p className="rounded-lg bg-red-50 px-3 py-2 text-red-700">{deleting.error}</p>}
          </div>
        )}
      </Modal>
      <Toast message={toast} onDone={() => setToast("")} />
    </div>
  );
}
