// Licensed under Spatial Sites key SS-121-ZFPD67. Redistribution prohibited. https://spatialsites.co/licence
// Spatial Horology: renders every section from data.js, then sets the motion up with GSAP and ScrollTrigger.
// Scroll, swipe and tap carry everything; hover only adds polish on a desktop.
import { products, site, money, EXAMPLE, STORE } from "./data.js";
import { GEO } from "./geometry.js";
import { initCart, addToCart } from "./cart.js";

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const img = (name, w) => `assets/img/${name}${w ? `-${w}` : ""}.webp`;
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
const hero = products[0];
const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
const STACKED = "(max-width: 899px), (max-width: 1199px) and (orientation: portrait)";
const title = (p) => p.name;

/* ---------- Content ---------- */

// The house's mark (the lozenge applied under twelve on every dial) beside its name.
const MARK = `<svg class="mark" viewBox="0 0 20 28" aria-hidden="true"><path d="M10 1 19 14 10 27 1 14Z"/><path d="M10 6v16"/></svg>`;
$("[data-announce]").textContent = site.announcement;
$$("[data-logo]").forEach((a) => { a.innerHTML = `${MARK}<span>${esc(site.name)}</span>`; a.setAttribute("aria-label", `${site.name}, back to the top`); });
$("[data-name]").textContent = site.name;
$("[data-menu-links]").innerHTML = site.menu.map(([t, h]) => `<li><a href="${h}">${esc(t)}</a></li>`).join("");

const type = $("[data-hero-type]");
type.setAttribute("aria-label", site.hero.lines.map((l) => l.join(" ")).join(" "));
type.innerHTML = site.hero.lines.map(([a, b], i) =>
  `<span class="line" aria-hidden="true"><span class="w l"><span>${esc(a)}</span></span>` +
  `<span class="w r"><span${i === 1 ? ' class="it"' : ""}>${esc(b)}</span></span></span>`).join("");
$("[data-hero-words]").innerHTML = site.hero.words.map((w) => `<span>${esc(w)}</span>`).join("");
$("[data-hero-tags]").innerHTML = site.hero.tags.map((p) => `<span class="tag">${esc(p)}</span>`).join("");
site.hero.cards.forEach((c, i) => {
  const f = $(`[data-card="${i}"]`);
  const im = $("img", f);
  im.src = img(c.image, 512);
  im.srcset = `${img(c.image, 512)} 512w, ${img(c.image)} 1024w`;
  im.sizes = "(max-width: 767px) 30vw, 15vw";
  im.alt = c.alt;
  $("figcaption", f).innerHTML = `<b>${esc(c.caption)}</b>${c.sub ? `<span>${esc(c.sub)}</span>` : ""}`;
});

// The travelling watch: the signature watch without its hands, and its three hands, each rendered alone, turned to
// the visitor's own time over it.
const flyer = $("[data-flyer]");
const watchImg = $("[data-watch]");
const shadowImg = $("[data-shadow]");
const heroBase = `${hero.id}_top_nohands`;
watchImg.src = img(heroBase);
watchImg.srcset = `${img(heroBase, 512)} 512w, ${img(heroBase)} 1024w`;
watchImg.sizes = "(max-width: 767px) 62vw, 46vh";
shadowImg.src = img(heroBase, 512);
watchImg.alt = hero.alt;
flyer.style.setProperty("--dx", `${hero.dial.x}%`);
flyer.style.setProperty("--dy", `${hero.dial.y}%`);
flyer.style.setProperty("--hd", `${GEO[hero.id].hands.d}%`);
flyer.style.setProperty("--gd", `${hero.ring.top.d}%`);
for (const k of ["hour", "minute", "second"]) {
  const h = $(`[data-${k}]`);
  h.src = img(`${hero.id}_hand_${k}`, 384);
  h.srcset = `${img(`${hero.id}_hand_${k}`, 384)} 384w, ${img(`${hero.id}_hand_${k}`)} 768w`;
  h.sizes = "(max-width: 767px) 26vw, 20vh";
}

// Collection
$("[data-col-label]").textContent = site.collection.label;
$("[data-col-title]").innerHTML = site.collection.lines.map((l, i) => `<span${i ? ' class="it"' : ""}>${esc(l)}</span> `).join("");
$("[data-col-note]").textContent = EXAMPLE ? site.collection.note : "";
$("[data-col-watches]").innerHTML = products.map((p) =>
  `<img data-for="${p.id}" alt="${esc(p.alt)}" decoding="async" ` +
  `data-src="${img(`${p.id}_cushion`, 768)}" data-srcset="${img(`${p.id}_cushion`, 768)} 768w, ${img(`${p.id}_cushion`)} 1536w">`).join("");
const carousel = $("[data-carousel]");
carousel.innerHTML = products.map((p, i) => `<li class="card${i === 0 ? " is-active" : ""}" data-id="${p.id}">
    <button class="card-pick" type="button" aria-pressed="${i === 0}" aria-label="See the ${esc(p.name)} close up">
      <span class="card-img"><img src="${img(`${p.id}_top`, 512)}" alt="${esc(p.alt)}" loading="lazy" decoding="async"></span>
      <span class="card-txt"><span class="card-tag">${esc(p.tag)}</span><span class="card-name">${esc(p.name)}</span><span class="card-price">${money(p.price)}</span></span>
    </button>
    <button class="btn btn-line" type="button" data-add="${p.id}" aria-label="Add the ${esc(p.name)} to the bag">Add<span class="long"> to bag</span></button>
  </li>`).join("");
const tagsFor = (p) => `<span class="tag">${esc(p.name)}</span><span class="tag tag-quiet">${esc(p.tag)}</span>`;
$("[data-col-tags]").innerHTML = tagsFor(hero);

// The zoom's callouts: a line and a label on a wide screen, a numbered dot and a list on a phone.
const M = site.macro.points.map((m) => ({ ...m, ...GEO[hero.id].points[m.at] }));
$("[data-zlines]").innerHTML = M.map(() => `<g><path pathLength="1" stroke-dasharray="1" stroke-dashoffset="1"/><circle r="3" opacity="0"/></g>`).join("");
$("[data-zlabels]").innerHTML = M.map((m) => `<span class="zoom-label${m.side === "left" ? " is-left" : ""}">${esc(m.label)}</span>`).join("");
$("[data-zdots]").innerHTML = M.map((m, i) => `<span class="zoom-dot">${i + 1}</span>`).join("");
$("[data-zlist]").innerHTML = M.map((m) => `<li>${esc(m.label)}</li>`).join("");

