export const FALLBACK_CATEGORIES = [
  {
    _id: "cat-mens",
    name: "Men's Watches",
    slug: "mens",
    description: "Bold mechanical, chronograph, and architectural cases crafted for the modern gentleman.",
    image: "/assets/img/mens_chronograph.webp",
    kind: "gender",
    sortOrder: 1,
    isActive: true,
  },
  {
    _id: "cat-womens",
    name: "Women's Watches",
    slug: "womens",
    description: "Fired enamel, luminous sunray dials, and refined proportions tailored for effortless elegance.",
    image: "/assets/img/w2_cushion.webp",
    kind: "gender",
    sortOrder: 2,
    isActive: true,
  },
  {
    _id: "cat-featured",
    name: "Featured Collection",
    slug: "featured",
    description: "Flagship silhouettes from the Minutes2Style boutique curation.",
    image: "/assets/img/w1_cushion.webp",
    kind: "curated",
    sortOrder: 3,
    isActive: true,
  },
  {
    _id: "cat-best-sellers",
    name: "Best Sellers",
    slug: "best-sellers",
    description: "Collector favourites sought after for balanced proportions and enduring finish.",
    image: "/assets/img/w3_cushion.webp",
    kind: "curated",
    sortOrder: 4,
    isActive: true,
  },
  {
    _id: "cat-new-arrivals",
    name: "New Arrivals",
    slug: "new-arrivals",
    description: "Latest releases arriving fresh from the finishing bench.",
    image: "/assets/img/w4_cushion.webp",
    kind: "curated",
    sortOrder: 5,
    isActive: true,
  },
  {
    _id: "cat-sale",
    name: "Boutique Sale",
    slug: "sale",
    description: "Privileged boutique pricing on select curated references.",
    image: "/assets/img/w6_cushion.webp",
    kind: "curated",
    sortOrder: 6,
    isActive: true,
  },
  {
    _id: "cat-atelier",
    name: "Atelier Editions",
    slug: "atelier-editions",
    description: "Signature hand-finished dials and open-worked calibres.",
    image: "/assets/img/detail_movement.webp",
    kind: "custom",
    sortOrder: 7,
    isActive: true,
  },
];

