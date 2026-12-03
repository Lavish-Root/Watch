import { useEffect, useState } from "react";
import { Link, useParams, useSearchParams } from "react-router-dom";
import { Search, SlidersHorizontal } from "lucide-react";
import { ProductCard } from "../components/ProductCard";
import { QuickViewModal } from "../components/QuickViewModal";
import { useSettings } from "../context/SettingsContext";
import { useDebounce } from "../hooks/useDebounce";
import { useDocumentSeo } from "../hooks/useDocumentSeo";
import { queryFallbackProducts } from "../data/catalogFallback";
import { apiRequest } from "../services/api";

const COLLECTION_TITLES = {
  all: { title: "Our Collection", sub: "Discover luxury. Wear elegance. Men's and women's timepieces from Minutes2Style." },
  mens: { title: "Men's Watches", sub: "Architectural cases, open-worked calibres, and tri-compax chronographs." },
  womens: { title: "Women's Watches", sub: "Refined 38–39 mm dress proportions in fired enamel and sunray finishes." },
  "new-arrivals": { title: "New Arrivals", sub: "Latest editions arriving directly from our horological bench." },
  "best-sellers": { title: "Best Sellers", sub: "Collector favourites sought after for balance and timeless poise." },
  featured: { title: "Luxury Collection", sub: "Signature references curated by Minutes2Style." },
  sale: { title: "Boutique Sale", sub: "Privileged pricing on select curated Minutes2Style references." },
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

  const meta = COLLECTION_TITLES[activeCollection] || {
    title: categories.find((c) => c.slug === activeCollection)?.name || "Collection",
    sub:
      categories.find((c) => c.slug === activeCollection)?.description ||
      "Explore curated luxury watches from Minutes2Style.",
  };

  useDocumentSeo({
    title: `${meta.title} · Minutes2Style`,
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
      {/* Dark Macro Hero Banner */}
      <div className="catalog-hero">
        <div>
          <p className="eyebrow">Minutes2Style · Curated Shop</p>
          <h1 className="display-title" style={{ marginTop: 8 }}>
            {meta.title}
          </h1>
          <p className="section-sub" style={{ marginTop: 10 }}>
            {meta.sub}
          </p>
          <p style={{ marginTop: 14, fontSize: 12.5, color: "var(--gold-deep)" }}>
            Home / Shop {activeCollection !== "all" ? `/ ${meta.title}` : ""} · {pagination.total} timepiece
            {pagination.total === 1 ? "" : "s"}
          </p>
        </div>
        <div className="catalog-hero-img">
          <img src="/assets/img/w1_cushion.webp" alt="Calibre Ouvert luxury watch" />
        </div>
      </div>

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
