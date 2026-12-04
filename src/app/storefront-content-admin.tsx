"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  ArrowDown,
  ArrowUp,
  Eye,
  EyeOff,
  ImagePlus,
  Plus,
  Save,
  Trash2,
} from "lucide-react";
import type { CatalogCategory, CatalogProduct } from "@/lib/catalog-db";
import type {
  StorefrontContentSection,
  StorefrontPageContent,
  StorefrontPromo,
  StorefrontSectionType,
} from "@/lib/storefront-content-types";
import { AdminImageUpload } from "./admin-image-upload";

type ApiResult = {
  content?: StorefrontPageContent | null;
  error?: string;
};

const SECTION_OPTIONS: { value: StorefrontSectionType; label: string }[] = [
  { value: "banner", label: "Promotional banner" },
  { value: "promotions", label: "Promotion cards" },
  { value: "categories", label: "Featured categories" },
  { value: "featured-products", label: "Featured products" },
  { value: "related-products", label: "Related products" },
];
type StorefrontPanel = "hero" | "promotions" | "categories" | "products";
const PANEL_SECTION_TYPES: Record<Exclude<StorefrontPanel, "hero">, StorefrontSectionType[]> = {
  promotions: ["banner", "promotions"],
  categories: ["categories"],
  products: ["featured-products", "related-products"],
};

function sectionTitle(type: StorefrontSectionType) {
  return SECTION_OPTIONS.find((option) => option.value === type)?.label ?? "Content section";
}

