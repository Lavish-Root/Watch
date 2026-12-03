import { useEffect, useRef, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Search, X, ArrowRight } from "lucide-react";
import { useDebounce } from "../hooks/useDebounce";
import { autocompleteFallbackProducts } from "../data/catalogFallback";
import { apiRequest } from "../services/api";
import { formatINR, getPrimaryImage } from "../services/format";

export function SearchModal({ open, onClose }) {
  const [query, setQuery] = useState("");
  const [results, setResults] = useState([]);
  const [loading, setLoading] = useState(false);
  const debounced = useDebounce(query, 240);
  const inputRef = useRef(null);
  const navigate = useNavigate();

  useEffect(() => {
    if (!open) return;
    setTimeout(() => inputRef.current?.focus(), 40);
    const onKey = (e) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [open, onClose]);

  useEffect(() => {
    if (!debounced.trim()) {
      setResults([]);
      return;
    }
    let active = true;
    setLoading(true);
    apiRequest(`/api/products/autocomplete?q=${encodeURIComponent(debounced.trim())}`)
      .then((res) => {
        if (active) setResults(res.results || []);
      })
      .catch((err) => {
        if (active) {
          setResults(err?.isBackendUnavailable ? autocompleteFallbackProducts(debounced.trim()) : []);
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [debounced]);

  if (!open) return null;

  const submit = (e) => {
    e.preventDefault();
    const q = query.trim();
    onClose();
    navigate(q ? `/collections?q=${encodeURIComponent(q)}` : "/collections");
  };

  return (
    <div className="search-overlay" role="dialog" aria-modal="true" aria-label="Search Minutes2Style" onClick={onClose}>
      <div className="search-dialog" onClick={(e) => e.stopPropagation()}>
        <form className="search-input-row" onSubmit={submit}>
          <Search size={20} strokeWidth={1.5} />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search Calibre Ouvert, enamel, men's, chronograph..."
            aria-label="Search watches"
          />
          <button type="button" className="icon-btn" onClick={onClose} aria-label="Close search">
            <X size={20} />
          </button>
        </form>

        {loading && <p style={{ fontSize: 13, color: "var(--muted)" }}>Searching the boutique catalog...</p>}

        {!loading && debounced.trim() && results.length === 0 && (
          <p style={{ fontSize: 14, color: "var(--muted)" }}>
            No timepieces matched "{debounced}". Try searching by dial, metal, or collection.
          </p>
        )}

        {results.length > 0 && (
          <div className="search-results">
            {results.map((item) => (
              <Link key={item._id} to={`/products/${item.slug}`} className="search-hit" onClick={onClose}>
                <img src={getPrimaryImage(item)} alt={item.name} loading="lazy" />
                <div>
                  <p className="p-card-kicker">
                    {item.gender === "mens" ? "Men's" : item.gender === "womens" ? "Women's" : "Unisex"} ·{" "}
                    {item.tagline}
                  </p>
                  <p className="search-hit-name">{item.name}</p>
                </div>
                <div className="search-hit-price" style={{ textAlign: "right" }}>
                  <p className="price-sell">{formatINR(item.sellingPrice)}</p>
                  {item.discountPercent > 0 && <p className="price-orig">{formatINR(item.originalPrice)}</p>}
                </div>
              </Link>
            ))}
          </div>
        )}

        <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 10 }}>
          <div className="pill-tabs">
            <Link to="/collections/mens" className="pill-tab" onClick={onClose}>
              Men&apos;s
            </Link>
            <Link to="/collections/womens" className="pill-tab" onClick={onClose}>
              Women&apos;s
            </Link>
            <Link to="/collections/sale" className="pill-tab" onClick={onClose}>
              Boutique Sale
            </Link>
          </div>
          {query.trim() && (
            <button type="button" className="btn btn-dark btn-sm" onClick={submit}>
              View all results <ArrowRight size={14} />
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
