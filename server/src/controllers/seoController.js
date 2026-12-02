import { env } from "../config/env.js";
import { Product } from "../models/Product.js";
import { Category } from "../models/Category.js";
import { asyncHandler } from "../utils/asyncHandler.js";

export const getRobotsTxt = asyncHandler(async (_req, res) => {
  res.type("text/plain").send(
    [
      "User-agent: *",
      "Allow: /",
      "Disallow: /admin",
      "Disallow: /api/",
      `Sitemap: ${env.siteUrl}/sitemap.xml`,
    ].join("\n")
  );
});

export const getSitemapXml = asyncHandler(async (_req, res) => {
  const [products, categories] = await Promise.all([
    Product.find({ isActive: true }).select("slug updatedAt").lean(),
    Category.find({ isActive: true }).select("slug updatedAt").lean(),
  ]);

  const staticPaths = ["/", "/collections", "/about", "/contact", "/orders"];
  const urls = [
    ...staticPaths.map((p) => ({ loc: `${env.siteUrl}${p}`, priority: p === "/" ? "1.0" : "0.7" })),
    ...categories.map((c) => ({
      loc: `${env.siteUrl}/collections/${c.slug}`,
      lastmod: c.updatedAt?.toISOString(),
      priority: "0.8",
    })),
    ...products.map((p) => ({
      loc: `${env.siteUrl}/products/${p.slug}`,
      lastmod: p.updatedAt?.toISOString(),
      priority: "0.9",
    })),
  ];

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls
  .map(
    (u) =>
      `  <url><loc>${u.loc}</loc>${u.lastmod ? `<lastmod>${u.lastmod}</lastmod>` : ""}<priority>${u.priority}</priority></url>`
  )
  .join("\n")}
</urlset>`;

  res.type("application/xml").send(xml);
});
