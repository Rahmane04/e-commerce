"use client";

import { ReactNode, useEffect, useState } from "react";
import { useForm, useFieldArray } from "react-hook-form";
import { toast } from "sonner";
import { Product, ProductVariant, ProductImage } from "@/domain/product/product";
import { productRepository } from "@/infrastructure/repositories/api-product-repository";
import { uploadProductImage } from "@/infrastructure/http/upload-image";
import { compressImage } from "@/infrastructure/image/compress-image";
import { Category } from "@/domain/product/category";
import { Plus, Trash2, AlertCircle, Upload, Loader2, Camera } from "lucide-react";
import { cn } from "@/lib/utils";

type FormValues = {
  name: string;
  slug: string;
  description: string;
  categorySlug: string;
  subcategorySlug: string;
  priceCents: number;
  compareAtPriceCents: number | "";
  stock: number;
  featured: boolean;
  isNew: boolean;
  images: { url: string; alt: string }[];
  variants: { id: string; label: string; value: string; stock: number }[];
};

interface ProductFormProps {
  defaultValues?: Partial<Product>;
  onSubmit: (data: Omit<Product, "id" | "createdAt">) => Promise<void>;
  saving: boolean;
  submitLabel: ReactNode;
}

const ACCEPTED_IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_IMAGE_SIZE = 5 * 1024 * 1024; // 5 Mo, comme la validation côté Laravel

/** Validation react-hook-form : refuse un champ vide ou composé uniquement d'espaces. */
const requiredText = (message: string) => (value: string) => value.trim() !== "" || message;

function FieldError({ message }: { message?: string }) {
  if (!message) return null;
  return (
    <p className="mt-1 flex items-center gap-1 text-xs text-red-600" role="alert">
      <AlertCircle className="h-3 w-3" />
      {message}
    </p>
  );
}