function createEditorId() {
  return `content-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function branchIds(categoryId: string, categories: CatalogCategory[]) {
  const result = new Set<string>([categoryId]);
  const visit = (parentId: string) => {
    categories
      .filter((category) => category.parentId === parentId)
      .forEach((category) => {
        if (result.has(category.id)) return;
        result.add(category.id);
        visit(category.id);
      });
  };
  visit(categoryId);
  return result;
}

function defaultPageContent(
  pageKey: string,
  categories: CatalogCategory[],
  products: CatalogProduct[],
): StorefrontPageContent {
  const category = categories.find((item) => item.id === pageKey);
  const isHome = pageKey === "home";
  const productBranch = category
    ? branchIds(category.id, categories)
    : new Set<string>();
  if (isHome) {
    const departmentIds = new Set(
      categories
        .filter((item) =>
          ["cooking-equipment", "food-preparation-equipment"].includes(item.id),
        )
        .map((item) => item.id),
    );
    categories
      .filter((item) => item.parentId && departmentIds.has(item.parentId))
      .forEach((item) => productBranch.add(item.id));
    for (const departmentId of departmentIds) {
      branchIds(departmentId, categories).forEach((id) => productBranch.add(id));
    }
  }
  const categoryIds = isHome
    ? categories
        .filter((item) =>
          ["cooking-equipment", "food-preparation-equipment"].includes(item.parentId ?? ""),
        )
        .slice(0, 6)
        .map((item) => item.id)
    : categories.filter((item) => item.parentId === pageKey).map((item) => item.id);
  const productIds = products
    .filter((product) => product.status === "Active" && productBranch.has(product.categoryId))
    .slice(0, 4)
    .map((product) => product.id);
  const sections: StorefrontContentSection[] = [];
  if (categoryIds.length) {
    sections.push({
      id: createEditorId(),
      type: "categories",
      title: isHome ? "Featured Categories" : "Shop categories",
      enabled: true,
      itemIds: categoryIds,
      itemImages: {},
      promos: [],
    });
  }
  if (productIds.length) {
    sections.push({
      id: createEditorId(),
      type: isHome ? "featured-products" : "related-products",
      title: isHome ? "Best Selling Products" : "Recommended Products",
      enabled: true,
      itemIds: productIds,
      itemImages: {},
      promos: [],
    });
  }

  return {
    hero: {
      eyebrow: isHome ? "COOKING & FOOD PREPARATION" : "SHOP THE CATALOG",
      title: isHome ? "Everything your kitchen needs to get cooking." : category?.name ?? "",
      description: isHome
        ? "Shop dependable cooking equipment and food preparation tools for every service, from prep table to cook line."
        : category?.description ?? "",
      imageUrl: "",
      images: [],
      ctaLabel: isHome ? "Shop kitchen equipment" : "",
      ctaUrl: isHome ? "#departments" : "",
    },
    sections,
  };
}

function newPromo(): StorefrontPromo {
  return {
    id: createEditorId(),
    title: "",
    subtitle: "",
    code: "",
    imageUrl: "",
    linkLabel: "Shop now",
    linkUrl: "",
  };
}

function newSection(type: StorefrontSectionType): StorefrontContentSection {
  const defaults: Record<StorefrontSectionType, string> = {
    banner: "Promotion",
    promotions: "Shop Promotions",
    categories: "Featured Categories",
    "featured-products": "Featured Products",
    "related-products": "Recommended Products",
  };
  return {
    id: createEditorId(),
    type,
    title: defaults[type],
    enabled: true,
    itemIds: [],
    itemImages: {},
    promos: type === "banner" ? [newPromo()] : [],
  };
}

export function StorefrontContentAdmin({
  categories,
  panel,
  products,
}: {
  categories: CatalogCategory[];
  panel: StorefrontPanel;
  products: CatalogProduct[];
}) {
  const pageOptions = useMemo(
    () => [
      { id: "home", label: "Home page", depth: 0 },
      ...flattenCategories(categories),
    ],
    [categories],
  );
  const [pageKey, setPageKey] = useState("home");
  const [content, setContent] = useState(() =>
    defaultPageContent("home", categories, products),
  );
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [sectionMenuOpen, setSectionMenuOpen] = useState(false);
  const [notice, setNotice] = useState("");
  const [error, setError] = useState("");
  const selectedPage = pageOptions.find((page) => page.id === pageKey);
  const panelSectionTypes = panel === "hero" ? [] : PANEL_SECTION_TYPES[panel];
  const visibleSections = content.sections
    .map((section, index) => ({ section, index }))
    .filter(({ section }) => panelSectionTypes.includes(section.type));

  useEffect(() => {
    let active = true;
    setLoading(true);
    setNotice("");
    setError("");
    fetch(`/api/admin/content?pageKey=${encodeURIComponent(pageKey)}`, {
      cache: "no-store",
    })
      .then(async (response) => {
        const result = (await response.json()) as ApiResult;
        if (!response.ok) throw new Error(result.error ?? "Unable to load page content.");
        if (!active) return;
        setContent(
          result.content ?? defaultPageContent(pageKey, categories, products),
        );
      })
      .catch((loadError: unknown) => {
        if (active) setError(loadError instanceof Error ? loadError.message : "Unable to load page content.");
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [pageKey, categories, products]);

  async function save() {
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/content", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pageKey, content }),
      });
      const result = (await response.json()) as ApiResult;
      if (!response.ok || !result.content) {
        throw new Error(result.error ?? "Unable to save page content.");
      }
      setContent(result.content);
      setNotice(`${selectedPage?.label ?? "Page"} content saved.`);
    } catch (saveError) {
      setError(saveError instanceof Error ? saveError.message : "Unable to save page content.");
    } finally {
      setSaving(false);
    }
  }

  function updateHero(field: keyof StorefrontPageContent["hero"], value: string) {
    setContent((current) => ({
      ...current,
      hero: { ...current.hero, [field]: value },
    }));
  }

  function updateHeroImages(images: string[]) {
    setContent((current) => ({
      ...current,
      hero: { ...current.hero, images, imageUrl: images[0] ?? "" },
    }));
  }

  function updateSection(
    sectionId: string,
    update: (section: StorefrontContentSection) => StorefrontContentSection,
  ) {
    setContent((current) => ({
      ...current,
      sections: current.sections.map((section) =>
        section.id === sectionId ? update(section) : section,
      ),
    }));
  }

  function moveSection(sectionId: string, delta: number) {
    setContent((current) => {
      const ordered = current.sections
        .map((section, index) => ({ section, index }))
        .filter(({ section }) => panelSectionTypes.includes(section.type));
      const visibleIndex = ordered.findIndex(({ section }) => section.id === sectionId);
      const targetVisibleIndex = visibleIndex + delta;
      if (visibleIndex < 0 || targetVisibleIndex < 0 || targetVisibleIndex >= ordered.length) return current;
      const sections = [...current.sections];
      const from = ordered[visibleIndex].index;
      const to = ordered[targetVisibleIndex].index;
      [sections[from], sections[to]] = [sections[to], sections[from]];
      return { ...current, sections };
    });
  }

  const panelLabel = panel === "hero" ? "Page hero" : panel === "categories" ? "Category sections" : panel === "products" ? "Product sections" : "Promotions";

  const availableProducts = products.filter((product) => product.status === "Active");

  return (
    <div className="storefront-content-admin">
      <section className="panel storefront-editor-toolbar">
        <label className="form-field">
          <span>Choose a page</span>
          <select
            onChange={(event) => setPageKey(event.currentTarget.value)}
            value={pageKey}
          >
            {pageOptions.map((page) => (
              <option key={page.id} value={page.id}>
                {page.depth ? `${"— ".repeat(page.depth)}${page.label}` : page.label}
              </option>
            ))}
          </select>
        </label>
        <button className="button button-primary" disabled={saving || loading} onClick={() => void save()} type="button">
          <Save size={16} /> {saving ? "Saving…" : "Save page"}
        </button>
        <Link
          className="button button-secondary"
          href={pageKey === "home" ? "/" : `/categories/${encodeURIComponent(pageKey)}`}
          rel="noreferrer"
          target="_blank"
        >
          <Eye size={16} /> Preview page
        </Link>
      </section>

      {error && <div className="notice notice-error" role="alert">{error}</div>}
      {notice && <div className="notice notice-success" role="status">{notice}</div>}
      {loading ? (
        <div className="empty-panel" role="status">Loading page content…</div>
      ) : (
        <>
          {panel === "hero" && <section className="panel storefront-editor-panel">
            <div className="storefront-editor-heading">
              <div>
                <span className="eyebrow">PAGE APPEARANCE</span>
                <h2>{selectedPage?.label ?? "Page"} hero</h2>
                <p>Set the heading, message, image, and call-to-action for this page.</p>
              </div>
            </div>
            <div className="storefront-editor-grid">
              <label className="form-field">
                <span>Small heading</span>
                <input maxLength={120} onChange={(event) => updateHero("eyebrow", event.currentTarget.value)} value={content.hero.eyebrow} />
              </label>
              <label className="form-field">
                <span>Main heading</span>
                <input maxLength={240} onChange={(event) => updateHero("title", event.currentTarget.value)} value={content.hero.title} />
              </label>
              <label className="form-field storefront-editor-full">
                <span>Description</span>
                <textarea maxLength={2000} onChange={(event) => updateHero("description", event.currentTarget.value)} rows={3} value={content.hero.description} />
              </label>
              <div className="storefront-editor-full storefront-hero-images">
                <div>
                  <strong>Hero slideshow images</strong>
                  <p className="field-note">Upload up to 10 images. They rotate automatically, and visitors can use the dots to switch slides.</p>
                </div>
                {(content.hero.images ?? (content.hero.imageUrl ? [content.hero.imageUrl] : [])).map((imageUrl, index, images) => (
                  <div className="storefront-hero-image-row" key={`hero-image-${index}`}>
                    <AdminImageUpload
                      hint="Upload a slide image or paste a local path."
                      label={`Slide ${index + 1}`}
                      onChange={(value) => updateHeroImages(images.map((image, imageIndex) => imageIndex === index ? value : image))}
                      value={imageUrl}
                    />
                    <div className="storefront-section-controls">
                      <button aria-label={`Move slide ${index + 1} up`} className="icon-button" disabled={index === 0} onClick={() => updateHeroImages(images.map((image, imageIndex) => imageIndex === index - 1 ? images[index] : imageIndex === index ? images[index - 1] : image))} type="button"><ArrowUp size={16} /></button>
                      <button aria-label={`Move slide ${index + 1} down`} className="icon-button" disabled={index === images.length - 1} onClick={() => updateHeroImages(images.map((image, imageIndex) => imageIndex === index ? images[index + 1] : imageIndex === index + 1 ? images[index] : image))} type="button"><ArrowDown size={16} /></button>
                      <button aria-label={`Remove slide ${index + 1}`} className="icon-button danger-hover" onClick={() => updateHeroImages(images.filter((_, imageIndex) => imageIndex !== index))} type="button"><Trash2 size={16} /></button>
                    </div>
                  </div>
                ))}
                <button className="button button-secondary" disabled={(content.hero.images ?? []).length >= 10} onClick={() => updateHeroImages([...(content.hero.images ?? (content.hero.imageUrl ? [content.hero.imageUrl] : [])), ""])} type="button">
                  <ImagePlus size={16} /> Add slide
                </button>
              </div>
              <label className="form-field">
                <span>Button text</span>
                <input maxLength={100} onChange={(event) => updateHero("ctaLabel", event.currentTarget.value)} value={content.hero.ctaLabel} />
              </label>
              <label className="form-field">
                <span>Button link</span>
                <input maxLength={500} onChange={(event) => updateHero("ctaUrl", event.currentTarget.value)} placeholder="/categories/cooking-equipment" value={content.hero.ctaUrl} />
              </label>
            </div>
          </section>}

          {panel !== "hero" && <section className="storefront-editor-sections">
            <div className="storefront-editor-heading">
              <div>
                <span className="eyebrow">PAGE CONTENT</span>
                <h2>{panelLabel} on this page</h2>
                <p>{panel === "promotions" ? "Manage banners and promotion cards shown on this page." : panel === "categories" ? "Choose the category groups and images shown on this page." : "Choose featured and recommended products shown on this page."} Use the arrows to set their order.</p>
              </div>
              <div className="storefront-add-section-wrap">
                <button
                  aria-controls="storefront-section-type-options"
                  aria-expanded={sectionMenuOpen}
                  className="button button-secondary storefront-add-section"
                  onClick={() => setSectionMenuOpen((open) => !open)}
                  type="button"
                >
                  <Plus size={16} /> Add section
                </button>
                {sectionMenuOpen && (
                  <div className="storefront-add-section-menu" id="storefront-section-type-options">
                    {SECTION_OPTIONS.filter((option) => panelSectionTypes.includes(option.value)).map((option) => (
                      <button
                        key={option.value}
                        onClick={() => {
                          const section = newSection(option.value);
                          setContent((current) => ({
                            ...current,
                            sections: [section, ...current.sections],
                          }));
                          setSectionMenuOpen(false);
                        }}
                        type="button"
                      >
                        {option.label}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {visibleSections.length === 0 && (
              <div className="empty-panel">No {panelLabel.toLowerCase()} have been added to this page yet.</div>
            )}

            {visibleSections.map(({ section }, index) => (
              <article className="panel storefront-section-editor" key={section.id}>
                <div className="storefront-section-editor-top">
                  <div>
                    <span className="eyebrow">{sectionTitle(section.type)}</span>
                    <strong>Section {index + 1}</strong>
                  </div>
                  <div className="storefront-section-controls">
                    <button aria-label={`Move ${sectionTitle(section.type)} up`} className="icon-button" disabled={index === 0} onClick={() => moveSection(section.id, -1)} type="button"><ArrowUp size={16} /></button>
                    <button aria-label={`Move ${sectionTitle(section.type)} down`} className="icon-button" disabled={index === visibleSections.length - 1} onClick={() => moveSection(section.id, 1)} type="button"><ArrowDown size={16} /></button>
                    <button aria-label={section.enabled ? "Hide section" : "Show section"} className="icon-button" onClick={() => updateSection(section.id, (item) => ({ ...item, enabled: !item.enabled }))} title={section.enabled ? "Visible on storefront" : "Hidden from storefront"} type="button">
                      {section.enabled ? <Eye size={16} /> : <EyeOff size={16} />}
                    </button>
                    <button aria-label="Remove section" className="icon-button danger-hover" onClick={() => setContent((current) => ({ ...current, sections: current.sections.filter((item) => item.id !== section.id) }))} type="button"><Trash2 size={16} /></button>
                  </div>
                </div>
                <label className="form-field">
                  <span>Section heading</span>
                  <input
                    maxLength={180}
                    onChange={(event) => {
                      const title = event.currentTarget.value;
                      updateSection(section.id, (item) => ({ ...item, title }));
                    }}
                    value={section.title}
                  />
                </label>

                {(section.type === "categories" || section.type === "featured-products" || section.type === "related-products") && (
                  <>
                    <div className="storefront-choice-grid">
                      {(section.type === "categories" ? categories : availableProducts).map((item) => {
                        const selected = section.itemIds.includes(item.id);
                        return (
                          <label className="storefront-choice" key={item.id}>
                            <input
                              checked={selected}
                              onChange={(event) => {
                                const checked = event.currentTarget.checked;
                                updateSection(section.id, (current) => ({
                                  ...current,
                                  itemIds: checked
                                    ? [...current.itemIds, item.id]
                                    : current.itemIds.filter((id) => id !== item.id),
                                }));
                              }}
                              type="checkbox"
                            />
                            <span>{item.name}</span>
                          </label>
                        );
                      })}
                      {(section.type === "categories" ? categories.length : availableProducts.length) === 0 && (
                        <p className="field-note">Add catalog items before selecting them here.</p>
                      )}
                    </div>
                    {section.type === "categories" && section.itemIds.length > 0 && (
                      <div className="storefront-category-image-list">
                        {section.itemIds.map((categoryId) => {
                          const category = categories.find((item) => item.id === categoryId);
                          if (!category) return null;
                          return (
                            <AdminImageUpload
                              hint="Optional. Leave blank to use the category’s default image."
                              key={category.id}
                              label={`${category.name} image`}
                              onChange={(imageUrl) => updateSection(section.id, (current) => ({
                                ...current,
                                itemImages: { ...current.itemImages, [category.id]: imageUrl },
                              }))}
                              value={section.itemImages?.[category.id] ?? ""}
                            />
                          );
                        })}
                      </div>
                    )}
                  </>
                )}

                {(section.type === "banner" || section.type === "promotions") && (
                  <div className="storefront-promo-editor-list">
                    {section.promos.map((promo) => (
                      <PromoEditor
                        key={promo.id}
                        onChange={(updated) => updateSection(section.id, (current) => ({
                          ...current,
                          promos: current.promos.map((item) => item.id === promo.id ? updated : item),
                        }))}
                        onRemove={() => updateSection(section.id, (current) => ({
                          ...current,
                          promos: current.promos.filter((item) => item.id !== promo.id),
                        }))}
                        promo={promo}
                      />
                    ))}
                    <button
                      className="button button-secondary"
                      onClick={() => updateSection(section.id, (current) => ({
                        ...current,
                        promos: [...current.promos, newPromo()],
                      }))}
                      type="button"
                    >
                      <ImagePlus size={16} /> Add {section.type === "banner" ? "banner" : "promotion"}
                    </button>
                    {section.type === "banner" && section.promos.length > 1 && (
                      <small className="field-note">Visitors can scroll horizontally through the banners in this section.</small>
                    )}
                  </div>
                )}
              </article>
            ))}
          </section>}
          <div className="storefront-editor-save-bottom">
            <button className="button button-primary" disabled={saving} onClick={() => void save()} type="button">
              <Save size={16} /> {saving ? "Saving…" : "Save page"}
            </button>
          </div>
        </>
      )}
    </div>
  );
}

function flattenCategories(categories: CatalogCategory[]) {
  const result: { id: string; label: string; depth: number }[] = [];
  const visit = (parentId: string | null, depth: number) => {
    categories
      .filter((category) => category.parentId === parentId)
      .sort((left, right) => left.name.localeCompare(right.name))
      .forEach((category) => {
        result.push({ id: category.id, label: category.name, depth });
        visit(category.id, depth + 1);
      });
  };
  visit(null, 0);
  return result;
}

function PromoEditor({
  promo,
  onChange,
  onRemove,
}: {
  promo: StorefrontPromo;
  onChange: (promo: StorefrontPromo) => void;
  onRemove: () => void;
}) {
  function update(field: keyof StorefrontPromo, value: string) {
    onChange({ ...promo, [field]: value });
  }

  return (
    <div className="storefront-promo-editor">
      <div className="storefront-promo-editor-heading">
        <strong>{promo.title || "New promotion"}</strong>
        <button aria-label="Remove promotion" className="icon-button danger-hover" onClick={onRemove} type="button"><Trash2 size={16} /></button>
      </div>
      <div className="storefront-editor-grid">
        <label className="form-field">
          <span>Promotion title</span>
          <input maxLength={180} onChange={(event) => update("title", event.currentTarget.value)} value={promo.title} />
        </label>
        <label className="form-field">
          <span>Subtitle</span>
          <input maxLength={300} onChange={(event) => update("subtitle", event.currentTarget.value)} value={promo.subtitle} />
        </label>
        <label className="form-field">
          <span>Promo code</span>
          <input maxLength={60} onChange={(event) => update("code", event.currentTarget.value)} value={promo.code} />
        </label>
        <label className="form-field">
          <span>Button text</span>
          <input maxLength={80} onChange={(event) => update("linkLabel", event.currentTarget.value)} value={promo.linkLabel} />
        </label>
        <label className="form-field">
          <span>Button link</span>
          <input maxLength={500} onChange={(event) => update("linkUrl", event.currentTarget.value)} placeholder="/categories/food-preparation-equipment" value={promo.linkUrl} />
        </label>
        <div className="form-field">
          <AdminImageUpload
            hint="Images up to 12 MB are supported."
            label="Promotion image"
            onChange={(value) => update("imageUrl", value)}
            value={promo.imageUrl}
          />
        </div>
      </div>
    </div>
  );
}
