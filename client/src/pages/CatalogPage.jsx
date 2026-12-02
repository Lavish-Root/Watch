import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { AnimatePresence, motion } from "framer-motion";
import { ArrowUpRight, Compass, Search, ShieldCheck, SlidersHorizontal, Sparkles } from "lucide-react";
import { ProductCard } from "../components/ProductCard";
import { QuickViewModal } from "../components/QuickViewModal";
import { useSettings } from "../context/SettingsContext";
import { useDebounce } from "../hooks/useDebounce";
import { useDocumentSeo } from "../hooks/useDocumentSeo";
import { queryFallbackProducts } from "../data/catalogFallback";
import { apiRequest } from "../services/api";
import { formatINR } from "../services/format";

const COLLECTION_TITLES = {
  all: {
    lead: "Our",
    accent: "Collection",
    title: "Our Collection",
    sub: "Discover luxury. Wear elegance. Men's and women's timepieces from MS WATCHES.",
    refName: "Calibre Ouvert",
    refSpec: "41 mm · Rose Gold Open-Worked",
    refSlug: "calibre-ouvert-rose-gold",
    refPrice: 42500,
    watchImg: "/assets/img/w1_top.webp",
    loupeImg: "/assets/img/detail_movement-512.webp",
    loupeLabel: "Open-Worked Plate",
  },
  mens: {
    lead: "Men's",
    accent: "Watches",
    title: "Men's Watches",
    sub: "Architectural cases, open-worked calibres, and tri-compax chronographs.",
    refName: "Nuit Noire",
    refSpec: "42 mm · Obsidian Case & Gold Hands",
    refSlug: "nuit-noire-obsidian",
    refPrice: 25500,
    watchImg: "/assets/img/w6_top.webp",
    loupeImg: "/assets/img/detail_crown-512.webp",
    loupeLabel: "Knurled Crown",
  },
  womens: {
    lead: "Women's",
    accent: "Watches",
    title: "Women's Watches",
    sub: "Refined 38–39 mm dress proportions in fired enamel and sunray finishes.",
    refName: "Heure Ivoire",
    refSpec: "38 mm · Fired Ivory Enamel",
    refSlug: "heure-ivoire-enamel",
    refPrice: 27200,
    watchImg: "/assets/img/w2_top.webp",
    loupeImg: "/assets/img/detail_dial-512.webp",
    loupeLabel: "Fired Enamel Dial",
  },
  "new-arrivals": {
    lead: "New",
    accent: "Arrivals",
    title: "New Arrivals",
    sub: "Latest editions arriving directly from our horological bench.",
    refName: "Forêt",
    refSpec: "39 mm · Forest Sunray Gold",
    refSlug: "foret-emerald-gold",
    refPrice: 30600,
    watchImg: "/assets/img/w4_top.webp",
    loupeImg: "/assets/img/detail_balance-512.webp",
    loupeLabel: "18-Screw Balance",
  },
  "best-sellers": {
    lead: "Best",
    accent: "Sellers",
    title: "Best Sellers",
    sub: "Collector favourites sought after for balance and timeless poise.",
    refName: "Minuit",
    refSpec: "40 mm · Midnight Blue Steel",
    refSlug: "minuit-steel-sunray",
    refPrice: 22400,
    watchImg: "/assets/img/w3_top.webp",
    loupeImg: "/assets/img/detail_balance-512.webp",
    loupeLabel: "6 Hz Escapement",
  },
  featured: {
    lead: "Luxury",
    accent: "Collection",
    title: "Luxury Collection",
    sub: "Signature references curated by MS WATCHES.",
    refName: "Calibre Ouvert",
    refSpec: "41 mm · Hand-Wound Skeleton",
    refSlug: "calibre-ouvert-rose-gold",
    refPrice: 42500,
    watchImg: "/assets/img/w1_top.webp",
    loupeImg: "/assets/img/detail_movement-512.webp",
    loupeLabel: "Gilded Gear Train",
  },
  sale: {
    lead: "Boutique",
    accent: "Sale",
    title: "Boutique Sale",
    sub: "Privileged pricing on select curated MS WATCHES references.",
    refName: "Saumon",
    refSpec: "39 mm · Copper Salmon Sunray",
    refSlug: "saumon-small-seconds",
    refPrice: 23600,
    watchImg: "/assets/img/w5_top.webp",
    loupeImg: "/assets/img/detail_dial-512.webp",
    loupeLabel: "Small Seconds Dial",
  },
  "atelier-editions": {
    lead: "Atelier",
    accent: "Editions",
    title: "Atelier Editions",
    sub: "Signature hand-finished dials and open-worked calibres.",
    refName: "Calibre Ouvert",
    refSpec: "41 mm · Signature Edition",
    refSlug: "calibre-ouvert-rose-gold",
    refPrice: 42500,
    watchImg: "/assets/img/w1_top.webp",
    loupeImg: "/assets/img/detail_movement-512.webp",
    loupeLabel: "Bevelled Bridges",
  },
};