// The statement, with an empty place in its first line where the box lands.
const st = site.statement;
$("[data-say-labels]").innerHTML = st.labels.map((l) => `<span>${esc(l)}</span>`).join("");
const sayType = $("[data-say-type]");
sayType.innerHTML = st.lines.map((line) => `<span class="st-line">${line.map((w) => {
  if (w === "{box}") return `<span class="st-box" data-st-box></span>`;
  if (w === "{br}") return `<span class="st-br"></span>`;
  const m = /^\{img:(\d)\}$/.exec(w);
  if (!m) return `<span class="st-word">${esc(w)}</span>`;
  const it = st.images[Number(m[1])];
  return `<span class="st-img"><img src="${img(it.src, 512)}" alt="${esc(it.alt)}" loading="lazy" decoding="async" style="object-position:${it.focus}"></span>`;
}).join(" ")}</span>`).join("");
sayType.setAttribute("aria-label", st.lines.map((l) => l.filter((w) => !w.startsWith("{")).join(" ")).join(" "));
const sayWatchP = products.find((p) => p.id === st.watch) || hero;
const sayWatch = $("[data-say-watch]");
sayWatch.src = img(`${sayWatchP.id}_top`);
sayWatch.srcset = `${img(`${sayWatchP.id}_top`, 512)} 512w, ${img(`${sayWatchP.id}_top`)} 1024w`;
sayWatch.sizes = "(max-width: 767px) 34vw, 58vh";

// The box: the signature watch already lies in it, so the camera hands the watch on its cushion to the watch in the
// box, dial on dial (GEO.box is where that dial sits on the box picture).
const boxc = $("[data-boxc]");
$("[data-boxc-img]").alt = "The box, open, black lacquer lined in ivory suede, with the Calibre Ouvert on its roll";
const BOX_CASE = { x: GEO.box.x / 100, y: GEO.box.y / 100, d: GEO.box.d / 100 };

// The atelier
$("[data-atelier-label]").textContent = site.atelier.label;
$("[data-atelier-title]").textContent = site.atelier.title;
$("[data-atelier]").innerHTML = site.atelier.items.map((it, i) => `<li>
  <figure><img src="${img(it.image, 512)}" srcset="${img(it.image, 512)} 512w, ${img(it.image)} 1024w" sizes="(max-width: 767px) 92vw, 25vw" alt="" loading="lazy" decoding="async"></figure>
  <p class="atelier-n">${String(i + 1).padStart(2, "0")}</p><h3>${esc(it.title)}</h3><p>${esc(it.text)}</p></li>`).join("");

// Trust
const ICONS = {
  box: `<path d="M6 15h28v17H6z"/><path d="M6 15 9 8h22l3 7"/><path d="M15 22h10"/>`,
  swap: `<path d="M8 15h22l-5-5M32 25H10l5 5"/>`,
  bench: `<circle cx="20" cy="20" r="11"/><path d="M20 13v7l4 3"/><path d="M20 5v3M20 32v3M5 20h3M32 20h3"/>`,
  pen: `<path d="M8 32l3-9L27 7l6 6-16 16z"/><path d="M23 11l6 6"/>`,
};
$("[data-trust]").innerHTML = site.trust.map((t) => `<li><svg viewBox="0 0 40 40" aria-hidden="true">${ICONS[t.icon]}</svg><h3>${esc(t.title)}</h3><p>${esc(t.text)}</p></li>`).join("");

// Email and footer
$$("[data-email-title]").forEach((e) => { e.textContent = site.email.title; });
$$("[data-email-offer]").forEach((e) => { e.textContent = site.email.offer; });
$$("[data-email-button]").forEach((e) => { e.textContent = site.email.button; });
$("[data-footer-line]").textContent = site.footer.line;
$("[data-footer-links]").innerHTML = site.footer.links.map(([t, h]) => `<li><a href="${esc(h)}">${esc(t)}</a></li>`).join("");
$("[data-year]").textContent = String(new Date().getFullYear());

/* ---------- Top bar, menu, toast ---------- */

const topbar = $("[data-topbar]");
const onScroll = () => topbar.classList.toggle("is-solid", scrollY > 80);
addEventListener("scroll", onScroll, { passive: true });
onScroll();

const menu = $("[data-menu]");
const menuBtn = $("[data-menu-open]");
function setMenu(open) {
  menu.hidden = !open;
  menuBtn.setAttribute("aria-expanded", String(open));
  document.documentElement.style.overflow = open ? "hidden" : "";
  if (open) $("[data-menu-close]").focus(); else menuBtn.focus();
}
menuBtn.addEventListener("click", () => setMenu(true));
$("[data-menu-close]").addEventListener("click", () => setMenu(false));
menu.addEventListener("click", (e) => { if (e.target.closest("a")) setMenu(false); });
addEventListener("keydown", (e) => { if (e.key === "Escape" && !menu.hidden) setMenu(false); });

let toastT = 0;
function toast(t) {
  const el = $("[data-toast]");
  el.textContent = t;
  el.classList.add("is-on");
  clearTimeout(toastT);
  toastT = setTimeout(() => el.classList.remove("is-on"), 2800);
}
initCart(toast);

/* ---------- Live hands ---------- */

// The hands keep the visitor's own time. The seconds hand beats six times a second, as a mechanical movement's
// does, rather than gliding like a quartz sweep.
const H = $("[data-hour]"), Mi = $("[data-minute]"), Se = $("[data-second]");
let handsAt = null; // set by the card recorder, so a film shows the same time on every take
function tick() {
  const d = handsAt || new Date();
  const s = d.getSeconds() + (reduce ? 0 : Math.floor((d.getMilliseconds() / 1000) * 6) / 6);
  const m = d.getMinutes() + s / 60;
  const h = (d.getHours() % 12) + m / 60;
  H.style.transform = `rotate(${(h * 30).toFixed(2)}deg)`;
  Mi.style.transform = `rotate(${(m * 6).toFixed(2)}deg)`;
  Se.style.transform = `rotate(${(s * 6).toFixed(2)}deg)`;
}
tick();
{
  let visible = true;
  new IntersectionObserver(([e]) => { visible = e.isIntersecting; }).observe($("[data-stage]"));
  const loop = () => { if (visible && !document.hidden && !handsAt) tick(); requestAnimationFrame(loop); };
  if (reduce) setInterval(() => visible && tick(), 1000); else requestAnimationFrame(loop);
}

/* ---------- Collection: the cushions in depth ---------- */

