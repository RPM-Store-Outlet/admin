"use client";

import Link from "next/link";
import ProductForm from "@/components/ProductForm";
import { PageHeader } from "@/components/ui";

export default function NewProductPage() {
  return (
    <div>
      <Link href="/products" className="mb-3 inline-block text-sm text-gray-500 hover:text-gray-900">
        ← All products
      </Link>
      <PageHeader title="Add product" subtitle="It goes live on the website as soon as you save" />
      <ProductForm />
    </div>
  );
}
