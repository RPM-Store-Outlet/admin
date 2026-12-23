"use client";

import Link from "next/link";
import { Suspense, useState } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import { api, STORE_URL } from "@/lib/api";
import { useApi } from "@/lib/useApi";
import ProductForm from "@/components/ProductForm";
import { ErrorBox, Modal, PageHeader, Spinner, Toast } from "@/components/ui";

function EditProduct() {
  const { id } = useParams();
  const router = useRouter();
  const created = useSearchParams().get("created");
  const { data: p, setData, error, loading, reload } = useApi(`/admin/products/${id}`);
  const [toast, setToast] = useState(created ? "Product added" : "");
  const [confirm, setConfirm] = useState(false);
  const [busy, setBusy] = useState(false);
  const [delError, setDelError] = useState("");
  const [formKey, setFormKey] = useState(0);

  if (loading && !p) return <Spinner />;
  if (!p) return <ErrorBox error={error || "Product not found."} onRetry={reload} />;

  async function remove() {
    setBusy(true);
    setDelError("");
    try {
      const r = await api(`/admin/products/${p.id}`, { method: "DELETE" });
      if (r.deleted) router.replace("/products");
      else {
        setConfirm(false);
        setData({ ...p, isActive: false });
        setFormKey((k) => k + 1);
        setToast("This product has orders, so it was hidden instead of deleted");
      }
    } catch (err) {
      setDelError(err.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <Link href="/products" className="mb-3 inline-block text-sm text-gray-500 hover:text-gray-900">
        ← All products
      </Link>
      <PageHeader
        title={p.name}
        subtitle={`${p.categoryName} · ID ${p.id}`}
        actions={
          <>
            {p.isActive && (
              <a href={`${STORE_URL}/products/${p.slug}`} target="_blank" rel="noopener noreferrer" className="btn-secondary">
                View on website ↗
              </a>
            )}
            <button className="btn-danger" onClick={() => setConfirm(true)}>
              Delete
            </button>
          </>
        }
      />
      <ProductForm
        key={formKey}
        product={p}
        onSaved={(saved) => {
          setData(saved);
          setFormKey((k) => k + 1);
          setToast("Changes saved");
        }}
      />

      <Modal
        open={confirm}
        onClose={() => setConfirm(false)}
        title="Delete this product?"
        footer={
          <>
            <button className="btn-secondary" onClick={() => setConfirm(false)}>
              Keep it
            </button>
            <button className="btn-danger" disabled={busy} onClick={remove}>
              {busy ? "Deleting…" : "Delete"}
            </button>
          </>
        }
      >
        <p className="text-sm text-gray-600">
          <b className="text-gray-900">{p.name}</b> will be removed permanently. If customers have already ordered it, it will be hidden instead so their order history stays correct.
        </p>
        {delError && <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-700">{delError}</p>}
      </Modal>
      <Toast message={toast} onDone={() => setToast("")} />
    </div>
  );
}

export default function EditProductPage() {
  return (
    <Suspense fallback={<Spinner />}>
      <EditProduct />
    </Suspense>
  );
}