// The model in front stands full size on the slot; the next ones wait smaller behind it on the right, and the one it
// replaces steps back and to the left as it fades. The ring loops, so after the last the first comes round again.
const watches = () => $$("[data-col-watches] img");
function loadCushions() {
  for (const im of watches()) if (im.dataset.src) { im.srcset = im.dataset.srcset; im.src = im.dataset.src; delete im.dataset.src; }
}
const N = products.length;
// p is where the scroll has the ring; off is what a hand adds to it (a swipe or a drag), drawn on top of the scroll.
const ring3 = { p: 0, spread: 0, off: 0 };
let active = 0;
function drawRing() {
  const ims = watches();
  ims.forEach((im, i) => {
    let d = (((i - (ring3.p + ring3.off)) % N) + N) % N;           // 0 .. N, how far behind the front this one is
    if (d > N / 2) d -= N;                              // ... or how far it has gone, as a negative number
    const ad = Math.abs(d);
    const front = ad < 1 ? 1 - ad : 0;
    const k = Math.min(ad, 2.4);
    const s = 1 - k * 0.24;
    const x = d >= 0 ? d * 30 : d * 62;                 // % of the slot: behind and right, or back and left
    const y = -k * 7;
    const o = ad < 0.001 ? 1 : Math.max(0, 1 - ad * (d >= 0 ? 0.62 : 0.85)) * ring3.spread;
    im.style.transform = `translate3d(${x.toFixed(2)}%, ${y.toFixed(2)}%, 0) scale(${s.toFixed(4)})`;
    im.style.opacity = (front > 0 ? Math.max(o, front * 1) : o).toFixed(3);
    im.style.zIndex = String(50 - Math.round(ad * 10));
    im.style.visibility = o < 0.01 && front <= 0 ? "hidden" : "";
  });
  const now = ((Math.round(ring3.p + ring3.off) % N) + N) % N;
  if (now !== active) {
    active = now;
    const p = products[now];
    $$(".card", carousel).forEach((c, i) => {
      const on = i === now;
      c.classList.toggle("is-active", on);
      $(".card-pick", c).setAttribute("aria-pressed", String(on));
    });
    $("[data-col-tags]").innerHTML = tagsFor(p);
    const card = $$(".card", carousel)[now];
    if (card) carousel.scrollTo({ left: Math.max(0, card.offsetLeft - 2), behavior: reduce ? "auto" : "smooth" });
  }
}
// Choosing a model: with the scene on scroll, the page scrolls to where that model is in front; without it, it turns.
let modelY = null;
function choose(id) {
  const i = products.findIndex((x) => x.id === id);
  if (i < 0) return;
  loadCushions();
  if (modelY) { goTo(modelY(i)); return; }
  ring3.p = i;
  ring3.spread = 1;
  drawRing();
}
carousel.addEventListener("click", (e) => {
  const add = e.target.closest("[data-add]");
  if (add) { addToCart(add.dataset.add); return; }
  const pick = e.target.closest(".card-pick");
  if (pick) openLook(products.findIndex((p) => p.id === pick.closest(".card").dataset.id), pick);
});
const step = () => ($(".card", carousel)?.getBoundingClientRect().width || 220) + 14;
const prev = $("[data-prev]"), next = $("[data-next]");
prev.addEventListener("click", () => carousel.scrollBy({ left: -step(), behavior: "smooth" }));
next.addEventListener("click", () => carousel.scrollBy({ left: step(), behavior: "smooth" }));
const arrows = () => {
  prev.disabled = carousel.scrollLeft < 4;
  next.disabled = carousel.scrollLeft + carousel.clientWidth > carousel.scrollWidth - 4;
};
carousel.addEventListener("scroll", arrows, { passive: true });
addEventListener("resize", arrows);
arrows();
carousel.addEventListener("keydown", (e) => {
  if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
  const cards = $$(".card-pick", carousel);
  const i = cards.indexOf(document.activeElement);
  if (i < 0) return;
  e.preventDefault();
  const n = cards[Math.max(0, Math.min(cards.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)))];
  n.focus();
  n.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "smooth" });
});

/* ---------- The cushions by hand: swipe for the next, tap for a close look ---------- */

const fine = matchMedia("(hover: hover) and (pointer: fine)").matches;
$("[data-col-hint]").textContent = fine ? "Click to view · drag for more" : "Tap to view · swipe for more";
// By hand the ring turns itself, in step with the finger, and glides onto the next model; only once it has
// settled does the page move under it, in one silent jump to where the scroll shows that model in front, so the
// scroll and the ring agree again. (Scrolling the page there instead drew the pinned stage blank on an iPhone.)
let ringTween = null;
let commitRing = () => { ring3.p = Math.round(ring3.p + ring3.off); ring3.off = 0; drawRing(); };
function settleRing(target) {
  ringTween?.kill();
  const to = target - ring3.p;
  const g = window.gsap;
  if (!g || reduce) { ring3.off = to; commitRing(); return; }
  ringTween = g.to(ring3, { off: to, duration: 0.65, ease: "power3.out", onUpdate: drawRing, onComplete: () => { ringTween = null; commitRing(); } });
}
// The next or previous model, round the ring.
const stepRing = (dir) => settleRing(Math.round(ring3.p + ring3.off) + dir);
{
  const colStage = $("[data-col-stage]");
  let start = null;
  colStage.addEventListener("pointerdown", (e) => {
    if (e.button > 0) return;
    ringTween?.kill();
    ringTween = null;
    start = { x: e.clientX, y: e.clientY, id: e.pointerId, pos: ring3.p + ring3.off, w: $("[data-slot]").getBoundingClientRect().width };
  });
  colStage.addEventListener("pointermove", (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x;
    if (Math.abs(dx) < 6) return;
    // About half the slot's width of finger is one model; the ring follows the finger, a little stiffer past one.
    let k = -dx / (start.w * 0.5);
    if (Math.abs(k) > 1) k = Math.sign(k) * (1 + (Math.abs(k) - 1) * 0.35);
    ring3.off = start.pos + k - ring3.p;
    drawRing();
  });
  const end = (e) => {
    if (!start || e.pointerId !== start.id) return;
    const dx = e.clientX - start.x, dy = e.clientY - start.y, from = start.pos;
    start = null;
    if (e.type === "pointercancel" || Math.abs(dx) <= Math.abs(dy)) {
      if (Math.abs(ring3.off) > 0.001) settleRing(Math.round(from));
      if (e.type === "pointercancel") return;
    }
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) { settleRing(Math.round(from) + (dx < 0 ? 1 : -1)); return; }
    if (Math.abs(dx) > 6) { settleRing(Math.round(from)); return; }
    if (Math.abs(dx) > 8 || Math.abs(dy) > 8) return;
    // A tap: the watch in front opens close up; the ones waiting either side come to the front.
    const r = $("[data-slot]").getBoundingClientRect();
    const u = (e.clientX - r.left) / r.width;
    if (u > 0.84) stepRing(1);
    else if (u < 0.16) stepRing(-1);
    else if (e.clientY > r.top && e.clientY < r.bottom) openLook(active, null);
  };
  colStage.addEventListener("pointerup", end);
  colStage.addEventListener("pointercancel", end);
  // A sideways swipe on a trackpad turns the ring too.
  let wheelAt = 0, wheelX = 0;
  colStage.addEventListener("wheel", (e) => {
    if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return;
    e.preventDefault();
    wheelX += e.deltaX;
    const now = performance.now();
    if (now - wheelAt < 550) return;
    if (Math.abs(wheelX) > 40) { stepRing(wheelX > 0 ? 1 : -1); wheelAt = now; wheelX = 0; }
  }, { passive: false });
}