export function CatalogPage() {
  const { slug } = useParams();
  const [searchParams, setSearchParams] = useSearchParams();
  const { categories } = useSettings();

  const activeCollection = slug || "all";
  const initialQ = searchParams.get("q") || "";

  const [query, setQuery] = useState(initialQ);
  const debouncedQ = useDebounce(query, 280);
  const [genderFilter, setGenderFilter] = useState("");
  const [minInput, setMinInput] = useState("");
  const [maxInput, setMaxInput] = useState("");
  const [priceRange, setPriceRange] = useState({ min: "", max: "" });
  const [inStockOnly, setInStockOnly] = useState(false);
  const [sort, setSort] = useState("featured");
  const [page, setPage] = useState(1);

  const [products, setProducts] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [quickProduct, setQuickProduct] = useState(null);
  const [filtersOpen, setFiltersOpen] = useState(false);

  const matchedCat = categories.find((c) => c.slug === activeCollection);
  const meta = COLLECTION_TITLES[activeCollection] || {
    lead: matchedCat?.name || "Curated",
    accent: "Edition",
    title: matchedCat?.name || "Collection",
    sub: matchedCat?.description || "Explore curated luxury watches from MS WATCHES.",
    refName: "Calibre Ouvert",
    refSpec: "41 mm · Rose Gold Open-Worked",
    refSlug: "calibre-ouvert-rose-gold",
    refPrice: 42500,
    watchImg: "/assets/img/w1_top.webp",
    loupeImg: "/assets/img/detail_movement-512.webp",
    loupeLabel: "Open-Worked Plate",
  };

  useDocumentSeo({
    title: `${meta.title} · MS WATCHES`,
    description: meta.sub,
    canonicalPath: slug ? `/collections/${slug}` : "/collections",
  });

  useEffect(() => {
    setQuery(searchParams.get("q") || "");
  }, [searchParams]);

  useEffect(() => {
    setPage(1);
  }, [activeCollection, debouncedQ, genderFilter, priceRange, inStockOnly, sort]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    const params = new URLSearchParams();
    if (activeCollection !== "all") params.set("collection", activeCollection);
    if (debouncedQ.trim()) params.set("q", debouncedQ.trim());
    if (genderFilter) params.set("gender", genderFilter);
    if (priceRange.min) params.set("minPrice", priceRange.min);
    if (priceRange.max) params.set("maxPrice", priceRange.max);
    if (inStockOnly) params.set("inStock", "true");
    params.set("sort", sort);
    params.set("page", String(page));
    params.set("limit", "12");

    apiRequest(`/api/products?${params.toString()}`)
      .then((res) => {
        if (!active) return;
        setProducts(res.products || []);
        setPagination(res.pagination || { page: 1, pages: 1, total: 0 });
      })
      .catch((err) => {
        if (!active) return;
        if (err?.isBackendUnavailable) {
          const fb = queryFallbackProducts({
            collection: activeCollection,
            q: debouncedQ,
            gender: genderFilter,
            minPrice: priceRange.min,
            maxPrice: priceRange.max,
            inStock: inStockOnly,
            sort,
            page,
            limit: 12,
          });
          setProducts(fb.products);
          setPagination(fb.pagination);
        } else {
          setProducts([]);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [activeCollection, debouncedQ, genderFilter, priceRange, inStockOnly, sort, page]);

  const tabs = [
    { slug: "all", name: "All" },
    ...(categories.length
      ? categories
      : [
          { slug: "mens", name: "Men's Watches" },
          { slug: "womens", name: "Women's Watches" },
          { slug: "featured", name: "Luxury" },
          { slug: "new-arrivals", name: "New Arrivals" },
          { slug: "sale", name: "Sale" },
        ]),
  ];

  const applyPrice = (e) => {
    e.preventDefault();
    setPriceRange({ min: minInput.trim(), max: maxInput.trim() });
  };

  return (
    <div className="page-shell container">
      {/* Horological Atelier Hero Banner */}
      <section className="catalog-hero" aria-label={meta.title}>
        <div className="ch-backdrop-ring" aria-hidden="true" />
        <div className="ch-corner ch-corner-tl" aria-hidden="true" />
        <div className="ch-corner ch-corner-br" aria-hidden="true" />

        <div className="ch-copy">
          <p className="eyebrow">
            <span className="ch-dot" aria-hidden="true" />
            MS WATCHES · Curated Boutique
          </p>
          <h1 className="display-title ch-title">
            {meta.lead} <span className="it">{meta.accent}</span>
          </h1>
          <p className="section-sub ch-sub">{meta.sub}</p>

          <ul className="ch-pillars">
            <li>
              <Compass size={13} /> Bench-Regulated
            </li>
            <li>
              <Sparkles size={13} /> Sapphire Crystal
            </li>
            <li>
              <ShieldCheck size={13} /> Insured Delivery
            </li>
          </ul>

          <div className="ch-meta-bar">
            <span className="ch-crumb">
              Home / Shop {activeCollection !== "all" ? `/ ${meta.title}` : ""}
            </span>
            <span className="ch-count-pill">
              {pagination.total} timepiece{pagination.total === 1 ? "" : "s"}
            </span>
          </div>
        </div>

        <div className="ch-stage">
          <div className="ch-dial-plate" aria-hidden="true">
            <svg className="ch-dial-svg" viewBox="0 0 240 240">
              <circle cx="120" cy="120" r="112" strokeDasharray="2 5.84" />
              <circle cx="120" cy="120" r="94" strokeOpacity="0.45" />
              <circle cx="120" cy="120" r="72" strokeDasharray="1 8" strokeOpacity="0.6" />
              {[0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((deg) => (
                <line
                  key={deg}
                  x1="120"
                  y1="14"
                  x2="120"
                  y2="24"
                  transform={`rotate(${deg} 120 120)`}
                />
              ))}
            </svg>
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={activeCollection}
              className="ch-watch-wrap"
              initial={{ opacity: 0, y: 14, rotate: -6, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, rotate: -8, scale: 1 }}
              exit={{ opacity: 0, y: -10, scale: 0.96 }}
              transition={{ duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
            >
              <img
                src={meta.watchImg}
                alt={`${meta.refName} showcase timepiece`}
                className="ch-watch-img"
              />
            </motion.div>
          </AnimatePresence>

          {/* Sculptural Macro Detail Loupe */}
          <div className="ch-loupe">
            <div className="ch-loupe-lens">
              <img src={meta.loupeImg} alt={meta.loupeLabel} />
            </div>
            <span className="ch-loupe-tag">{meta.loupeLabel}</span>
          </div>

          {/* Interactive Spotlight Plaque */}
          <Link to={`/products/${meta.refSlug}`} className="ch-ref-plaque">
            <div className="ch-ref-text">
              <span className="ch-ref-kicker">Featured Reference</span>
              <strong>{meta.refName}</strong>
              <span>{meta.refSpec}</span>
            </div>
            <div className="ch-ref-cta">
              <span className="ch-ref-price">{formatINR(meta.refPrice)}</span>
              <span className="ch-ref-arrow" aria-hidden="true">
                <ArrowUpRight size={15} />
              </span>
            </div>
          </Link>
        </div>
      </section>

      {/* Category Pills & Sort Row */}
      <div className="catalog-toolbar">
        <div className="pill-tabs">
          {tabs.map((c) => (
            <Link
              key={c.slug}
              to={c.slug === "all" ? "/collections" : `/collections/${c.slug}`}
              className={`pill-tab${activeCollection === c.slug ? " is-active" : ""}`}
            >
              {c.name}
            </Link>
          ))}
        </div>

        <div className="catalog-sort-row">
          <button
            type="button"
            className="btn btn-line btn-sm mobile-filter-toggle"
            onClick={() => setFiltersOpen((o) => !o)}
            aria-expanded={filtersOpen}
          >
            <SlidersHorizontal size={14} />
            {filtersOpen ? "Hide Filters" : "Filters"}
          </button>
          <SlidersHorizontal size={15} className="hide-xs" style={{ color: "var(--gold)" }} />
          <select
            className="field-select"
            value={sort}
            onChange={(e) => setSort(e.target.value)}
            aria-label="Sort watches"
          >
            <option value="featured">Sort by: Featured</option>
            <option value="price-asc">Price: Low to High</option>
            <option value="price-desc">Price: High to Low</option>
            <option value="discount">Biggest Savings</option>
            <option value="newest">New Arrivals</option>
          </select>
        </div>
      </div>

      {/* Left Sidebar + Right Product Grid */}
      <div className="catalog-split">
        <aside className={`filter-sidebar${filtersOpen ? "" : " is-mobile-hidden"}`} aria-label="Catalog filters">
          <div className="filter-block">
            <h3>Search</h3>
            <div style={{ position: "relative" }}>
              <Search
                size={15}
                style={{ position: "absolute", left: 11, top: "50%", transform: "translateY(-50%)", color: "var(--muted)" }}
              />
              <input
                type="search"
                className="field-input"
                style={{ width: "100%", paddingLeft: 34 }}
                value={query}
                onChange={(e) => {
                  setQuery(e.target.value);
                  if (!e.target.value && searchParams.has("q")) setSearchParams({});
                }}
                placeholder="Model, dial, gold..."
                aria-label="Search watches"
              />
            </div>
          </div>

          <div className="filter-block">
            <h3>Category</h3>
            {tabs.map((c) => (
              <Link
                key={c.slug}
                to={c.slug === "all" ? "/collections" : `/collections/${c.slug}`}
                className="filter-check"
                style={{
                  textDecoration: "none",
                  color: activeCollection === c.slug ? "var(--gold-deep)" : "var(--muted)",
                  fontWeight: activeCollection === c.slug ? 600 : 400,
                }}
              >
                <span>{c.name}</span>
                {typeof c.productCount === "number" && <span style={{ fontSize: 12 }}>({c.productCount})</span>}
              </Link>
            ))}
          </div>

          <form className="filter-block" onSubmit={applyPrice}>
            <h3>Price Range (₹)</h3>
            <div className="filter-price-row">
              <input
                type="number"
                className="field-input"
                placeholder="Min ₹"
                value={minInput}
                onChange={(e) => setMinInput(e.target.value)}
                min={0}
              />
              <input
                type="number"
                className="field-input"
                placeholder="Max ₹"
                value={maxInput}
                onChange={(e) => setMaxInput(e.target.value)}
                min={0}
              />
            </div>
            <button type="submit" className="btn btn-gold btn-sm">
              Apply
            </button>
          </form>

          <div className="filter-block">
            <h3>Audience &amp; Stock</h3>
            <select
              className="field-select"
              value={genderFilter}
              onChange={(e) => setGenderFilter(e.target.value)}
              aria-label="Filter by gender"
            >
              <option value="">All Genders</option>
              <option value="mens">Men&apos;s Watches</option>
              <option value="womens">Women&apos;s Watches</option>
            </select>

            <label className="filter-check" style={{ marginTop: 4 }}>
              <span>In Stock Only</span>
              <input type="checkbox" checked={inStockOnly} onChange={(e) => setInStockOnly(e.target.checked)} />
            </label>
          </div>
        </aside>

        <div>
          {loading ? (
            <div className="product-grid">
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <div key={n} className="p-card" style={{ height: 400 }}>
                  <div className="skeleton" style={{ flex: 1 }} />
                </div>
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="panel-box empty-panel">
              <h2 style={{ fontFamily: "var(--display)", fontSize: 32, fontWeight: 300 }}>No timepieces matched</h2>
              <p style={{ color: "var(--muted)" }}>
                Try adjusting your search query or clearing active price and availability filters.
              </p>
              <div>
                <button
                  type="button"
                  className="btn btn-gold"
                  onClick={() => {
                    setQuery("");
                    setGenderFilter("");
                    setMinInput("");
                    setMaxInput("");
                    setPriceRange({ min: "", max: "" });
                    setInStockOnly(false);
                    setSearchParams({});
                  }}
                >
                  Reset Filters
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="product-grid">
                {products.map((p) => (
                  <ProductCard key={p._id} product={p} onQuickView={setQuickProduct} />
                ))}
              </div>

              {pagination.pages > 1 && (
                <div style={{ display: "flex", justifyContent: "center", flexWrap: "wrap", gap: 8, marginTop: 40 }}>
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    disabled={page <= 1}
                    onClick={() => setPage((p) => p - 1)}
                  >
                    Previous
                  </button>
                  <span style={{ alignSelf: "center", fontSize: 13, paddingInline: 12, color: "var(--muted)" }}>
                    Page {pagination.page} of {pagination.pages}
                  </span>
                  <button
                    type="button"
                    className="btn btn-line btn-sm"
                    disabled={page >= pagination.pages}
                    onClick={() => setPage((p) => p + 1)}
                  >
                    Next
                  </button>
                </div>
              )}
            </>
          )}
        </div>
      </div>

      <QuickViewModal product={quickProduct} onClose={() => setQuickProduct(null)} />
    </div>
  );
}