export function ProductForm({
  defaultValues,
  onSubmit,
  saving,
  submitLabel,
}: ProductFormProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [uploadingIndex, setUploadingIndex] = useState<number | null>(null);

  useEffect(() => {
    productRepository.findCategories().then(setCategories);
  }, []);

  const {
    register,
    handleSubmit,
    control,
    watch,
    setValue,
    formState: { errors },
  } = useForm<FormValues>({
    defaultValues: {
      name: defaultValues?.name ?? "",
      slug: defaultValues?.slug ?? "",
      description: defaultValues?.description ?? "",
      categorySlug: defaultValues?.categorySlug ?? "",
      subcategorySlug: defaultValues?.subcategorySlug ?? "",
      priceCents: defaultValues?.priceCents ? defaultValues.priceCents / 100 : 0,
      compareAtPriceCents: defaultValues?.compareAtPriceCents
        ? defaultValues.compareAtPriceCents / 100
        : "",
      stock: defaultValues?.stock ?? 0,
      featured: defaultValues?.featured ?? false,
      isNew: defaultValues?.isNew ?? false,
      images: defaultValues?.images ?? [{ url: "", alt: "" }],
      variants: defaultValues?.variants?.map((v) => ({
        id: v.id,
        label: v.label,
        value: v.value,
        stock: v.stock ?? 0,
      })) ?? [],
    },
  });

  const { fields: imageFields, append: addImage, remove: removeImage } = useFieldArray({
    control,
    name: "images",
  });
  const { fields: variantFields, append: addVariant, remove: removeVariant } = useFieldArray({
    control,
    name: "variants",
  });

  const selectedCategory = watch("categorySlug");
  const selectedCat = categories.find((c) => c.slug === selectedCategory);
  const watchedImages = watch("images");
    const watchedVariants = watch("variants");
  const hasVariants = variantFields.length > 0;
  const variantsStockSum = (watchedVariants ?? []).reduce(
    (sum, v) => sum + (Number(v?.stock) || 0),
    0,
  );

  // Avec des variantes, le stock du produit est la somme de leurs stocks (règle du backend).
  useEffect(() => {
    if (hasVariants) setValue("stock", variantsStockSum);
  }, [hasVariants, variantsStockSum, setValue]);

  const handleFileChange = async (index: number, original: File | undefined) => {
    if (!original) return;

    setUploadingIndex(index);
    try {
      // Réduite d'abord (photo d'appareil = plusieurs Mo), validée ensuite sur le fichier réellement envoyé.
      const file = await compressImage(original);
      if (!ACCEPTED_IMAGE_TYPES.includes(file.type)) {
        toast.error("Format non pris en charge (JPG, PNG ou WebP uniquement).");
        return;
      }
      if (file.size > MAX_IMAGE_SIZE) {
        toast.error("Photo trop lourde (5 Mo maximum).");
        return;
      }
      const url = await uploadProductImage(file);
      setValue(`images.${index}.url`, url, { shouldDirty: true });
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "L'envoi de la photo a échoué.");
    } finally {
      setUploadingIndex(null);
    }
  };

  const handleFormSubmit = async (values: FormValues) => {
    // Garde-fou : un produit sans photo ne pourrait pas être publié côté Laravel.
    const images = values.images.filter((img) => img.url.trim()) as ProductImage[];
    if (images.length === 0) {
      toast.error("Ajoutez au moins une photo avant d'enregistrer le produit.");
      return;
    }

    const data: Omit<Product, "id" | "createdAt"> = {
      name: values.name,
      slug: values.slug || values.name.toLowerCase().replace(/\s+/g, "-").replace(/[^a-z0-9-]/g, ""),
      description: values.description,
      categorySlug: values.categorySlug,
      subcategorySlug: values.subcategorySlug || undefined,
      priceCents: Math.round(Number(values.priceCents) * 100),
      compareAtPriceCents: values.compareAtPriceCents
        ? Math.round(Number(values.compareAtPriceCents) * 100)
        : undefined,
      stock: Number(values.stock),
      featured: values.featured,
      isNew: values.isNew,
      images,
      variants: values.variants.map((v): ProductVariant => ({
        id: v.id, // vide pour une nouvelle variante : le serveur la créera
        label: v.label,
        value: v.value,
        stock: Number(v.stock),
      })),
    };
    return onSubmit(data);
  };

  const inputClass = "w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-base sm:text-sm focus:border-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-100";
  const labelClass = "block text-sm font-medium text-slate-700";

  return (
    <form onSubmit={handleSubmit(handleFormSubmit)} noValidate>
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Colonne principale */}
        <div className="flex flex-col gap-5 lg:col-span-2">
          {/* Infos de base */}
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="mb-4 text-sm font-semibold text-slate-700">
              Informations de base
            </h2>
            <div className="flex flex-col gap-4">
              <div>
                <label htmlFor="pf-name" className={labelClass}>
                  Nom <span className="text-red-500">*</span>
                </label>
                <input
                  id="pf-name"
                  type="text"
                  {...register("name", { required: "Le nom est obligatoire" })}
                  className={cn(inputClass, "mt-1", errors.name && "border-red-300")}
                  placeholder="Ex : Robe wax manches longues"
                  aria-invalid={!!errors.name}
                />
                <FieldError message={errors.name?.message} />
              </div>

              <div>
                <label htmlFor="pf-slug" className={labelClass}>
                  Slug (URL)
                </label>
                <input
                  id="pf-slug"
                  type="text"
                  {...register("slug")}
                  className={cn(inputClass, "mt-1")}
                  placeholder="généré automatiquement si vide"
                />
              </div>

              <div>
                <label htmlFor="pf-description" className={labelClass}>
                  Description <span className="text-red-500">*</span>
                </label>
                <textarea
                  id="pf-description"
                  rows={4}
                  {...register("description", { required: "La description est obligatoire" })}
                  className={cn(inputClass, "mt-1 resize-none", errors.description && "border-red-300")}
                  placeholder="Décrivez le produit…"
                  aria-invalid={!!errors.description}
                />
                <FieldError message={errors.description?.message} />
              </div>
            </div>
          </section>

          {/* Images */}
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-700">Images</h2>
              <button
                type="button"
                onClick={() => addImage({ url: "", alt: "" })}
                className="flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                <Plus className="h-3.5 w-3.5" />
                Ajouter
              </button>
            </div>
            <div className="flex flex-col gap-3">
              {imageFields.map((field, i) => {
                const currentUrl = watchedImages?.[i]?.url ?? "";
                const currentAlt = watchedImages?.[i]?.alt ?? "";
                const isUploading = uploadingIndex === i;

                return (
                  <div key={field.id} className="flex gap-3 rounded-lg border border-slate-100 p-3">
                    {/* Aperçu */}
                    <div className="flex h-24 w-20 flex-shrink-0 items-center justify-center overflow-hidden rounded-md bg-slate-100">
                      {currentUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img
                          src={currentUrl}
                          alt={currentAlt || "Aperçu de la photo"}
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span className="px-1 text-center text-[10px] text-slate-400">
                          Aucune photo
                        </span>
                      )}
                    </div>

                    <div className="flex min-w-0 flex-1 flex-col gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        {/* Appareil photo — téléphone uniquement (capture ouvre directement la caméra arrière) */}
                        <label
                          className={cn(
                            "inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-2.5 text-xs font-medium text-white focus-within:ring-2 focus-within:ring-slate-300 sm:hidden",
                            isUploading && "pointer-events-none opacity-50",
                          )}
                        >
                          <Camera className="h-4 w-4" />
                          Prendre une photo
                          <input
                            type="file"
                            accept="image/*"
                            capture="environment"
                            className="sr-only"
                            disabled={isUploading}
                            onChange={(e) => {
                              handleFileChange(i, e.target.files?.[0]);
                              e.target.value = "";
                            }}
                          />
                        </label>
                        <label
                          className={cn(
                            "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 focus-within:ring-2 focus-within:ring-slate-300 sm:py-1.5",
                            isUploading && "pointer-events-none opacity-50",
                          )}
                        >
                          {isUploading ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Upload className="h-3.5 w-3.5" />
                          )}
                          {isUploading ? (
                            "Envoi…"
                          ) : (
                            <>
                              <span className="sm:hidden">Galerie</span>
                              <span className="hidden sm:inline">
                                {currentUrl ? "Remplacer la photo" : "Choisir une photo"}
                              </span>
                            </>
                          )}
                          <input
                            type="file"
                            accept="image/*"
                            className="sr-only"
                            disabled={isUploading}
                            onChange={(e) => {
                              handleFileChange(i, e.target.files?.[0]);
                              e.target.value = "";
                            }}
                          />
                        </label>
                        <span className="hidden text-[11px] text-slate-400 sm:inline">
                          JPG, PNG ou WebP · réduite automatiquement
                        </span>
                      </div>

                      <input
                        type="text"
                        {...register(`images.${i}.url`)}
                        className={inputClass}
                        placeholder="…ou collez l'adresse d'une image (https://…)"
                        aria-label="Adresse de l'image"
                      />
                      <input
                        type="text"
                        {...register(`images.${i}.alt`)}
                        className={inputClass}
                        placeholder="Texte alternatif"
                        aria-label="Texte alternatif de l'image"
                      />
                    </div>

                    {imageFields.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeImage(i)}
                        className="self-start rounded p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                        aria-label="Supprimer cette image"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                );
              })}
            </div>
          </section>

          {/* Variantes */}
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-sm font-semibold text-slate-700">
                Variantes (taille, couleur…)
              </h2>
              <button
                type="button"
                onClick={() => addVariant({ id: "", label: "Taille", value: "", stock: 0 })}
                className="flex items-center gap-1 text-xs font-medium text-slate-600 hover:text-slate-900"
              >
                <Plus className="h-3.5 w-3.5" />
                Ajouter une variante
              </button>
            </div>
            {variantFields.length === 0 ? (
              <p className="text-xs text-slate-400">Aucune variante — stock global uniquement.</p>
            ) : (
              <div className="flex flex-col gap-2">
                <div className="grid grid-cols-[1fr_1fr_4.5rem_2.5rem] gap-2 text-xs font-medium text-slate-500">
                  <span>Type</span>
                  <span>Valeur</span>
                  <span>Stock</span>
                  <span />
                </div>
                {variantFields.map((field, i) => (
                  <div key={field.id} className="grid grid-cols-[1fr_1fr_4.5rem_2.5rem] items-start gap-2">
                    <div>
                      <input
                        type="text"
                        {...register(`variants.${i}.label`, { validate: requiredText("Type requis") })}
                        className={cn(inputClass)}
                        placeholder="Taille"
                        aria-invalid={!!errors.variants?.[i]?.label}
                      />
                      <FieldError message={errors.variants?.[i]?.label?.message} />
                    </div>
                    <div>
                      <input
                        type="text"
                        {...register(`variants.${i}.value`, { validate: requiredText("Valeur requise") })}
                        className={cn(inputClass)}
                        placeholder="M"
                        aria-invalid={!!errors.variants?.[i]?.value}
                      />
                      <FieldError message={errors.variants?.[i]?.value?.message} />
                    </div>
                    <input
                      type="number"
                      inputMode="numeric"
                      min={0}
                      {...register(`variants.${i}.stock`, { valueAsNumber: true })}
                      className={cn(inputClass)}
                      placeholder="0"
                    />
                    <button
                      type="button"
                      onClick={() => removeVariant(i)}
                      className="rounded p-2.5 text-slate-400 hover:bg-red-50 hover:text-red-600 md:p-1.5"
                      aria-label="Supprimer cette variante"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Colonne latérale */}
        <div className="flex flex-col gap-5">
          {/* Organisation */}
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="mb-4 text-sm font-semibold text-slate-700">Organisation</h2>
            <div className="flex flex-col gap-4">
              <div>
                <label htmlFor="pf-category" className={labelClass}>
                  Catégorie <span className="text-red-500">*</span>
                </label>
                <select
                  id="pf-category"
                  {...register("categorySlug", { required: "La catégorie est obligatoire" })}
                  className={cn(inputClass, "mt-1", errors.categorySlug && "border-red-300")}
                  aria-invalid={!!errors.categorySlug}
                >
                  <option value="">Choisir…</option>
                  {categories.map((c) => (
                    <option key={c.slug} value={c.slug}>{c.name}</option>
                  ))}
                </select>
                <FieldError message={errors.categorySlug?.message} />
              </div>

              {selectedCat?.subcategories && selectedCat.subcategories.length > 0 && (
                <div>
                  <label htmlFor="pf-subcategory" className={labelClass}>
                    Sous-catégorie
                  </label>
                  <select
                    id="pf-subcategory"
                    {...register("subcategorySlug")}
                    className={cn(inputClass, "mt-1")}
                  >
                    <option value="">Aucune</option>
                    {selectedCat.subcategories.map((s) => (
                      <option key={s.slug} value={s.slug}>{s.name}</option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          </section>

          {/* Prix */}
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="mb-4 text-sm font-semibold text-slate-700">Prix</h2>
            <div className="flex flex-col gap-4">
              <div>
                <label htmlFor="pf-price" className={labelClass}>
                  Prix (FCFA) <span className="text-red-500">*</span>
                </label>
                <input
                  id="pf-price"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={100}
                  {...register("priceCents", {
                    required: "Le prix est obligatoire",
                    min: { value: 1, message: "Le prix doit être positif" },
                    valueAsNumber: true,
                  })}
                  className={cn(inputClass, "mt-1", errors.priceCents && "border-red-300")}
                  placeholder="25000"
                  aria-invalid={!!errors.priceCents}
                />
                <FieldError message={errors.priceCents?.message} />
              </div>
              <div>
                <label htmlFor="pf-compare-price" className={labelClass}>
                  Prix barré / avant promo (FCFA)
                </label>
                <input
                  id="pf-compare-price"
                  type="number"
                  inputMode="numeric"
                  min={0}
                  step={100}
                  {...register("compareAtPriceCents", { valueAsNumber: true })}
                  className={cn(inputClass, "mt-1")}
                  placeholder="Optionnel"
                />
              </div>
            </div>
          </section>

          {/* Stock */}
                    <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="mb-4 text-sm font-semibold text-slate-700">Stock global</h2>
            <div>
              <label htmlFor="pf-stock" className={labelClass}>
                Quantité {!hasVariants && <span className="text-red-500">*</span>}
              </label>
              <input
                id="pf-stock"
                type="number"
                inputMode="numeric"
                min={0}
                readOnly={hasVariants}
                {...register("stock", {
                  required: "Le stock est obligatoire",
                  min: { value: 0, message: "Le stock ne peut pas être négatif" },
                  valueAsNumber: true,
                })}
                className={cn(
                  inputClass,
                  "mt-1",
                  errors.stock && "border-red-300",
                  hasVariants && "cursor-not-allowed bg-slate-50 text-slate-500",
                )}
                placeholder="0"
                aria-invalid={!!errors.stock}
              />
              {hasVariants && (
                <p className="mt-1 text-xs text-slate-500">
                  Calculé automatiquement : somme du stock des variantes.
                </p>
              )}
              <FieldError message={errors.stock?.message} />
            </div>
          </section>

          {/* Options */}
          <section className="rounded-lg border border-slate-200 bg-white p-5">
            <h2 className="mb-4 text-sm font-semibold text-slate-700">Options</h2>
            <div className="flex flex-col gap-3">
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  {...register("featured")}
                  className="h-4 w-4 rounded border-slate-300 text-slate-900"
                />
                <span className="text-sm text-slate-700">Produit mis en avant</span>
              </label>
              <label className="flex cursor-pointer items-center gap-3">
                <input
                  type="checkbox"
                  {...register("isNew")}
                  className="h-4 w-4 rounded border-slate-300 text-slate-900"
                />
                <span className="text-sm text-slate-700">Marquer comme &quot;Nouveau&quot;</span>
              </label>
            </div>
          </section>

          {/* Bouton */}
          <button
            type="submit"
            disabled={saving || uploadingIndex !== null}
            className="w-full rounded-lg bg-slate-900 py-2.5 text-sm font-semibold text-white transition-colors hover:bg-slate-700 disabled:opacity-60"
          >
            {saving ? "Enregistrement…" : submitLabel}
          </button>
        </div>
      </div>
    </form>
  );
}