/* ---------- The close look ---------- */

// One screen per watch: the dial large, the facts and Add to cart, with nothing to scroll. Sideways moves to the
// next watch; any scroll up or down puts it away and leaves the page exactly where it was, to scroll on from.
let lenis = null;
const look = $("[data-look]");
const lookImg = $("[data-look-img]");
const lookMedia = $("[data-look-media]");
let lookAt = -1, lookFrom = null, lookOpen = false, closedAt = -1e9;
$("[data-look-hint]").textContent = fine ? "Scroll to keep browsing" : "Swipe up to keep browsing";
$("[data-look-dots]").innerHTML = products.map(() => "<span></span>").join("");
// The dial at about two thirds of the picture area, so the watch reads close up and the strap runs off the edges.
function placeLookImg() {
  const p = products[lookAt];
  if (!p) return;
  const h = p.head || { x: 50, y: 50, d: 40 };
  const mw = lookMedia.clientWidth, mh = lookMedia.clientHeight;
  const w = (0.64 * Math.min(mw, mh * 1.05)) / (h.d / 100);
  Object.assign(lookImg.style, {
    width: `${w.toFixed(1)}px`, left: `${(mw / 2 - (h.x / 100) * w).toFixed(1)}px`, top: `${(mh / 2 - (h.y / 100) * w * 1.5).toFixed(1)}px`,
    transformOrigin: `${h.x}% ${h.y}%`,
  });
}
function fillLook(i) {
  lookAt = i;
  const p = products[i];
  const base = `${p.id}_top`;
  lookImg.src = img(base);
  lookImg.srcset = `${img(base, 512)} 512w, ${img(base)} 1024w`;
  lookImg.sizes = "(max-width: 899px) 140vw, 60vw";
  lookImg.alt = p.alt;
  $("[data-look-house]").textContent = p.tag;
  $("[data-look-name]").textContent = p.name;
  $("[data-look-price]").textContent = money(p.price);
  $("[data-look-ex]").textContent = EXAMPLE ? "Example price" : "";
  $("[data-look-specs]").innerHTML = (p.specs || []).map((s) => `<li>${esc(s)}</li>`).join("");
  $("[data-look-add]").setAttribute("aria-label", `Add the ${title(p)} to the bag`);
  $$("[data-look-dots] span").forEach((d, k) => d.classList.toggle("on", k === i));
  placeLookImg();
}
function openLook(i, from) {
  if (i < 0) return;
  lookFrom = from || document.activeElement;
  fillLook(i);
  look.hidden = false;
  lookOpen = true;
  lenis?.stop();
  requestAnimationFrame(() => { placeLookImg(); look.classList.add("is-open"); });
  setTimeout(() => $(".look-x").focus({ preventScroll: true }), 60);
}
function closeLook() {
  if (!lookOpen) return;
  lookOpen = false;
  closedAt = performance.now();
  look.classList.remove("is-open");
  // The gesture that closed it only closes it: the page waits a moment before it scrolls again.
  setTimeout(() => { if (!lookOpen) lenis?.start(); }, 350);
  setTimeout(() => { if (!lookOpen) look.hidden = true; }, 380);
  lookFrom?.focus?.({ preventScroll: true });
}
function stepLook(dir) {
  const i = (((lookAt + dir) % N) + N) % N;
  if (reduce || !lookImg.animate) { fillLook(i); return; }
  lookImg.animate([{ translate: "0 0", opacity: 1 }, { translate: `${-dir * 18}% 0`, opacity: 0 }], { duration: 170, easing: "ease-in" }).onfinish = () => {
    fillLook(i);
    lookImg.animate([{ translate: `${dir * 18}% 0`, opacity: 0 }, { translate: "0 0", opacity: 1 }], { duration: 320, easing: "cubic-bezier(0.22, 1, 0.36, 1)" });
  };
}
$$("[data-look-close]").forEach((b) => b.addEventListener("click", closeLook));
$("[data-look-prev]").addEventListener("click", () => stepLook(-1));
$("[data-look-next]").addEventListener("click", () => stepLook(1));
$("[data-look-add]").addEventListener("click", () => addToCart(products[lookAt].id));
addEventListener("resize", () => lookOpen && placeLookImg());
// While the cart is open over it, the cart has the scroll.
const cartOpen = () => !$("[data-drawer]").hidden;
addEventListener("wheel", (e) => {
  if (!lookOpen && performance.now() - closedAt < 350) { e.preventDefault(); return; }
  if (!lookOpen || cartOpen()) return;
  e.preventDefault();
  if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
    if (Math.abs(e.deltaX) > 24 && performance.now() - (look.wheelAt || 0) > 550) { look.wheelAt = performance.now(); stepLook(e.deltaX > 0 ? 1 : -1); }
    return;
  }
  if (Math.abs(e.deltaY) > 2) closeLook();
}, { passive: false });
{
  let t0 = null, mode = "";
  addEventListener("touchstart", (e) => {
    t0 = null;
    if (!lookOpen || cartOpen()) return;
    t0 = { x: e.touches[0].clientX, y: e.touches[0].clientY };
    mode = "";
  }, { passive: true });
  addEventListener("touchmove", (e) => {
    // The swipe that closed it is held to the end, so the page stays where it was.
    if (!t0 || (!lookOpen && mode !== "v") || cartOpen()) return;
    const dx = e.touches[0].clientX - t0.x, dy = e.touches[0].clientY - t0.y;
    e.preventDefault();
    if (mode) return;
    if (Math.abs(dy) > 14 && Math.abs(dy) > Math.abs(dx) * 1.1) { mode = "v"; closeLook(); }
    else if (Math.abs(dx) > 14 && Math.abs(dx) > Math.abs(dy)) mode = "h";
  }, { passive: false });
  addEventListener("touchend", (e) => {
    if (!t0) return;
    if (!lookOpen) { t0 = null; return; }
    const dx = e.changedTouches[0].clientX - t0.x;
    if (mode === "h" && Math.abs(dx) > 40) stepLook(dx < 0 ? 1 : -1);
    t0 = null;
  });
}
addEventListener("keydown", (e) => {
  if (!lookOpen || cartOpen()) return;
  if (e.key === "Escape" || ["ArrowDown", "ArrowUp", "PageDown", "PageUp"].includes(e.key)) { e.preventDefault(); closeLook(); return; }
  if (e.key === "ArrowRight" || e.key === "ArrowLeft") { e.preventDefault(); stepLook(e.key === "ArrowRight" ? 1 : -1); return; }
  if (e.key === "Tab") {
    const f = $$("button:not([tabindex='-1'])", $(".look-panel"));
    const k = f.indexOf(document.activeElement);
    if (e.shiftKey && k <= 0) { e.preventDefault(); f[f.length - 1].focus(); }
    else if (!e.shiftKey && k === f.length - 1) { e.preventDefault(); f[0].focus(); }
  }
});

