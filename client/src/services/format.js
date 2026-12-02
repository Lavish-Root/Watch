export function formatINR(amount) {
  const num = Number(amount);
  if (!Number.isFinite(num)) return String(amount || "");
  return `₹${Math.round(num).toLocaleString("en-IN")}`;
}

export function getPrimaryImage(product) {
  if (!product?.images?.length) return "/assets/img/w1_top.webp";
  const primary = product.images.find((im) => im.isPrimary) || product.images[0];
  return primary?.url || "/assets/img/w1_top.webp";
}

export function extractYouTubeEmbedUrl(url) {
  if (!url) return "";
  try {
    const u = new URL(url.trim());
    let id = "";
    if (u.hostname.includes("youtu.be")) {
      id = u.pathname.replace(/^\/+/, "").split("/")[0];
    } else if (u.pathname.startsWith("/shorts/")) {
      id = u.pathname.split("/")[2] || "";
    } else if (u.pathname.startsWith("/embed/")) {
      id = u.pathname.split("/")[2] || "";
    } else {
      id = u.searchParams.get("v") || "";
    }
    if (!/^[a-zA-Z0-9_-]{6,20}$/.test(id)) return "";
    return `https://www.youtube-nocookie.com/embed/${id}?rel=0`;
  } catch {
    return "";
  }
}

export function calcDiscountPercent(originalPrice, sellingPrice) {
  const orig = Number(originalPrice);
  const sell = Number(sellingPrice);
  if (!Number.isFinite(orig) || !Number.isFinite(sell) || orig <= sell || orig <= 0) return 0;
  return Math.round(((orig - sell) / orig) * 100);
}