export const FALLBACK_PRODUCTS = [
  {
    _id: "calibre-ouvert-rose-gold",
    slug: "calibre-ouvert-rose-gold",
    sku: "MSW-CO-01",
    name: "Calibre Ouvert",
    brand: "Minutes2Style",
    gender: "mens",
    collections: ["mens", "featured", "best-sellers", "atelier-editions", "sale"],
    tagline: "Open-worked",
    description:
      "Our signature open-worked timepiece. The skeletonized plate reveals gilded gear trains, jewel bearings in gold chatons, and an 18-screw balance oscillating beneath anti-reflective sapphire crystal.",
    originalPrice: 48500,
    sellingPrice: 42500,
    discountPercent: 12,
    stock: 6,
    images: [
      { url: "/assets/img/w1_top.webp", alt: "Calibre Ouvert open-worked rose gold watch front view", isPrimary: true },
      { url: "/assets/img/w1_cushion.webp", alt: "Calibre Ouvert resting on velvet cushion", isPrimary: false },
      { url: "/assets/img/detail_movement.webp", alt: "Calibre Ouvert open-worked movement detail", isPrimary: false },
      { url: "/assets/img/detail_crown.webp", alt: "Calibre Ouvert knurled rose gold crown", isPrimary: false },
    ],
    specs: [
      { label: "Case", value: "Rose gold tone, 41 mm" },
      { label: "Movement", value: "Hand-wound, open-worked" },
      { label: "Crystal", value: "Domed sapphire crystal" },
      { label: "Strap", value: "Black full-grain calfskin" },
      { label: "Water Resistance", value: "5 ATM (50 metres)" },
    ],
    variants: [
      { name: "Black Calfskin", colorHex: "#1E1B18", strap: "20 mm Black Calfskin", stock: 4, priceDelta: 0 },
      { name: "Espresso Alligator", colorHex: "#4B3525", strap: "20 mm Espresso Leather", stock: 2, priceDelta: 1500 },
    ],
    isFeatured: true,
    isBestSeller: true,
    isNewArrival: false,
    isActive: true,
    geometryKey: "w1",
    sortOrder: 1,
  },
  {
    _id: "heure-ivoire-enamel",
    slug: "heure-ivoire-enamel",
    sku: "MSW-HI-02",
    name: "Heure Ivoire",
    brand: "Minutes2Style",
    gender: "womens",
    collections: ["womens", "featured", "best-sellers", "atelier-editions", "sale"],
    tagline: "Enamel dial",
    description:
      "Luminous ivory enamel meets warm gold indices and a heat-blued sweeping seconds hand. Proportioned at 38 mm to sit effortlessly under cuffs or evening wear.",
    originalPrice: 32000,
    sellingPrice: 27200,
    discountPercent: 15,
    stock: 9,
    images: [
      { url: "/assets/img/w2_top.webp", alt: "Heure Ivoire ivory enamel dial dress watch", isPrimary: true },
      { url: "/assets/img/w2_cushion.webp", alt: "Heure Ivoire on boutique velvet roll", isPrimary: false },
      { url: "/assets/img/detail_dial.webp", alt: "Applied gold indices on ivory enamel", isPrimary: false },
    ],
    specs: [
      { label: "Case", value: "Yellow gold tone, 38 mm" },
      { label: "Dial", value: "Fired ivory enamel" },
      { label: "Hands", value: "Gold leaf & blued seconds" },
      { label: "Strap", value: "Chestnut calfskin" },
      { label: "Crystal", value: "Sapphire front & back" },
    ],
    variants: [
      { name: "Chestnut Calfskin", colorHex: "#7A4928", strap: "18 mm Chestnut Leather", stock: 6, priceDelta: 0 },
      { name: "Ivory Satin Calf", colorHex: "#DDD2BF", strap: "18 mm Ivory Leather", stock: 3, priceDelta: 0 },
    ],
    isFeatured: true,
    isBestSeller: true,
    isNewArrival: false,
    isActive: true,
    geometryKey: "w2",
    sortOrder: 2,
  },
  {
    _id: "minuit-steel-sunray",
    slug: "minuit-steel-sunray",
    sku: "MSW-MN-03",
    name: "Minuit",
    brand: "Minutes2Style",
    gender: "mens",
    collections: ["mens", "best-sellers", "sale"],
    tagline: "Steel bracelet",
    description:
      "A brushed stainless steel sports-dress silhouette paired with a deep midnight blue sunray dial and an integrated three-row steel bracelet with concealed clasp.",
    originalPrice: 28000,
    sellingPrice: 22400,
    discountPercent: 20,
    stock: 11,
    images: [
      { url: "/assets/img/w3_top.webp", alt: "Minuit stainless steel watch with midnight sunray dial", isPrimary: true },
      { url: "/assets/img/w3_cushion.webp", alt: "Minuit on boutique velvet cushion", isPrimary: false },
    ],
    specs: [
      { label: "Case", value: "Brushed 316L steel, 40 mm" },
      { label: "Dial", value: "Midnight blue sunray" },
      { label: "Bracelet", value: "Three-row brushed steel" },
      { label: "Hands", value: "Faceted Dauphine" },
      { label: "Water Resistance", value: "10 ATM (100 metres)" },
    ],
    variants: [
      { name: "Brushed Steel", colorHex: "#8B939C", strap: "Integrated Steel Bracelet", stock: 11, priceDelta: 0 },
    ],
    isFeatured: false,
    isBestSeller: true,
    isNewArrival: false,
    isActive: true,
    geometryKey: "w3",
    sortOrder: 3,
  },
  {
    _id: "foret-emerald-gold",
    slug: "foret-emerald-gold",
    sku: "MSW-FR-04",
    name: "Forêt",
    brand: "Minutes2Style",
    gender: "womens",
    collections: ["womens", "featured", "new-arrivals", "sale"],
    tagline: "Sunray dial",
    description:
      "Deep botanical forest green sunray dial framed in warm gold with bevelled baton markers and a matching supple calfskin strap.",
    originalPrice: 36000,
    sellingPrice: 30600,
    discountPercent: 15,
    stock: 7,
    images: [
      { url: "/assets/img/w4_top.webp", alt: "Forêt forest green sunray dial watch in gold", isPrimary: true },
      { url: "/assets/img/w4_cushion.webp", alt: "Forêt resting on velvet roll", isPrimary: false },
    ],
    specs: [
      { label: "Case", value: "Yellow gold tone, 39 mm" },
      { label: "Dial", value: "Forest green sunray" },
      { label: "Indices", value: "Applied gold batons" },
      { label: "Strap", value: "Forest green calfskin" },
      { label: "Crystal", value: "Anti-reflective sapphire" },
    ],
    variants: [
      { name: "Forest Green Calf", colorHex: "#204031", strap: "19 mm Green Calfskin", stock: 7, priceDelta: 0 },
    ],
    isFeatured: true,
    isBestSeller: false,
    isNewArrival: true,
    isActive: true,
    geometryKey: "w4",
    sortOrder: 4,
  },
  {
    _id: "saumon-small-seconds",
    slug: "saumon-small-seconds",
    sku: "MSW-SM-05",
    name: "Saumon",
    brand: "Minutes2Style",
    gender: "womens",
    collections: ["womens", "best-sellers", "new-arrivals", "sale"],
    tagline: "Small seconds",
    description:
      "A collector-grade copper-salmon sunray dial with a recessed small-seconds subdial at six o'clock, dressed on soft dove-grey suede.",
    originalPrice: 29500,
    sellingPrice: 23600,
    discountPercent: 20,
    stock: 8,
    images: [
      { url: "/assets/img/w5_top.webp", alt: "Saumon salmon dial watch with grey suede strap", isPrimary: true },
      { url: "/assets/img/w5_cushion.webp", alt: "Saumon on velvet cushion", isPrimary: false },
    ],
    specs: [
      { label: "Case", value: "Polished steel, 39 mm" },
      { label: "Dial", value: "Salmon sunray" },
      { label: "Complication", value: "Sub-seconds at 6 o'clock" },
      { label: "Strap", value: "Dove grey suede" },
      { label: "Crystal", value: "Sapphire crystal" },
    ],
    variants: [
      { name: "Grey Suede", colorHex: "#8D8A84", strap: "19 mm Dove Suede", stock: 8, priceDelta: 0 },
    ],
    isFeatured: false,
    isBestSeller: true,
    isNewArrival: true,
    isActive: true,
    geometryKey: "w5",
    sortOrder: 5,
  },
  {
    _id: "nuit-noire-obsidian",
    slug: "nuit-noire-obsidian",
    sku: "MSW-NN-06",
    name: "Nuit Noire",
    brand: "Minutes2Style",
    gender: "mens",
    collections: ["mens", "featured", "sale"],
    tagline: "Black case",
    description:
      "Stealth matte-black PVD case contrasting with warm champagne-gold hands, applied markers, and hand-stitched gold contrast thread.",
    originalPrice: 34000,
    sellingPrice: 25500,
    discountPercent: 25,
    stock: 5,
    images: [
      { url: "/assets/img/w6_top.webp", alt: "Nuit Noire matte black watch with gold hands", isPrimary: true },
      { url: "/assets/img/w6_cushion.webp", alt: "Nuit Noire on velvet cushion", isPrimary: false },
    ],
    specs: [
      { label: "Case", value: "Black PVD steel, 42 mm" },
      { label: "Dial", value: "Matte obsidian black" },
      { label: "Hands", value: "Champagne gold baton" },
      { label: "Strap", value: "Black calf, gold stitch" },
      { label: "Water Resistance", value: "5 ATM (50 metres)" },
    ],
    variants: [
      { name: "Obsidian Gold Stitch", colorHex: "#151412", strap: "20 mm Black Calf / Gold Stitch", stock: 5, priceDelta: 0 },
    ],
    isFeatured: true,
    isBestSeller: false,
    isNewArrival: false,
    isActive: true,
    geometryKey: "w6",
    sortOrder: 6,
  },
  {
    _id: "mens-chronographe-noir-42mm",
    slug: "mens-chronographe-noir-42mm",
    sku: "MSW-CN-07",
    name: "Chronographe Noir",
    brand: "Minutes2Style",
    gender: "mens",
    collections: ["mens", "new-arrivals", "featured", "best-sellers", "sale"],
    tagline: "Tri-compax 42 mm",
    description:
      "Precision tri-compax mechanical chronograph in brushed steel with a champagne-gold bezel ring, tachymeter scale, and luminous gilded hands over an ebony dial.",
    originalPrice: 40000,
    sellingPrice: 32000,
    discountPercent: 20,
    stock: 10,
    images: [
      { url: "/assets/img/mens_chronograph.webp", alt: "Chronographe Noir steel and champagne gold chronograph watch", isPrimary: true },
      { url: "/assets/img/detail_balance.webp", alt: "Fine balance wheel mechanism detail", isPrimary: false },
    ],
    specs: [
      { label: "Case", value: "Steel & gold bezel, 42 mm" },
      { label: "Movement", value: "Column-wheel chronograph" },
      { label: "Subdials", value: "30-min, 12-hr, small sec" },
      { label: "Strap", value: "Hand-stitched black calfskin" },
      { label: "Crystal", value: "Box-domed sapphire" },
    ],
    variants: [
      { name: "Champagne Bezel / Black Calf", colorHex: "#C7A770", strap: "20 mm Black Calfskin", stock: 10, priceDelta: 0 },
    ],
    isFeatured: true,
    isBestSeller: true,
    isNewArrival: true,
    isActive: true,
    geometryKey: "",
    sortOrder: 7,
  },
];

