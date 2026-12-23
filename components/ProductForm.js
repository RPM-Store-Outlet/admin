"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { api } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import { money, slugify } from "@/lib/format";
import { ErrorBox, Field, Spinner, Toggle } from "./ui";
import ImageUpload from "./ImageUpload";

const BADGES = ["Bestseller", "New", "Value Pick", "Hot Deal", "Limited", "Kids", "Set"];

function toForm(p) {
  return {
    name: p?.name || "",
    slug: p?.slug || "",
    categoryId: p?.categoryId ? String(p.categoryId) : "",
    price: p?.price != null ? String(p.price) : "",
    mrp: p?.mrp != null ? String(p.mrp) : "",
    stock: p?.stock != null ? String(p.stock) : "10",
    image: p?.ownImage || "",
    icon: p?.icon || "",
    badge: p?.badge || "",
    short: p?.short || "",
    description: p?.description || "",
    specs: p?.specs?.length ? [...p.specs] : [""],
    rating: p?.rating != null ? String(p.rating) : "0",
    reviews: p?.reviews != null ? String(p.reviews) : "0",
    isActive: p ? p.isActive : true,
  };
}

const toInt = (v) => (v === "" || v == null ? null : Math.round(Number(v)));

// Used by both "Add product" and "Edit product".
export default function ProductForm({ product, onSaved }) {
  const router = useRouter();
  const isNew = !product;
  const { data: cats, loading: catsLoading } = useApi("/admin/categories");
  const [f, setF] = useState(() => toForm(product));
  const [slugTouched, setSlugTouched] = useState(!isNew);
  const [errors, setErrors] = useState({});
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(false);

  const set = (key) => (e) => setF((s) => ({ ...s, [key]: e?.target ? e.target.value : e }));
  const category = cats?.items.find((c) => String(c.id) === f.categoryId);
  const preview = f.image.trim() || category?.image || "";
  const price = Number(f.price) || 0;
  const mrp = Number(f.mrp) || 0;
  const off = mrp > price && price > 0 ? Math.round(((mrp - price) / mrp) * 100) : 0;

  function validate() {
    const e = {};
    if (!f.name.trim()) e.name = "Enter the product name";
    if (!f.slug.trim()) e.slug = "Enter a slug";
    if (!f.categoryId) e.categoryId = "Pick a category";
    if (f.price === "" || Number(f.price) < 0) e.price = "Enter the selling price";
    if (f.mrp !== "" && Number(f.mrp) < Number(f.price)) e.mrp = "MRP can't be lower than price";
    if (f.stock === "" || Number(f.stock) < 0) e.stock = "Stock can't be negative";
    const r = Number(f.rating);
    if (Number.isNaN(r) || r < 0 || r > 5) e.rating = "Between 0 and 5";
    return e;
  }

  async function submit(ev) {
    ev.preventDefault();
    setError("");
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length) return setError("Please fix the highlighted fields.");

    const body = {
      name: f.name.trim(),
      slug: f.slug.trim(),
      categoryId: Number(f.categoryId),
      price: toInt(f.price),
      mrp: toInt(f.mrp),
      stock: toInt(f.stock),
      image: f.image.trim() || null,
      icon: f.icon.trim() || null,
      badge: f.badge.trim() || null,
      short: f.short.trim() || null,
      description: f.description.trim() || null,
      specs: f.specs.map((s) => s.trim()).filter(Boolean),
      rating: Math.round(Number(f.rating) * 10) / 10,
      reviews: toInt(f.reviews) || 0,
      isActive: f.isActive,
    };

    setBusy(true);
    try {
      const saved = isNew
        ? await api("/admin/products", { method: "POST", body })
        : await api(`/admin/products/${product.id}`, { method: "PATCH", body });
      if (isNew) router.replace(`/products/${saved.id}?created=1`);
      else onSaved?.(saved);
    } catch (err) {
      setError(err.message);
      if (err.fields) setErrors(err.fields);
    } finally {
      setBusy(false);
    }
  }

  if (catsLoading && !cats) return <Spinner />;

  return (
    <form onSubmit={submit} noValidate className="grid gap-6 lg:grid-cols-3">
      <div className="min-w-0 space-y-6 lg:col-span-2">
        <ErrorBox error={error} />

        <section className="card space-y-4 p-5">
          <h2 className="font-bold">Basic details</h2>
          <Field label="Product name" error={errors.name}>
            <input
              className="input"
              value={f.name}
              onChange={(e) => {
                const name = e.target.value;
                setF((s) => ({ ...s, name, slug: slugTouched ? s.slug : slugify(name) }));
              }}
              placeholder="e.g. SS Ton Players Edition English Willow Bat"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Category" error={errors.categoryId}>
              <select className="input" value={f.categoryId} onChange={set("categoryId")}>
                <option value="">Choose…</option>
                {cats?.items.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.icon} {c.name}
                    {c.isActive ? "" : " (hidden)"}
                  </option>
                ))}
              </select>
            </Field>
            <Field label="Web address (slug)" error={errors.slug} hint={`/products/${f.slug || "…"}`}>
              <input
                className="input font-mono"
                value={f.slug}
                onChange={(e) => {
                  setSlugTouched(true);
                  setF((s) => ({ ...s, slug: e.target.value.toLowerCase().replace(/\s+/g, "-") }));
                }}
              />
            </Field>
          </div>
          <Field label="Short line (shows on product cards)">
            <input className="input" value={f.short} onChange={set("short")} maxLength={500} placeholder="e.g. Grade 1 English willow, ready to play" />
          </Field>
          <Field label="Description">
            <textarea className="input" rows={5} value={f.description} onChange={set("description")} maxLength={5000} />
          </Field>
        </section>

        <section className="card space-y-4 p-5">
          <h2 className="font-bold">Price & stock</h2>
          <div className="grid gap-4 sm:grid-cols-3">
            <Field label="Selling price (₹)" error={errors.price}>
              <input className="input" type="number" inputMode="numeric" min="0" value={f.price} onChange={set("price")} />
            </Field>
            <Field label="MRP (₹, optional)" error={errors.mrp} hint={off ? `${off}% off shown on website` : "Leave empty for no discount"}>
              <input className="input" type="number" inputMode="numeric" min="0" value={f.mrp} onChange={set("mrp")} />
            </Field>
            <Field label="Stock" error={errors.stock}>
              <input className="input" type="number" inputMode="numeric" min="0" value={f.stock} onChange={set("stock")} />
            </Field>
          </div>
        </section>

        <section className="card space-y-3 p-5">
          <div className="flex items-center justify-between">
            <h2 className="font-bold">Specifications</h2>
            <button type="button" className="btn-secondary btn-sm" onClick={() => setF((s) => ({ ...s, specs: [...s.specs, ""] }))} disabled={f.specs.length >= 30}>
              + Add line
            </button>
          </div>
          {f.specs.map((spec, i) => (
            <div key={i} className="flex gap-2">
              <input
                className="input"
                value={spec}
                maxLength={200}
                placeholder="e.g. Weight: 1150–1200 g"
                onChange={(e) => setF((s) => ({ ...s, specs: s.specs.map((x, j) => (j === i ? e.target.value : x)) }))}
              />
              <button
                type="button"
                className="btn-secondary px-3"
                aria-label="Remove line"
                onClick={() => setF((s) => ({ ...s, specs: s.specs.length > 1 ? s.specs.filter((_, j) => j !== i) : [""] }))}
              >
                ✕
              </button>
            </div>
          ))}
        </section>
      </div>

      <div className="flex min-w-0 flex-col gap-6">
        <section className="card space-y-4 p-5">
          <h2 className="font-bold">Photo</h2>
          <div className="flex aspect-square items-center justify-center overflow-hidden rounded-lg bg-gray-100">
            {preview ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={preview} alt="" className="h-full w-full object-cover" />
            ) : (
              <span className="text-5xl">{f.icon || "📦"}</span>
            )}
          </div>
          <Field label="Upload image">
            <ImageUpload value={f.image} onChange={(image) => setF((s) => ({ ...s, image }))} onUploading={setUploading} disabled={busy} />
          </Field>
          <Field label="Or use an image URL" hint={!f.image && category ? "Empty = uses the category photo" : "Paste a link to the photo"}>
            <input className="input" value={f.image} onChange={set("image")} placeholder="https://…" />
          </Field>
          <Field label="Emoji icon (optional)">
            <input className="input" value={f.icon} onChange={set("icon")} maxLength={16} placeholder="🏏" />
          </Field>
        </section>

        <section className="card space-y-4 p-5">
          <h2 className="font-bold">On the website</h2>
          <Toggle checked={f.isActive} onChange={(v) => setF((s) => ({ ...s, isActive: v }))} label={f.isActive ? "Live" : "Hidden"} description="Hidden products don't show on the website." />
          <Field label="Badge (optional)" hint="Small label on the photo, e.g. Bestseller">
            <input className="input" list="badge-options" value={f.badge} onChange={set("badge")} maxLength={40} />
            <datalist id="badge-options">
              {BADGES.filter(Boolean).map((b) => (
                <option key={b} value={b} />
              ))}
            </datalist>
          </Field>
          <div className="grid grid-cols-2 gap-3">
            <Field label="Rating" error={errors.rating}>
              <input className="input" type="number" step="0.1" min="0" max="5" value={f.rating} onChange={set("rating")} />
            </Field>
            <Field label="Reviews">
              <input className="input" type="number" min="0" value={f.reviews} onChange={set("reviews")} />
            </Field>
          </div>
        </section>

        <div className="card order-last flex flex-col gap-2 p-4 lg:order-first">
          {price > 0 && (
            <p className="text-center text-sm text-gray-600">
              Customers pay <b className="text-gray-900">{money(price)}</b>
            </p>
          )}
          <button type="submit" className="btn-primary w-full py-2.5" disabled={busy || uploading}>
            {busy ? "Saving…" : uploading ? "Uploading image…" : isNew ? "Add product" : "Save changes"}
          </button>
        </div>
      </div>
    </form>
  );
}