/* ---------- Email: inline and the pop-up ---------- */

const POP = "spatial-horology.pop";
const seen = () => { try { return localStorage.getItem(POP) === "1"; } catch { return false; } };
const markSeen = () => { try { localStorage.setItem(POP, "1"); } catch { /* fine */ } };
const pop = $("[data-pop]");
let popFrom = null;
let filming = false; // the card recorder is driving the page: no pop-up over the film
function openPop() {
  if (filming || seen() || !pop.hidden || !$("[data-menu]").hidden || !$("[data-drawer]").hidden) return;
  markSeen();
  popFrom = document.activeElement;
  pop.hidden = false;
  requestAnimationFrame(() => pop.classList.add("is-open"));
  setTimeout(() => $(".pop-x").focus(), 60);
}
function closePop() {
  pop.classList.remove("is-open");
  setTimeout(() => { pop.hidden = true; }, 420);
  popFrom?.focus?.();
}
$$("[data-pop-close]").forEach((b) => b.addEventListener("click", closePop));
addEventListener("keydown", (e) => { if (e.key === "Escape" && !pop.hidden) closePop(); });
if (!seen()) {
  const timer = setTimeout(openPop, 20000);
  const half = () => {
    const max = document.documentElement.scrollHeight - innerHeight;
    if (max > 0 && scrollY / max >= 0.5) { clearTimeout(timer); removeEventListener("scroll", half); openPop(); }
  };
  addEventListener("scroll", half, { passive: true });
}
$$("[data-signup]").forEach((f) => f.addEventListener("submit", (e) => {
  e.preventDefault();
  const v = f.email.value.trim();
  const note = $(".form-note", f);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v)) { note.textContent = "Please enter a valid email address."; f.email.focus(); return; }
  markSeen();
  if (STORE.signupUrl) {
    fetch(STORE.signupUrl, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ email: v }) })
      .then((r) => { note.textContent = r.ok ? site.email.thanks : "That did not go through. Please try again."; if (r.ok) f.reset(); })
      .catch(() => { note.textContent = "That did not go through. Please try again."; });
    return;
  }
  note.textContent = `${site.email.thanks} (The form is not connected yet, so nothing was sent.)`;
  f.reset();
}));

/* ---------- In-page links ---------- */

// The collection sits at the end of the pinned stage, so its link scrolls to where the stage lets go.
let collectionY = null;
let goTo = (y) => scrollTo({ top: y, behavior: reduce ? "auto" : "smooth" });
document.addEventListener("click", (e) => {
  const a = e.target.closest('a[href^="#"]');
  if (!a) return;
  const id = a.getAttribute("href");
  const el = id.length > 1 && $(id);
  if (!el) return;
  e.preventDefault();
  const y = id === "#collection" && collectionY ? collectionY() : el.getBoundingClientRect().top + scrollY;
  setTimeout(() => goTo(y), menu.hidden ? 0 : 30);
});

/* ---------- Motion ---------- */

const gsap = window.gsap;
const ST = window.ScrollTrigger;
function still() {
  // No motion library, or the visitor prefers less motion: a plain page with simple fades.
  document.documentElement.classList.add("no-motion");
  $("[data-collection]").classList.add("is-live");
  loadCushions();
  ring3.spread = 1;
  drawRing();
  $$("[data-card]").forEach((c) => { c.style.display = "none"; });
  $("[data-st-box]").appendChild(boxc);
  $("[data-collection]").after($("[data-say]"));
  sayWatch.remove();
  const io = new IntersectionObserver((es) => es.forEach((e) => {
    if (e.isIntersecting) { e.target.style.transition = "opacity 700ms"; e.target.style.opacity = "1"; io.unobserve(e.target); }
  }), { rootMargin: "0px 0px -10% 0px" });
  $$(".say, .trust, .signup, .collection").forEach((el) => { el.style.opacity = "0"; io.observe(el); });
}

