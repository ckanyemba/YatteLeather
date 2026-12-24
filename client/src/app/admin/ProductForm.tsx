"use client";

import Image from "next/image";
import { useState } from "react";
import { api } from "@/lib/api";
import { CATEGORY_SLUGS as CATEGORIES } from "@/lib/categories";
import type { Product, ProductImage } from "@/lib/types";

export default function ProductForm({
  product,
  onDone,
  onCancel,
}: {
  product?: Product;
  onDone: () => void;
  onCancel: () => void;
}) {
  const [form, setForm] = useState({
    name: product?.name ?? "",
    description: product?.description ?? "",
    price: product?.price ?? 0,
    category: product?.category ?? CATEGORIES[0],
    sizes: product?.sizes.join(", ") ?? "",
    colors: product?.colors.join(", ") ?? "",
    stock: product?.stock ?? 0,
    featured: product?.featured ?? false,
  });
  const [images, setImages] = useState<ProductImage[]>(product?.images ?? []);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const set = <K extends keyof typeof form>(k: K, v: (typeof form)[K]) => setForm((f) => ({ ...f, [k]: v }));

  const upload = async (files: FileList | null) => {
    if (!files?.length) return;
    setUploading(true);
    setError("");
    try {
      const body = new FormData();
      Array.from(files).forEach((f) => body.append("images", f));
      const uploaded = await api<ProductImage[]>("/upload", { method: "POST", body });
      setImages((prev) => [...prev, ...uploaded]);
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setUploading(false);
    }
  };

  const save = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError("");
    try {
      const body = JSON.stringify({ ...form, price: Number(form.price), stock: Number(form.stock), images });
      if (product) await api(`/products/${product._id}`, { method: "PUT", body });
      else await api("/products", { method: "POST", body });
      onDone();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="max-w-2xl space-y-4">
      <h2 className="text-lg font-semibold">{product ? `Edit ${product.name}` : "New product"}</h2>

      <Field label="Name">
        <input className="input" required value={form.name} onChange={(e) => set("name", e.target.value)} />
      </Field>
      <Field label="Description">
        <textarea
          className="input min-h-28"
          value={form.description}
          onChange={(e) => set("description", e.target.value)}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-3">
        <Field label="Price">
          <input
            className="input"
            type="number"
            min={0}
            step="0.01"
            required
            value={form.price}
            onChange={(e) => set("price", Number(e.target.value))}
          />
        </Field>
        <Field label="Stock">
          <input
            className="input"
            type="number"
            min={0}
            value={form.stock}
            onChange={(e) => set("stock", Number(e.target.value))}
          />
        </Field>
        <Field label="Category">
          <select className="input" value={form.category} onChange={(e) => set("category", e.target.value)}>
            {CATEGORIES.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Sizes (comma-separated)">
          <input className="input" value={form.sizes} onChange={(e) => set("sizes", e.target.value)} />
        </Field>
        <Field label="Colours (comma-separated)">
          <input className="input" value={form.colors} onChange={(e) => set("colors", e.target.value)} />
        </Field>
      </div>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={form.featured} onChange={(e) => set("featured", e.target.checked)} />
        Featured on home page
      </label>

      <Field label="Images (new uploads go to Cloudinary; sample photos are from Unsplash)">
        <div className="flex flex-wrap gap-3">
          {images.map((img) => (
            <div key={img.publicId} className="relative h-28 w-20 overflow-hidden rounded bg-parchment">
              <Image src={img.url} alt="" fill sizes="80px" className="object-cover" />
              <button
                type="button"
                onClick={() => setImages((prev) => prev.filter((i) => i.publicId !== img.publicId))}
                className="absolute right-1 top-1 rounded-full bg-espresso/80 px-1.5 text-xs text-white"
                aria-label="Remove image"
              >
                ×
              </button>
            </div>
          ))}
          <label className="flex h-28 w-20 cursor-pointer items-center justify-center rounded border border-dashed border-espresso/25 text-xs text-espresso/70 hover:border-espresso">
            {uploading ? "Uploading…" : "+ Add"}
            <input
              type="file"
              accept="image/*"
              multiple
              hidden
              disabled={uploading}
              onChange={(e) => {
                upload(e.target.files);
                e.target.value = "";
              }}
            />
          </label>
        </div>
      </Field>

      {error && <p className="text-sm text-red-700">{error}</p>}
      <div className="flex gap-3">
        <button className="btn" disabled={saving || uploading}>
          {saving ? "Saving…" : "Save product"}
        </button>
        <button type="button" className="btn-outline" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1 block text-sm font-medium">{label}</span>
      {children}
    </label>
  );
}
