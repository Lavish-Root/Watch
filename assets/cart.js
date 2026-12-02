// Licensed under Spatial Sites key SS-121-ZFPD67. Redistribution prohibited. https://spatialsites.co/licence
// The bag: kept in this browser only, in a drawer (from the right on a desktop, a sheet on a phone).
// Nothing here is sent anywhere. STORE.checkoutUrl in data.js is where Checkout goes once a shop is connected.
import { products, money, EXAMPLE, STORE } from "./data.js";

const KEY = "spatial-horology.bag";
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

let items = read();
let lastFocus = null;
let say = () => {};

function read() {
  try { return JSON.parse(localStorage.getItem(KEY) || "[]").filter((i) => products.some((p) => p.id === i.id)); } catch { return []; }
}
function save() {
  try { localStorage.setItem(KEY, JSON.stringify(items)); } catch { /* a private window: the bag lives for this visit */ }
}
const count = () => items.reduce((n, i) => n + i.qty, 0);
const total = () => items.reduce((n, i) => n + products.find((p) => p.id === i.id).price * i.qty, 0);

// The dial, cropped from the watch's top picture: its centre and width are in geometry.js.
const dialCrop = (p) => {
  const h = p.head;
  const w = 100 / (h.d / 100) * 1.25;
  return `width:${w.toFixed(1)}%;left:${(50 - (h.x / 100) * w).toFixed(1)}%;top:${(50 - (h.y / 100) * w * 1.5).toFixed(1)}%`;
};

function render() {
  const n = count();
  $("[data-cart-count]").textContent = String(n);
  $("[data-cart-count]").classList.toggle("is-on", n > 0);
  $("[data-cart-open]").setAttribute("aria-label", `Bag, ${n} item${n === 1 ? "" : "s"}`);
  const list = $("[data-cart-items]");
  list.innerHTML = items.length
    ? items.map((i) => {
      const p = products.find((x) => x.id === i.id);
      return `<li data-key="${p.id}">
        <div class="thumb"><img src="assets/img/${p.id}_top-512.webp" alt="" style="${dialCrop(p)}"></div>
        <div><p class="nm">${esc(p.name)}</p><p class="pr">${money(p.price)}</p></div>
        <div class="qty"><button type="button" data-dec aria-label="One fewer ${esc(p.name)}">&minus;</button><span>${i.qty}</span><button type="button" data-inc aria-label="One more ${esc(p.name)}">+</button></div>
      </li>`;
    }).join("")
    : `<li class="drawer-empty">Your bag is empty.</li>`;
  $("[data-cart-subtotal]").textContent = money(total());
  $("[data-cart-note]").textContent = EXAMPLE ? "Example prices. Delivery is insured and free." : "Delivery is insured and free.";
}

export function addToCart(id) {
  const hit = items.find((i) => i.id === id);
  if (hit) hit.qty += 1; else items.push({ id, qty: 1 });
  save();
  render();
  const b = $("[data-cart-count]");
  b.classList.remove("bump"); void b.offsetWidth; b.classList.add("bump");
  openCart();
}

export function openCart() {
  const d = $("[data-drawer]");
  lastFocus = document.activeElement;
  d.hidden = false;
  requestAnimationFrame(() => d.classList.add("is-open"));
  document.documentElement.style.overflow = "hidden";
  setTimeout(() => $(".drawer-head [data-cart-close]").focus(), 50);
}
function closeCart() {
  const d = $("[data-drawer]");
  d.classList.remove("is-open");
  document.documentElement.style.overflow = "";
  setTimeout(() => { d.hidden = true; }, 420);
  lastFocus?.focus?.();
}

export function initCart(toast) {
  say = toast || say;
  $("[data-checkout]").addEventListener("click", () => {
    if (!items.length) { say("Your bag is empty."); return; }
    if (STORE.checkoutUrl) { location.href = STORE.checkoutUrl; return; }
    say("Checkout is not connected yet, so nothing was sent.");
  });
  $("[data-cart-open]").addEventListener("click", openCart);
  $$("[data-cart-close]").forEach((b) => b.addEventListener("click", closeCart));
  $("[data-cart-items]").addEventListener("click", (e) => {
    const li = e.target.closest("li[data-key]");
    if (!li) return;
    const it = items.find((i) => i.id === li.dataset.key);
    if (e.target.closest("[data-inc]")) it.qty += 1;
    else if (e.target.closest("[data-dec]")) it.qty -= 1;
    else return;
    items = items.filter((i) => i.qty > 0);
    save();
    render();
  });
  addEventListener("keydown", (e) => { if (e.key === "Escape" && !$("[data-drawer]").hidden) closeCart(); });
  render();
}