if (!gsap || !ST || reduce) {
  still();
} else {
  gsap.registerPlugin(ST);
  ST.config({ ignoreMobileResize: true });

  // Lenis smooths the wheel on a desktop; phones and tablets keep their own touch scrolling.
  if (window.Lenis && matchMedia("(hover: hover) and (pointer: fine)").matches) {
    lenis = new window.Lenis({ duration: 1.1, smoothWheel: true });
    lenis.on("scroll", ST.update);
    gsap.ticker.add((t) => lenis.raf(t * 1000));
    gsap.ticker.lagSmoothing(0);
    goTo = (y) => lenis.scrollTo(y);
  }

  const stage = $("[data-stage]");
  const coll = $("[data-collection]");
  const slot = $("[data-slot]");
  const tilt = $("[data-tilt]");
  const ring = hero.ring;
  gsap.set(flyer, { transformOrigin: `${ring.top.x}% ${ring.top.y}%` });
  gsap.set(shadowImg, { xPercent: 2, yPercent: 2.6 });
  gsap.set(coll, { autoAlpha: 1 });
  gsap.set([".col-copy", "[data-col-tags]", "[data-col-hint]"], { autoAlpha: 0, x: 60 });
  gsap.set("[data-col-watches]", { autoAlpha: 0 });
  gsap.set("[data-cushion-base]", { y: "90vh", autoAlpha: 0 });
  gsap.set("[data-hero-tags]", { autoAlpha: 0, y: -10 });

  // Where the watch lands: its dial ring over the dial on the cushion picture.
  const target = () => {
    const s = stage.getBoundingClientRect(), r = slot.getBoundingClientRect();
    const fx = flyer.offsetLeft, fy = flyer.offsetTop, fw = flyer.offsetWidth, fh = flyer.offsetHeight;
    const sx = fx + (ring.top.x / 100) * fw, sy = fy + (ring.top.y / 100) * fh, sd = (ring.top.d / 100) * fw;
    const tx = r.left - s.left + (ring.cushion.x / 100) * r.width, ty = r.top - s.top + (ring.cushion.y / 100) * r.height;
    const td = (ring.cushion.d / 100) * r.width;
    return { x: tx - sx, y: ty - sy, scale: td / sd };
  };

  // Load in: the type rises line by line, the watch drops onto the page, its shadow comes after.
  const lines = $$(".hero-type .w > span");
  gsap.timeline({ delay: 0.1 })
    .from(lines, { yPercent: 112, duration: 0.8, stagger: 0.12, ease: "power3.out" }, 0)
    .from(tilt, { y: -46, scale: 1.08, autoAlpha: 0, duration: 1, ease: "power3.out" }, 0.15)
    .from(shadowImg, { opacity: 0, duration: 0.9 }, 0.55)
    .from("[data-hero-words]", { autoAlpha: 0, y: 10, duration: 0.6 }, 0.6);

  // Desktop hover: the watch tilts to the pointer, the type, shadow and watch part at three speeds.
  if (matchMedia("(hover: hover) and (pointer: fine)").matches) {
    gsap.set(tilt, { transformPerspective: 900 });
    const q = {
      rx: gsap.quickTo(tilt, "rotationX", { duration: 0.8, ease: "power3.out" }),
      ry: gsap.quickTo(tilt, "rotationY", { duration: 0.8, ease: "power3.out" }),
      wx: gsap.quickTo(tilt, "x", { duration: 0.9, ease: "power3.out" }),
      wy: gsap.quickTo(tilt, "y", { duration: 0.9, ease: "power3.out" }),
      sx: gsap.quickTo(shadowImg, "x", { duration: 1.1, ease: "power3.out" }),
      sy: gsap.quickTo(shadowImg, "y", { duration: 1.1, ease: "power3.out" }),
      tx: gsap.quickTo(type, "x", { duration: 1.4, ease: "power3.out" }),
      ty: gsap.quickTo(type, "y", { duration: 1.4, ease: "power3.out" }),
    };
    stage.addEventListener("pointermove", (e) => {
      if (stage.dataset.phase !== "hero") return;
      const r = stage.getBoundingClientRect();
      const nx = (e.clientX - r.left) / r.width - 0.5, ny = (e.clientY - r.top) / r.height - 0.5;
      q.rx(-ny * 12); q.ry(nx * 12);
      q.wx(nx * 22); q.wy(ny * 16);
      q.sx(-nx * 12); q.sy(-ny * 8);
      q.tx(nx * 8); q.ty(ny * 6);
    });
    stage.addEventListener("pointerleave", () => Object.values(q).forEach((f) => f(0)));
  }
  stage.dataset.phase = "hero";

  // One timeline, one camera: details, onto the cushion, the collection, the zoom, out, the box, the statement.
  const colStage = $("[data-col-stage]");
  const dark = $("[data-dark]");
  const say = $("[data-say]");
  const stBox = $("[data-st-box]");
  const navh = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--navh")) || 64;
  // The slot's untransformed place in the stage, and the case on its cushion picture.
  const slotGeo = () => {
    const s0 = stage.getBoundingClientRect(), cs = colStage.getBoundingClientRect();
    const x = cs.left - s0.left + slot.offsetLeft, y = cs.top - s0.top + slot.offsetTop, w = slot.offsetWidth, h = slot.offsetHeight;
    const R = ring.cushion;
    return { x, y, w, h, cx: x + (R.x / 100) * w, cy: y + (R.y / 100) * h, cd: (R.d / 100) * w };
  };
  let phoneNow = false;
  const zoomIn = () => {
    const W = stage.clientWidth, H = stage.clientHeight, g = slotGeo();
    const d = phoneNow ? 0.8 * W : Math.min(0.6 * H, 0.42 * W);
    const tx = W / 2, ty = H / 2 + (phoneNow ? -0.1 * H : navh() * 0.3);
    return { s: d / g.cd, x: tx - g.cx, y: ty - g.cy, tx, ty, g };
  };
  const zoomOut = () => {
    const W = stage.clientWidth, H = stage.clientHeight, g = slotGeo();
    const d = phoneNow ? 0.42 * W : 0.27 * H;
    const tx = W / 2, ty = H / 2 + navh() * 0.4;
    return { s: d / g.cd, x: tx - g.cx, y: ty - g.cy, tx, ty, d };
  };
  // The box composite: its resting size and place, and the three states it moves through.
  const boxBase = () => {
    const W = stage.clientWidth, H = stage.clientHeight;
    const B = phoneNow ? 0.84 * W : Math.min(0.66 * H, 0.5 * W);
    return { B, L: W / 2 - B / 2, T: H / 2 + navh() * 0.4 - B / 2 };
  };
  const boxFrom = () => {
    const o = zoomOut(), b = boxBase();
    const k = o.d / (BOX_CASE.d * b.B);
    return { scale: k, x: o.tx - b.L - k * BOX_CASE.x * b.B, y: o.ty - b.T - k * BOX_CASE.y * b.B };
  };
  const boxTo = () => {
    const b = boxBase(), s0 = stage.getBoundingClientRect(), r = stBox.getBoundingClientRect();
    return { scale: r.width / b.B, x: r.left - s0.left - b.L, y: r.top - s0.top - b.T };
  };
  const placeBox = () => { const b = boxBase(); Object.assign(boxc.style, { width: `${b.B}px`, left: `${b.L}px`, top: `${b.T}px` }); };
  // The callouts at the zoomed-in view.
  const placeZoom = () => {
    const W = stage.clientWidth, H = stage.clientHeight, z = zoomIn(), g = z.g;
    const svg = $("[data-zlines]");
    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    const gs = $$("[data-zlines] g"), ps = $$(".zoom-label"), ds = $$(".zoom-dot");
    const per = { left: 0, right: 0 };
    M.forEach((m, i) => {
      const px = g.x + (m.x / 100) * g.w, py = g.y + (m.y / 100) * g.h;
      const x = z.tx + (px - g.cx) * z.s, y = z.ty + (py - g.cy) * z.s;
      ds[i].style.left = `${x}px`;
      ds[i].style.top = `${y}px`;
      const left = m.side === "left";
      const k = per[m.side]++;
      const ex = left ? W * 0.2 : W * 0.8;
      const ey = H * (0.32 + k * 0.2);
      const bend = left ? ex + 40 : ex - 40;
      $("path", gs[i]).setAttribute("d", `M${x.toFixed(1)} ${y.toFixed(1)} L${bend.toFixed(1)} ${ey.toFixed(1)} L${(left ? ex - 2 : ex + 2).toFixed(1)} ${ey.toFixed(1)}`);
      $("circle", gs[i]).setAttribute("cx", x.toFixed(1));
      $("circle", gs[i]).setAttribute("cy", y.toFixed(1));
      ps[i].style.left = `${left ? ex - 6 : ex + 6}px`;
      ps[i].style.top = `${ey}px`;
    });
  };

  const mm = gsap.matchMedia();
  mm.add({ desk: "(min-width: 1200px)", tab: "(min-width: 768px) and (max-width: 1199px)", phone: "(max-width: 767px)", stacked: STACKED }, (ctx) => {
    const { phone, tab, stacked } = ctx.conditions;
    phoneNow = phone;
    placeBox();
    placeZoom();
    const per = phone ? 62 : tab ? 70 : 78; // pin length per unit of the timeline, in % of the screen
    const cardFrom = (side) => ({ x: side * (phone ? 55 : 60) + "vw", rotation: side * 18, autoAlpha: 0 });
    gsap.set(slot, { transformOrigin: `${ring.cushion.x}% ${ring.cushion.y}%` });
    gsap.set([".zoom-label", ".zoom-dot", ".zoom-list li"], { autoAlpha: 0 });
    gsap.set(boxc, { autoAlpha: 0 });
    gsap.set(say, { autoAlpha: 0 });
    gsap.set(".say-labels", { autoAlpha: 0, y: 10 });
    gsap.set(".st-img", { scale: 0 });
    gsap.set(sayWatch, { autoAlpha: 0 });
    const L = {};
    const tl = gsap.timeline({
      defaults: { ease: "none" },
      scrollTrigger: {
        trigger: stage, start: "top top", end: () => `+=${Math.round((tl.duration() * per * stage.clientHeight) / 100)}`,
        pin: true, scrub: 0.8, invalidateOnRefresh: true, anticipatePin: 1,
        onRefresh: () => { placeBox(); placeZoom(); },
      },
    });
    // Read from where the scrubbed timeline really is, which trails the scroll a little.
    tl.eventCallback("onUpdate", () => {
      const t = tl.time();
      stage.dataset.phase = t < 0.05 ? "hero" : "scroll";
      coll.classList.toggle("is-live", t > L.live - 0.05 && t < L.zoom + 0.2);
      topbar.classList.toggle("on-dark", t > L.zoom + 0.55 && t < L.out + 0.45);
      if (t > 1) loadCushions();
    });
    collectionY = () => { const s0 = tl.scrollTrigger; return s0.start + (L.hold / tl.duration()) * (s0.end - s0.start); };
    window.__markers = () => {
      const s0 = tl.scrollTrigger, at = (k) => Math.round(s0.start + (L[k] / tl.duration()) * (s0.end - s0.start));
      return Object.fromEntries(Object.keys(L).map((k) => [k, at(k)]).concat([["end", Math.round(s0.end)]]));
    };

    // Details: the watch steps back, two cards fly in from the edges, the pills arrive.
    tl.to(flyer, { scale: 0.9, duration: 1 }, 0)
      .fromTo("[data-card='0']", cardFrom(-1), { x: 0, rotation: -6, autoAlpha: 1, duration: 0.8, ease: "power2.out" }, 0.05)
      .fromTo("[data-card='1']", cardFrom(1), { x: 0, rotation: 5, autoAlpha: 1, duration: 0.8, ease: "power2.out" }, 0.18)
      .to("[data-hero-tags]", { autoAlpha: 1, y: 0, duration: 0.4 }, 0.3)
      .to({}, { duration: 0.35 })
      // Onto the cushion: the type rises away with the page, the cards leave, the watch becomes the photograph.
      .addLabel("move")
      .to(type, { yPercent: -70, autoAlpha: 0, duration: 0.8, ease: "power1.in" }, "move")
      .to(["[data-hero-tags]", "[data-hero-words]"], { autoAlpha: 0, duration: 0.3 }, "move")
      .to("[data-card='0']", { y: "-110vh", rotation: -14, duration: 0.8, ease: "power1.in" }, "move")
      .to("[data-card='1']", { y: "-130vh", rotation: 12, duration: 0.8, ease: "power1.in" }, "move+=0.05")
      .to("[data-card]", { autoAlpha: 0, duration: 0.2 }, "move+=0.7")
      .set("[data-cushion-base]", { autoAlpha: 1 }, "move+=0.2")
      .to("[data-cushion-base]", { y: 0, duration: 0.8, ease: "power3.out" }, "move+=0.2")
      .to(flyer, { x: () => target().x, y: () => target().y, scale: () => target().scale, duration: 1.0, ease: "power2.inOut" }, "move+=0.1")
      .to(shadowImg, { opacity: 0, duration: 0.5 }, "move+=0.4")
      .to("[data-col-watches]", { autoAlpha: 1, duration: 0.3, onStart: () => { loadCushions(); drawRing(); } }, "move+=0.78")
      .to(flyer, { autoAlpha: 0, duration: 0.3 }, "move+=0.82")
      .set("[data-cushion-base]", { autoAlpha: 0 }, "move+=1.12")
      .to(".col-copy", { autoAlpha: 1, x: 0, duration: 0.7, ease: "power2.out" }, stacked ? "move+=0.8" : "move+=0.55")
      .to(["[data-col-tags]", "[data-col-hint]"], { autoAlpha: 1, x: 0, duration: 0.5, ease: "power2.out" }, "move+=1.05");
    L.live = tl.duration();
    // The others come in from behind, then the ring turns once round: each model comes to the front and settles,
    // and the one it replaces goes back and left. It ends with the first in front again, ready for the zoom.
    tl.to(ring3, { spread: 1, duration: 0.35, onUpdate: drawRing }, L.live);
    L.hold = L.live + 0.35;
    const STEP = 0.55, REST = 0.18;
    const at = [L.hold];
    for (let i = 1; i <= N; i++) {
      const t0 = L.hold + (i - 1) * (STEP + REST) + REST;
      tl.to(ring3, { p: i, duration: STEP, ease: "power2.inOut", onUpdate: drawRing }, t0);
      at.push(t0 + STEP);
    }
    tl.to(ring3, { spread: 0, duration: 0.3, onUpdate: drawRing }, at[N] + 0.1);
    const ringEnd = at[N] + 0.45;
    tl.to({}, { duration: ringEnd - tl.duration() > 0 ? ringEnd - tl.duration() : 0.01 });
    // Once a swipe has settled, the scroll goes to where that model is in front, at once, and the scrubbed timeline is
    // finished there too, so the ring does not move again.
    commitRing = () => {
      const T = Math.round(ring3.p + ring3.off), i = ((T % N) + N) % N;
      const y = Math.round(modelY(i));
      ring3.off = 0;
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
      else window.scrollTo(0, y);
      ST.update();
      tl.scrollTrigger.getTween()?.progress(1);
      tl.progress(Math.min(1, Math.max(0, (y - tl.scrollTrigger.start) / (tl.scrollTrigger.end - tl.scrollTrigger.start))));
      drawRing();
    };
    modelY = (i) => {
      const s0 = tl.scrollTrigger, y = (t) => s0.start + (t / tl.duration()) * (s0.end - s0.start);
      // The first model is in front at both ends of the turn: take the nearer.
      if (i === 0) return Math.abs(scrollY - y(at[0])) < Math.abs(scrollY - y(at[N])) ? y(at[0]) : y(at[N]);
      return y(at[i]);
    };

    // The zoom: the copy goes, the camera goes into the watch on its cushion and the room goes dark.
    L.zoom = tl.duration();
    tl.to([".col-copy", "[data-col-tags]", "[data-col-hint]"], { autoAlpha: 0, x: 40, duration: 0.35 }, L.zoom)
      .to(slot, { x: () => zoomIn().x, y: () => zoomIn().y, scale: () => zoomIn().s, duration: 1.1, ease: "power2.inOut" }, L.zoom)
      .to(dark, { opacity: 1, duration: 0.6 }, L.zoom + 0.35);
    // The callouts, one by one.
    const c0 = L.zoom + 1.0;
    $$("[data-zlines] g").forEach((g, i) => {
      const at = c0 + i * 0.32;
      tl.to($("circle", g), { attr: { opacity: 1 }, duration: 0.1 }, at)
        .to($("path", g), { attr: { "stroke-dashoffset": 0 }, duration: 0.35, ease: "power1.out" }, at)
        .to($$(".zoom-label")[i], { autoAlpha: 1, duration: 0.2 }, at + 0.25)
        .to($$(".zoom-dot")[i], { autoAlpha: 1, duration: 0.2 }, at)
        .to($$(".zoom-list li")[i], { autoAlpha: 1, duration: 0.2 }, at + 0.05);
    });
    L.calls = c0 + M.length * 0.32 + 0.3;
    tl.to({}, { duration: 0.5 }, L.calls);

    // Out again: the callouts go, the camera pulls back to the watch on its cushion, the room comes back.
    L.out = tl.duration();
    // The circles fade by their own attribute: an inline opacity left by autoAlpha would show them over the hero on
    // the way back up.
    tl.to([".zoom-label", ".zoom-dot", ".zoom-list li", "[data-zlines] path"], { autoAlpha: 0, duration: 0.25 }, L.out)
      .to("[data-zlines] circle", { attr: { opacity: 0 }, duration: 0.25 }, L.out)
      .to(slot, { x: () => zoomOut().x, y: () => zoomOut().y, scale: () => zoomOut().s, duration: 1.0, ease: "power2.inOut" }, L.out)
      .to(dark, { opacity: 0, duration: 0.6 }, L.out + 0.2);

    // Into the box: the box comes up round the watch, which ends on its pillow, and the box is seen whole.
    L.box = tl.duration();
    tl.fromTo(boxc, { autoAlpha: 0, scale: () => boxFrom().scale, x: () => boxFrom().x, y: () => boxFrom().y },
      { autoAlpha: 1, duration: 0.3 }, L.box)
      .to(slot, { autoAlpha: 0, duration: 0.3 }, L.box + 0.05)
      .to(boxc, { scale: 1, x: 0, y: 0, duration: 1.0, ease: "power2.inOut" }, L.box + 0.15)
      .to({}, { duration: 0.35 });

    // The statement: the box goes into its place in the first line and the words come up round it.
    L.say = tl.duration();
    tl.set(say, { autoAlpha: 1 }, L.say)
      .to(boxc, { scale: () => boxTo().scale, x: () => boxTo().x, y: () => boxTo().y, duration: 1.0, ease: "power2.inOut" }, L.say);
    $$(".st-word, .st-img", sayType).forEach((w, i) => {
      const at = L.say + 0.35 + i * 0.12;
      if (w.classList.contains("st-img")) tl.to(w, { scale: 1, duration: 0.6, ease: "back.out(1.6)" }, at);
      else tl.to(w, { opacity: 1, duration: 0.3 }, at);
    });
    tl.to(".say-labels", { autoAlpha: 1, y: 0, duration: 0.4 }, L.say + 0.9)
      .fromTo(sayWatch, { autoAlpha: 1, xPercent: 70, yPercent: 50, rotation: 6 }, { xPercent: 0, yPercent: 0, rotation: -12, duration: 1.0, ease: "power2.out" }, L.say + 1.0);
    L.end = tl.duration() + 0.4;
    tl.to({}, { duration: 0.4 });

    // The card: the watch between the words, onto its cushion, the ring turning twice, into the movement with its
    // callouts, out again and into its box, and the box into the statement. __seek(q) draws any instant of it.
    const FILM = [[0, 0], [0.07, 0], [0.3, L.hold], [0.44, at[2]], [0.58, L.zoom], [0.7, L.calls], [0.86, L.say], [1, L.end]];
    window.__seek = async (q) => {
      filming = true;
      handsAt = new Date(2026, 0, 1, 10, 9, 20 + q * 12);
      tick();
      let k = 1;
      while (k < FILM.length - 1 && q > FILM[k][0]) k++;
      const [q0, t0] = FILM[k - 1], [q1, t1] = FILM[k];
      const u = q1 > q0 ? Math.min(1, Math.max(0, (q - q0) / (q1 - q0))) : 1;
      const t = t0 + (t1 - t0) * (u * u * (3 - 2 * u));
      const s0 = tl.scrollTrigger, y = Math.round(s0.start + (t / tl.duration()) * (s0.end - s0.start));
      if (lenis) lenis.scrollTo(y, { immediate: true, force: true }); else window.scrollTo(0, y);
      ST.update();
      s0.getTween()?.progress(1);
      tl.progress(t / tl.duration());
      loadCushions();
      await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)));
    };
    window.__seek.seconds = 12;
    window.__seek.acts = 1;
    window.__seek.fps = 30;
    window.__seek.aspect = "16/9";
    window.__poster = () => window.__seek(0);
    return () => {
      coll.classList.remove("is-live"); topbar.classList.remove("on-dark"); modelY = null;
      commitRing = () => { ring3.p = Math.round(ring3.p + ring3.off); ring3.off = 0; drawRing(); };
    };
  });

  // Trust and the sign-up come up as they arrive.
  gsap.utils.toArray(".trust li, .signup-inner > *").forEach((el, i) => {
    gsap.from(el, { autoAlpha: 0, y: 18, duration: 0.7, ease: "power2.out", delay: (i % 4) * 0.06, scrollTrigger: { trigger: el, start: "top 92%", once: true } });
  });

  addEventListener("load", () => ST.refresh());
  addEventListener("orientationchange", () => setTimeout(() => ST.refresh(), 250));
  // The fonts change the type's size, so the pins are measured again once they are in.
  document.fonts?.ready.then(() => ST.refresh());
}

// Ready for a recording once the type and the hero's pictures are in and the watch has landed.
Promise.all([document.fonts?.ready, ...[watchImg, H, Mi, Se].map((im) => (im.complete ? 0 : new Promise((r) => { im.onload = r; im.onerror = r; })))])
  .then(() => setTimeout(() => document.body.classList.add("canvas-ready"), reduce ? 0 : 1600));

// The gleam on the crystal follows the pointer over the hero.
if (fine && !reduce) {
  const gl = $("[data-glint]");
  $("[data-stage]").addEventListener("pointermove", (e) => {
    gl.style.setProperty("--gx", `${(e.clientX / innerWidth) * 100}%`);
    gl.style.setProperty("--gy", `${(e.clientY / innerHeight) * 100}%`);
  });
}