function matchesCollection(p, slug) {
  const s = String(slug || "all").toLowerCase();
  if (!s || s === "all") return true;
  if (s === "mens" || s === "womens") {
    return p.gender === s || p.gender === "unisex" || p.collections?.includes(s);
  }
  if (s === "new-arrivals") return Boolean(p.isNewArrival) || p.collections?.includes("new-arrivals");
  if (s === "best-sellers") return Boolean(p.isBestSeller) || p.collections?.includes("best-sellers");
  if (s === "featured") return Boolean(p.isFeatured) || p.collections?.includes("featured");
  if (s === "sale") return p.discountPercent > 0 || p.collections?.includes("sale");
  return Boolean(p.collections?.includes(s));
}

export function getFallbackCategories() {
  return FALLBACK_CATEGORIES.map((cat) => ({
    ...cat,
    productCount: FALLBACK_PRODUCTS.filter((p) => matchesCollection(p, cat.slug)).length,
  }));
}

export function queryFallbackProducts({
  collection = "all",
  q = "",
  gender = "",
  minPrice = "",
  maxPrice = "",
  inStock = false,
  sort = "featured",
  page = 1,
  limit = 12,
} = {}) {
  const term = String(q || "").trim().toLowerCase();
  const min = minPrice !== "" ? Number(minPrice) : null;
  const max = maxPrice !== "" ? Number(maxPrice) : null;

  const filtered = FALLBACK_PRODUCTS.filter((p) => {
    if (!matchesCollection(p, collection)) return false;
    if (gender && p.gender !== gender && p.gender !== "unisex") return false;
    if (inStock && p.stock <= 0) return false;
    if (min !== null && Number.isFinite(min) && p.sellingPrice < min) return false;
    if (max !== null && Number.isFinite(max) && p.sellingPrice > max) return false;
    if (term) {
      const hay = `${p.name} ${p.tagline} ${p.description} ${(p.collections || []).join(" ")}`.toLowerCase();
      if (!hay.includes(term)) return false;
    }
    return true;
  });

  const sorted = [...filtered].sort((a, b) => {
    if (sort === "price-asc") return a.sellingPrice - b.sellingPrice || a.sortOrder - b.sortOrder;
    if (sort === "price-desc") return b.sellingPrice - a.sellingPrice || a.sortOrder - b.sortOrder;
    if (sort === "discount") return b.discountPercent - a.discountPercent || a.sortOrder - b.sortOrder;
    if (sort === "newest") return Number(b.isNewArrival) - Number(a.isNewArrival) || a.sortOrder - b.sortOrder;
    return a.sortOrder - b.sortOrder;
  });

  const pageNum = Math.max(1, Number(page) || 1);
  const limitNum = Math.min(48, Math.max(1, Number(limit) || 12));
  const start = (pageNum - 1) * limitNum;

  return {
    products: sorted.slice(start, start + limitNum),
    pagination: {
      page: pageNum,
      limit: limitNum,
      total: sorted.length,
      pages: Math.max(1, Math.ceil(sorted.length / limitNum)),
    },
    facets: {
      minPrice: Math.min(...FALLBACK_PRODUCTS.map((p) => p.sellingPrice)),
      maxPrice: Math.max(...FALLBACK_PRODUCTS.map((p) => p.sellingPrice)),
    },
  };
}

export function autocompleteFallbackProducts(q) {
  const term = String(q || "").trim().toLowerCase();
  if (!term) return [];
  return FALLBACK_PRODUCTS.filter((p) =>
    `${p.name} ${p.tagline} ${(p.collections || []).join(" ")}`.toLowerCase().includes(term)
  ).slice(0, 6);
}

export function getFallbackProductBySlug(slug) {
  const s = String(slug || "").toLowerCase();
  const product = FALLBACK_PRODUCTS.find((p) => p.slug === s || p._id === s) || null;
  if (!product) return null;
  const related = FALLBACK_PRODUCTS.filter(
    (p) =>
      p._id !== product._id &&
      (p.gender === product.gender || (p.collections || []).some((c) => (product.collections || []).includes(c)))
  ).slice(0, 4);
  return { product, related };
}
