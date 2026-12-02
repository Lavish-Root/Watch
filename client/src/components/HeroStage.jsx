import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import Lenis from "lenis";
import { ArrowRight, ChevronLeft, ChevronRight, X } from "lucide-react";
import { GEO, MACRO_CALLOUTS } from "../assets/geometry";
import { useCart } from "../context/CartContext";
import { formatINR } from "../services/format";

gsap.registerPlugin(ScrollTrigger);

const FALLBACK_STAGE_WATCHES = [
  {
    geometryKey: "w1",
    slug: "calibre-ouvert-rose-gold",
    name: "Calibre Ouvert",
    sellingPrice: 42500,
    originalPrice: 48500,
    discountPercent: 12,
    tagline: "Open-worked",
    alt: "An open-worked watch in rose gold on black calf, its wheels, rubies and balance seen through the dial",
    specs: [
      { label: "Case", value: "Rose gold, 41 mm" },
      { label: "Movement", value: "Hand-wound, open-worked" },
      { label: "Crystal", value: "Sapphire crystal" },
      { label: "Strap", value: "Black calf strap" },
    ],
  },
  {
    geometryKey: "w2",
    slug: "heure-ivoire-enamel",
    name: "Heure Ivoire",
    sellingPrice: 27200,
    originalPrice: 32000,
    discountPercent: 15,
    tagline: "Enamel dial",
    alt: "A yellow gold dress watch with an ivory enamel dial, gold indices and a blued seconds hand",
    specs: [
      { label: "Case", value: "Yellow gold, 38 mm" },
      { label: "Dial", value: "Ivory enamel dial" },
      { label: "Hands", value: "Blued seconds hand" },
      { label: "Strap", value: "Chestnut calf strap" },
    ],
  },
  {
    geometryKey: "w3",
    slug: "minuit-steel-sunray",
    name: "Minuit",
    sellingPrice: 22400,
    originalPrice: 28000,
    discountPercent: 20,
    tagline: "Steel bracelet",
    alt: "A steel watch with a midnight blue sunray dial on a three-row steel bracelet",
    specs: [
      { label: "Case", value: "Steel, 40 mm" },
      { label: "Dial", value: "Midnight sunray dial" },
      { label: "Bracelet", value: "Three-row bracelet" },
      { label: "Hands", value: "Dauphine hands" },
    ],
  },
  {
    geometryKey: "w4",
    slug: "foret-emerald-gold",
    name: "Forêt",
    sellingPrice: 30600,
    originalPrice: 36000,
    discountPercent: 15,
    tagline: "Sunray dial",
    alt: "A yellow gold watch with a forest green sunray dial on green calf",
    specs: [
      { label: "Case", value: "Yellow gold, 39 mm" },
      { label: "Dial", value: "Forest sunray dial" },
      { label: "Indices", value: "Applied gold indices" },
      { label: "Strap", value: "Green calf strap" },
    ],
  },
  {
    geometryKey: "w5",
    slug: "saumon-small-seconds",
    name: "Saumon",
    sellingPrice: 23600,
    originalPrice: 29500,
    discountPercent: 20,
    tagline: "Small seconds",
    alt: "A steel watch with a salmon sunray dial and small seconds at six on grey suede",
    specs: [
      { label: "Case", value: "Steel, 39 mm" },
      { label: "Dial", value: "Salmon sunray dial" },
      { label: "Subdial", value: "Small seconds at six" },
      { label: "Strap", value: "Grey suede strap" },
    ],
  },
  {
    geometryKey: "w6",
    slug: "nuit-noire-obsidian",
    name: "Nuit Noire",
    sellingPrice: 25500,
    originalPrice: 34000,
    discountPercent: 25,
    tagline: "Black case",
    alt: "A black-cased watch with a black dial, gold hands and indices on black calf",
    specs: [
      { label: "Case", value: "Black case, 42 mm" },
      { label: "Dial", value: "Matte black dial" },
      { label: "Hands", value: "Gold hands and indices" },
      { label: "Strap", value: "Black calf, gold stitch" },
    ],
  },
];

const imgUrl = (name, w) => `/assets/img/${name}${w ? `-${w}` : ""}.webp`;

export function HeroStage({ liveProducts = [] }) {
  const { addToCart } = useCart();

  // Merge live MongoDB prices/stock/names onto the 6 preserved geometry renders (w1..w6)
  const stageWatches = useMemo(() => {
    const byGeo = new Map(
      liveProducts.filter((p) => p.geometryKey && GEO[p.geometryKey]).map((p) => [p.geometryKey, p])
    );
    return FALLBACK_STAGE_WATCHES.map((fb) => {
      const live = byGeo.get(fb.geometryKey);
      return live ? { ...fb, ...live, geometryKey: fb.geometryKey } : fb;
    });
  }, [liveProducts]);

  const stageRef = useRef(null);
  const flyerRef = useRef(null);
  const tiltRef = useRef(null);
  const watchImgRef = useRef(null);
  const shadowImgRef = useRef(null);
  const hourRef = useRef(null);
  const minuteRef = useRef(null);
  const secondRef = useRef(null);
  const glintRef = useRef(null);
  const heroTypeRef = useRef(null);

  const collRef = useRef(null);
  const colStageRef = useRef(null);
  const slotRef = useRef(null);
  const colWatchesRef = useRef(null);
  const carouselRef = useRef(null);

  const darkRef = useRef(null);
  const zLinesRef = useRef(null);
  const zLabelsRef = useRef(null);
  const zDotsRef = useRef(null);
  const zListRef = useRef(null);

  const sayRef = useRef(null);
  const sayTypeRef = useRef(null);
  const sayWatchRef = useRef(null);
  const stBoxRef = useRef(null);
  const boxcRef = useRef(null);

  const lenisRef = useRef(null);
  const ringRef = useRef({ p: 0, spread: 0, off: 0 });
  const activeRef = useRef(0);
  const ringTweenRef = useRef(null);
  const commitRingRef = useRef(() => {});

  const [activeIndex, setActiveIndex] = useState(0);
  const [lookIndex, setLookIndex] = useState(-1);
  const lookOpen = lookIndex >= 0;
  const lookMediaRef = useRef(null);
  const lookImgRef = useRef(null);

  const activeWatch = stageWatches[activeIndex] || stageWatches[0];
  const lookWatch = lookIndex >= 0 ? stageWatches[lookIndex] : null;
  const reduceMotion =
    typeof window !== "undefined" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const finePointer =
    typeof window !== "undefined" && window.matchMedia("(hover: hover) and (pointer: fine)").matches;

  const drawRing = useCallback(() => {
    const container = colWatchesRef.current;
    if (!container) return;
    const ims = [...container.querySelectorAll("img")];
    const N = stageWatches.length;
    const r = ringRef.current;
    ims.forEach((im, i) => {
      let d = (((i - (r.p + r.off)) % N) + N) % N;
      if (d > N / 2) d -= N;
      const ad = Math.abs(d);
      const front = ad < 1 ? 1 - ad : 0;
      const k = Math.min(ad, 2.4);
      const s = 1 - k * 0.24;
      const x = d >= 0 ? d * 30 : d * 62;
      const y = -k * 7;
      const o = ad < 0.001 ? 1 : Math.max(0, 1 - ad * (d >= 0 ? 0.62 : 0.85)) * r.spread;
      im.style.transform = `translate3d(${x.toFixed(2)}%, ${y.toFixed(2)}%, 0) scale(${s.toFixed(4)})`;
      im.style.opacity = (front > 0 ? Math.max(o, front) : o).toFixed(3);
      im.style.zIndex = String(50 - Math.round(ad * 10));
      im.style.visibility = o < 0.01 && front <= 0 ? "hidden" : "";
    });
    const now = ((Math.round(r.p + r.off) % N) + N) % N;
    if (now !== activeRef.current) {
      activeRef.current = now;
      setActiveIndex(now);
      const car = carouselRef.current;
      const card = car?.querySelectorAll(".card")[now];
      if (car && card) {
        car.scrollTo({ left: Math.max(0, card.offsetLeft - 2), behavior: reduceMotion ? "auto" : "smooth" });
      }
    }
  }, [stageWatches.length, reduceMotion]);

  const loadCushions = useCallback(() => {
    const container = colWatchesRef.current;
    if (!container) return;
    for (const im of container.querySelectorAll("img")) {
      if (im.dataset.src) {
        im.srcset = im.dataset.srcset;
        im.src = im.dataset.src;
        delete im.dataset.src;
      }
    }
  }, []);

  // Live 6 Hz mechanical watch hands on w1
  useEffect(() => {
    let rafId = 0;
    let timerId = 0;
    let visible = true;
    const stage = stageRef.current;
    const tick = () => {
      if (!hourRef.current || !minuteRef.current || !secondRef.current) return;
      const d = new Date();
      const s = d.getSeconds() + (reduceMotion ? 0 : Math.floor((d.getMilliseconds() / 1000) * 6) / 6);
      const m = d.getMinutes() + s / 60;
      const h = (d.getHours() % 12) + m / 60;
      hourRef.current.style.transform = `rotate(${(h * 30).toFixed(2)}deg)`;
      minuteRef.current.style.transform = `rotate(${(m * 6).toFixed(2)}deg)`;
      secondRef.current.style.transform = `rotate(${(s * 6).toFixed(2)}deg)`;
    };
    tick();

    const io = new IntersectionObserver(([e]) => {
      visible = e.isIntersecting;
    });
    if (stage) io.observe(stage);

    if (reduceMotion) {
      timerId = window.setInterval(() => visible && tick(), 1000);
    } else {
      const loop = () => {
        if (visible && !document.hidden) tick();
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);
    }

    return () => {
      io.disconnect();
      cancelAnimationFrame(rafId);
      clearInterval(timerId);
    };
  }, [reduceMotion]);

  // Preserved GSAP ScrollTrigger pinned stage + Lenis smooth scroll
  // Uses useLayoutEffect + insulated .stage-pin-host wrapper so React 18 unmount never conflicts with GSAP .pin-spacer.
  useLayoutEffect(() => {
    const stage = stageRef.current;
    const topbar = document.querySelector("[data-topbar]");
    if (!stage) return;

    if (reduceMotion) {
      document.documentElement.classList.add("no-motion");
      collRef.current?.classList.add("is-live");
      loadCushions();
      ringRef.current.spread = 1;
      drawRing();
      return () => {
        document.documentElement.classList.remove("no-motion");
      };
    }

    let lenis = null;
    let onTick = null;
    let onMove = null;
    let onLeave = null;

    const ctx = gsap.context(() => {
      if (finePointer) {
        lenis = new Lenis({ duration: 1.1, smoothWheel: true });
        lenisRef.current = lenis;
        lenis.on("scroll", ScrollTrigger.update);
        onTick = (t) => lenis.raf(t * 1000);
        gsap.ticker.add(onTick);
        gsap.ticker.lagSmoothing(0);
      }

      const flyer = flyerRef.current;
      const tilt = tiltRef.current;
      const shadowImg = shadowImgRef.current;
      const type = heroTypeRef.current;
      const coll = collRef.current;
      const colStage = colStageRef.current;
      const slot = slotRef.current;
      const dark = darkRef.current;
      const say = sayRef.current;
      const sayType = sayTypeRef.current;
      const sayWatch = sayWatchRef.current;
      const stBox = stBoxRef.current;
      const boxc = boxcRef.current;
      const ring = { top: GEO.w1.top, cushion: GEO.w1.cushion };
      const N = stageWatches.length;

      gsap.set(flyer, { transformOrigin: `${ring.top.x}% ${ring.top.y}%` });
      gsap.set(shadowImg, { xPercent: 2, yPercent: 2.6 });

      const lines = stage.querySelectorAll(".hero-type .w > span");
      gsap
        .timeline({ delay: 0.08 })
        .from(lines, { yPercent: 112, duration: 0.8, stagger: 0.12, ease: "power3.out" }, 0)
        .from(tilt, { y: -46, scale: 1.08, autoAlpha: 0, duration: 1, ease: "power3.out" }, 0.12)
        .from(shadowImg, { opacity: 0, duration: 0.9 }, 0.5)
        .from(["[data-hero-words]", "[data-hero-ctas]"], { autoAlpha: 0, y: 10, duration: 0.6 }, 0.55);

      if (finePointer) {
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
        onMove = (e) => {
          if (glintRef.current) {
            glintRef.current.style.setProperty("--gx", `${(e.clientX / window.innerWidth) * 100}%`);
            glintRef.current.style.setProperty("--gy", `${(e.clientY / window.innerHeight) * 100}%`);
          }
          if (stage.dataset.phase !== "hero") return;
          const r = stage.getBoundingClientRect();
          const nx = (e.clientX - r.left) / r.width - 0.5;
          const ny = (e.clientY - r.top) / r.height - 0.5;
          q.rx(-ny * 12);
          q.ry(nx * 12);
          q.wx(nx * 22);
          q.wy(ny * 16);
          q.sx(-nx * 12);
          q.sy(-ny * 8);
          q.tx(nx * 8);
          q.ty(ny * 6);
        };
        onLeave = () => Object.values(q).forEach((f) => f(0));
        stage.addEventListener("pointermove", onMove);
        stage.addEventListener("pointerleave", onLeave);
      }
      stage.dataset.phase = "hero";

      const BOX_CASE = { x: GEO.box.x / 100, y: GEO.box.y / 100, d: GEO.box.d / 100 };
      const M = MACRO_CALLOUTS.map((m) => ({ ...m, ...GEO.w1.points[m.at] }));
      const navh = () => parseFloat(getComputedStyle(document.documentElement).getPropertyValue("--navh")) || 66;
      let phoneNow = false;

      const target = () => {
        const s = stage.getBoundingClientRect();
        const r = slot.getBoundingClientRect();
        const fx = flyer.offsetLeft;
        const fy = flyer.offsetTop;
        const fw = flyer.offsetWidth;
        const fh = flyer.offsetHeight;
        const sx = fx + (ring.top.x / 100) * fw;
        const sy = fy + (ring.top.y / 100) * fh;
        const sd = (ring.top.d / 100) * fw;
        const tx = r.left - s.left + (ring.cushion.x / 100) * r.width;
        const ty = r.top - s.top + (ring.cushion.y / 100) * r.height;
        const td = (ring.cushion.d / 100) * r.width;
        return { x: tx - sx, y: ty - sy, scale: td / sd };
      };

      const slotGeo = () => {
        const s0 = stage.getBoundingClientRect();
        const cs = colStage.getBoundingClientRect();
        const x = cs.left - s0.left + slot.offsetLeft;
        const y = cs.top - s0.top + slot.offsetTop;
        const w = slot.offsetWidth;
        const h = slot.offsetHeight;
        const R = ring.cushion;
        return { x, y, w, h, cx: x + (R.x / 100) * w, cy: y + (R.y / 100) * h, cd: (R.d / 100) * w };
      };
      const zoomIn = () => {
        const W = stage.clientWidth;
        const H = stage.clientHeight;
        const g = slotGeo();
        const d = phoneNow ? 0.8 * W : Math.min(0.6 * H, 0.42 * W);
        const tx = W / 2;
        const ty = H / 2 + (phoneNow ? -0.1 * H : navh() * 0.3);
        return { s: d / g.cd, x: tx - g.cx, y: ty - g.cy, tx, ty, g };
      };
      const zoomOut = () => {
        const W = stage.clientWidth;
        const H = stage.clientHeight;
        const g = slotGeo();
        const d = phoneNow ? 0.42 * W : 0.27 * H;
        const tx = W / 2;
        const ty = H / 2 + navh() * 0.4;
        return { s: d / g.cd, x: tx - g.cx, y: ty - g.cy, tx, ty, d };
      };
      const boxBase = () => {
        const W = stage.clientWidth;
        const H = stage.clientHeight;
        const B = phoneNow ? 0.84 * W : Math.min(0.66 * H, 0.5 * W);
        return { B, L: W / 2 - B / 2, T: H / 2 + navh() * 0.4 - B / 2 };
      };
      const boxFrom = () => {
        const o = zoomOut();
        const b = boxBase();
        const k = o.d / (BOX_CASE.d * b.B);
        return { scale: k, x: o.tx - b.L - k * BOX_CASE.x * b.B, y: o.ty - b.T - k * BOX_CASE.y * b.B };
      };
      const boxTo = () => {
        const b = boxBase();
        const s0 = stage.getBoundingClientRect();
        const r = stBox.getBoundingClientRect();
        return { scale: r.width / b.B, x: r.left - s0.left - b.L, y: r.top - s0.top - b.T };
      };
      const placeBox = () => {
        const b = boxBase();
        Object.assign(boxc.style, { width: `${b.B}px`, left: `${b.L}px`, top: `${b.T}px` });
      };
      const placeZoom = () => {
        const W = stage.clientWidth;
        const H = stage.clientHeight;
        const z = zoomIn();
        const g = z.g;
        const svg = zLinesRef.current;
        if (!svg) return;
        svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
        const gs = [...svg.querySelectorAll("g")];
        const ps = [...zLabelsRef.current.querySelectorAll(".zoom-label")];
        const ds = [...zDotsRef.current.querySelectorAll(".zoom-dot")];
        const per = { left: 0, right: 0 };
        M.forEach((m, i) => {
          const px = g.x + (m.x / 100) * g.w;
          const py = g.y + (m.y / 100) * g.h;
          const x = z.tx + (px - g.cx) * z.s;
          const y = z.ty + (py - g.cy) * z.s;
          ds[i].style.left = `${x}px`;
          ds[i].style.top = `${y}px`;
          const left = m.side === "left";
          const k = per[m.side]++;
          const ex = left ? W * 0.2 : W * 0.8;
          const ey = H * (0.32 + k * 0.2);
          const bend = left ? ex + 40 : ex - 40;
          gs[i]
            .querySelector("path")
            .setAttribute(
              "d",
              `M${x.toFixed(1)} ${y.toFixed(1)} L${bend.toFixed(1)} ${ey.toFixed(1)} L${(left ? ex - 2 : ex + 2).toFixed(1)} ${ey.toFixed(1)}`
            );
          gs[i].querySelector("circle").setAttribute("cx", x.toFixed(1));
          gs[i].querySelector("circle").setAttribute("cy", y.toFixed(1));
          ps[i].style.left = `${left ? ex - 6 : ex + 6}px`;
          ps[i].style.top = `${ey}px`;
        });
      };

      const mm = gsap.matchMedia();

      // Mobile (< 768px): disable ScrollTrigger scroll-pinning while keeping swipe showcase active
      mm.add("(max-width: 767px)", () => {
        phoneNow = true;
        stage.dataset.phase = "hero";
        coll.classList.add("is-live");
        loadCushions();
        gsap.set([coll, ".col-copy", "[data-col-tags]", "[data-col-hint]", "[data-col-watches]", "[data-hero-tags]"], {
          autoAlpha: 1,
          x: 0,
          y: 0,
        });
        gsap.set("[data-cushion-base]", { autoAlpha: 0 });
        ringRef.current.spread = 1;
        drawRing();

        commitRingRef.current = () => {
          const T = Math.round(ringRef.current.p + ringRef.current.off);
          ringRef.current.p = ((T % N) + N) % N;
          ringRef.current.off = 0;
          drawRing();
        };

        return () => {
          coll.classList.remove("is-live");
          topbar?.classList.remove("on-dark");
        };
      });

      // Tablet & Laptop/Desktop (>= 768px): preserve full GSAP ScrollTrigger scroll choreography
      mm.add(
        {
          desk: "(min-width: 1200px)",
          tab: "(min-width: 768px) and (max-width: 1199px)",
          stacked:
            "(min-width: 768px) and (max-width: 899px), (min-width: 768px) and (max-width: 1199px) and (orientation: portrait)",
        },
        (mCtx) => {
          const { tab, stacked } = mCtx.conditions;
          phoneNow = false;
          placeBox();
          placeZoom();
          const per = tab ? 64 : 72;
          const cardFrom = (side) => ({ x: `${side * 60}vw`, rotation: side * 18, autoAlpha: 0 });
          gsap.set(coll, { autoAlpha: 1 });
          gsap.set([".col-copy", "[data-col-tags]", "[data-col-hint]"], { autoAlpha: 0, x: 60 });
          gsap.set("[data-col-watches]", { autoAlpha: 0 });
          gsap.set("[data-cushion-base]", { y: "90vh", autoAlpha: 0 });
          gsap.set("[data-hero-tags]", { autoAlpha: 0, y: -10 });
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
              trigger: stage,
              start: "top top",
              end: () => `+=${Math.round((tl.duration() * per * stage.clientHeight) / 100)}`,
              pin: true,
              scrub: 0.8,
              invalidateOnRefresh: true,
              anticipatePin: 1,
              onRefresh: () => {
                placeBox();
                placeZoom();
              },
            },
          });

          tl.eventCallback("onUpdate", () => {
            const t = tl.time();
            stage.dataset.phase = t < 0.05 ? "hero" : "scroll";
            coll.classList.toggle("is-live", t > L.live - 0.05 && t < L.zoom + 0.2);
            topbar?.classList.toggle("on-dark", t > L.zoom + 0.55 && t < L.out + 0.45);
            if (t > 1) loadCushions();
          });

          tl.to(flyer, { scale: 0.9, duration: 1 }, 0)
            .fromTo("[data-card='0']", cardFrom(-1), { x: 0, rotation: -6, autoAlpha: 1, duration: 0.8, ease: "power2.out" }, 0.05)
            .fromTo("[data-card='1']", cardFrom(1), { x: 0, rotation: 5, autoAlpha: 1, duration: 0.8, ease: "power2.out" }, 0.18)
            .to("[data-hero-tags]", { autoAlpha: 1, y: 0, duration: 0.4 }, 0.3)
            .to({}, { duration: 0.35 })
            .addLabel("move")
            .to(type, { yPercent: -70, autoAlpha: 0, duration: 0.8, ease: "power1.in" }, "move")
            .to(["[data-hero-tags]", "[data-hero-words]", "[data-hero-ctas]"], { autoAlpha: 0, duration: 0.3 }, "move")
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
          tl.to(ringRef.current, { spread: 1, duration: 0.35, onUpdate: drawRing }, L.live);
          L.hold = L.live + 0.35;
          const STEP = 0.55;
          const REST = 0.18;
          const at = [L.hold];
          for (let i = 1; i <= N; i++) {
            const t0 = L.hold + (i - 1) * (STEP + REST) + REST;
            tl.to(ringRef.current, { p: i, duration: STEP, ease: "power2.inOut", onUpdate: drawRing }, t0);
            at.push(t0 + STEP);
          }
          tl.to(ringRef.current, { spread: 0, duration: 0.3, onUpdate: drawRing }, at[N] + 0.1);
          const ringEnd = at[N] + 0.45;
          tl.to({}, { duration: ringEnd - tl.duration() > 0 ? ringEnd - tl.duration() : 0.01 });

          const modelY = (i) => {
            const s0 = tl.scrollTrigger;
            const y = (t) => s0.start + (t / tl.duration()) * (s0.end - s0.start);
            if (i === 0) return Math.abs(window.scrollY - y(at[0])) < Math.abs(window.scrollY - y(at[N])) ? y(at[0]) : y(at[N]);
            return y(at[i]);
          };

          commitRingRef.current = () => {
            const T = Math.round(ringRef.current.p + ringRef.current.off);
            const i = ((T % N) + N) % N;
            const y = Math.round(modelY(i));
            ringRef.current.off = 0;
            if (lenis) lenis.scrollTo(y, { immediate: true, force: true });
            else window.scrollTo(0, y);
            ScrollTrigger.update();
            tl.scrollTrigger.getTween()?.progress(1);
            tl.progress(Math.min(1, Math.max(0, (y - tl.scrollTrigger.start) / (tl.scrollTrigger.end - tl.scrollTrigger.start))));
            drawRing();
          };

          L.zoom = tl.duration();
          tl.to([".col-copy", "[data-col-tags]", "[data-col-hint]"], { autoAlpha: 0, x: 40, duration: 0.35 }, L.zoom)
            .to(slot, { x: () => zoomIn().x, y: () => zoomIn().y, scale: () => zoomIn().s, duration: 1.1, ease: "power2.inOut" }, L.zoom)
            .to(dark, { opacity: 1, duration: 0.6 }, L.zoom + 0.35);

          const c0 = L.zoom + 1.0;
          [...zLinesRef.current.querySelectorAll("g")].forEach((g, i) => {
            const tAt = c0 + i * 0.32;
            tl.to(g.querySelector("circle"), { attr: { opacity: 1 }, duration: 0.1 }, tAt)
              .to(g.querySelector("path"), { attr: { "stroke-dashoffset": 0 }, duration: 0.35, ease: "power1.out" }, tAt)
              .to(zLabelsRef.current.querySelectorAll(".zoom-label")[i], { autoAlpha: 1, duration: 0.2 }, tAt + 0.25)
              .to(zDotsRef.current.querySelectorAll(".zoom-dot")[i], { autoAlpha: 1, duration: 0.2 }, tAt)
              .to(zListRef.current.querySelectorAll("li")[i], { autoAlpha: 1, duration: 0.2 }, tAt + 0.05);
          });
          L.calls = c0 + M.length * 0.32 + 0.3;
          tl.to({}, { duration: 0.5 }, L.calls);

          L.out = tl.duration();
          tl.to([".zoom-label", ".zoom-dot", ".zoom-list li", "[data-zlines] path"], { autoAlpha: 0, duration: 0.25 }, L.out)
            .to("[data-zlines] circle", { attr: { opacity: 0 }, duration: 0.25 }, L.out)
            .to(slot, { x: () => zoomOut().x, y: () => zoomOut().y, scale: () => zoomOut().s, duration: 1.0, ease: "power2.inOut" }, L.out)
            .to(dark, { opacity: 0, duration: 0.6 }, L.out + 0.2);

          L.box = tl.duration();
          tl.fromTo(
            boxc,
            { autoAlpha: 0, scale: () => boxFrom().scale, x: () => boxFrom().x, y: () => boxFrom().y },
            { autoAlpha: 1, duration: 0.3 },
            L.box
          )
            .to(slot, { autoAlpha: 0, duration: 0.3 }, L.box + 0.05)
            .to(boxc, { scale: 1, x: 0, y: 0, duration: 1.0, ease: "power2.inOut" }, L.box + 0.15)
            .to({}, { duration: 0.35 });

          L.say = tl.duration();
          tl.set(say, { autoAlpha: 1 }, L.say).to(
            boxc,
            { scale: () => boxTo().scale, x: () => boxTo().x, y: () => boxTo().y, duration: 1.0, ease: "power2.inOut" },
            L.say
          );
          [...sayType.querySelectorAll(".st-word, .st-img")].forEach((w, i) => {
            const tAt = L.say + 0.35 + i * 0.12;
            if (w.classList.contains("st-img")) tl.to(w, { scale: 1, duration: 0.6, ease: "back.out(1.6)" }, tAt);
            else tl.to(w, { opacity: 1, duration: 0.3 }, tAt);
          });
          tl.to(".say-labels", { autoAlpha: 1, y: 0, duration: 0.4 }, L.say + 0.9).fromTo(
            sayWatch,
            { autoAlpha: 1, xPercent: 70, yPercent: 50, rotation: 6 },
            { xPercent: 0, yPercent: 0, rotation: -12, duration: 1.0, ease: "power2.out" },
            L.say + 1.0
          );
          tl.to({}, { duration: 0.4 });

          return () => {
            coll.classList.remove("is-live");
            topbar?.classList.remove("on-dark");
          };
        }
      );

      document.fonts?.ready.then(() => ScrollTrigger.refresh());
    }, stageRef);

    return () => {
      if (onMove) stage.removeEventListener("pointermove", onMove);
      if (onLeave) stage.removeEventListener("pointerleave", onLeave);
      if (onTick) gsap.ticker.remove(onTick);
      ctx.revert();
      topbar?.classList.remove("on-dark");
      lenis?.destroy();
      lenisRef.current = null;
    };
  }, [reduceMotion, finePointer, drawRing, loadCushions, stageWatches.length]);

  // Cushion drag/swipe interaction
  const settleRing = useCallback(
    (targetPos) => {
      ringTweenRef.current?.kill();
      const to = targetPos - ringRef.current.p;
      if (reduceMotion) {
        ringRef.current.off = to;
        commitRingRef.current();
        return;
      }
      ringTweenRef.current = gsap.to(ringRef.current, {
        off: to,
        duration: 0.65,
        ease: "power3.out",
        onUpdate: drawRing,
        onComplete: () => {
          ringTweenRef.current = null;
          commitRingRef.current();
        },
      });
    },
    [drawRing, reduceMotion]
  );

  useEffect(() => {
    const colStage = colStageRef.current;
    if (!colStage) return;
    let start = null;
    const onDown = (e) => {
      if (e.button > 0) return;
      ringTweenRef.current?.kill();
      ringTweenRef.current = null;
      start = {
        x: e.clientX,
        y: e.clientY,
        id: e.pointerId,
        pos: ringRef.current.p + ringRef.current.off,
        w: slotRef.current.getBoundingClientRect().width,
      };
    };
    const onMove = (e) => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x;
      if (Math.abs(dx) < 6) return;
      let k = -dx / (start.w * 0.5);
      if (Math.abs(k) > 1) k = Math.sign(k) * (1 + (Math.abs(k) - 1) * 0.35);
      ringRef.current.off = start.pos + k - ringRef.current.p;
      drawRing();
    };
    const onUp = (e) => {
      if (!start || e.pointerId !== start.id) return;
      const dx = e.clientX - start.x;
      const dy = e.clientY - start.y;
      const from = start.pos;
      start = null;
      if (e.type === "pointercancel" || Math.abs(dx) <= Math.abs(dy)) {
        if (Math.abs(ringRef.current.off) > 0.001) settleRing(Math.round(from));
        if (e.type === "pointercancel") return;
      }
      if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) {
        settleRing(Math.round(from) + (dx < 0 ? 1 : -1));
        return;
      }
      if (Math.abs(dx) > 6) {
        settleRing(Math.round(from));
        return;
      }
      if (Math.abs(dx) > 8 || Math.abs(dy) > 8) return;
      const r = slotRef.current.getBoundingClientRect();
      const u = (e.clientX - r.left) / r.width;
      if (u > 0.84) settleRing(Math.round(ringRef.current.p + ringRef.current.off) + 1);
      else if (u < 0.16) settleRing(Math.round(ringRef.current.p + ringRef.current.off) - 1);
      else if (e.clientY > r.top && e.clientY < r.bottom) setLookIndex(activeRef.current);
    };

    colStage.addEventListener("pointerdown", onDown);
    colStage.addEventListener("pointermove", onMove);
    colStage.addEventListener("pointerup", onUp);
    colStage.addEventListener("pointercancel", onUp);
    return () => {
      colStage.removeEventListener("pointerdown", onDown);
      colStage.removeEventListener("pointermove", onMove);
      colStage.removeEventListener("pointerup", onUp);
      colStage.removeEventListener("pointercancel", onUp);
    };
  }, [drawRing, settleRing]);

  // Position Close Look dial smoothly & lock background scroll while open
  useEffect(() => {
    if (!lookOpen) {
      lenisRef.current?.start();
      document.documentElement.style.overflow = "";
      return;
    }
    lenisRef.current?.stop();
    document.documentElement.style.overflow = "hidden";
    if (!lookWatch || !lookMediaRef.current || !lookImgRef.current) return;
    const place = () => {
      const h = GEO[lookWatch.geometryKey]?.top || { x: 50, y: 50, d: 40 };
      const mw = lookMediaRef.current.clientWidth;
      const mh = lookMediaRef.current.clientHeight;
      const w = (0.64 * Math.min(mw, mh * 1.05)) / (h.d / 100);
      Object.assign(lookImgRef.current.style, {
        width: `${w.toFixed(1)}px`,
        left: `${(mw / 2 - (h.x / 100) * w).toFixed(1)}px`,
        top: `${(mh / 2 - (h.y / 100) * w * 1.5).toFixed(1)}px`,
        transformOrigin: `${h.x}% ${h.y}%`,
      });
    };
    place();
    window.addEventListener("resize", place);
    const onKey = (e) => {
      if (e.key === "Escape") setLookIndex(-1);
      else if (e.key === "ArrowRight") setLookIndex((i) => (i + 1) % stageWatches.length);
      else if (e.key === "ArrowLeft") setLookIndex((i) => (i - 1 + stageWatches.length) % stageWatches.length);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      window.removeEventListener("resize", place);
      window.removeEventListener("keydown", onKey);
      lenisRef.current?.start();
      document.documentElement.style.overflow = "";
    };
  }, [lookOpen, lookWatch, stageWatches.length]);

  const scrollCarousel = (dir) => {
    const car = carouselRef.current;
    if (!car) return;
    const w = (car.querySelector(".card")?.getBoundingClientRect().width || 220) + 14;
    car.scrollBy({ left: dir * w, behavior: "smooth" });
  };

  return (
    <>
      <div className="stage-pin-host">
        <section className="stage" id="top" ref={stageRef}>
        <div className="stage-bg" aria-hidden="true" />
        <div className="guilloche" aria-hidden="true" />
        <div className="dark" ref={darkRef} aria-hidden="true" />

        <div className="hero">
          <h1 className="hero-type" ref={heroTypeRef} aria-label="Timeless Elegance On Your Wrist · MS WATCHES">
            <span className="line" aria-hidden="true">
              <span className="w l">
                <span>Time</span>
              </span>
              <span className="w r">
                <span>made</span>
              </span>
            </span>
            <span className="line" aria-hidden="true">
              <span className="w l">
                <span>by</span>
              </span>
              <span className="w r">
                <span className="it">hand</span>
              </span>
            </span>
          </h1>

          <div className="hero-tags" data-hero-tags>
            <span className="tag">MS WATCHES · Calibre Ouvert</span>
            <span className="tag">Rose gold, 41 mm</span>
          </div>

          <div className="hero-words" data-hero-words>
            <span>Timeless Elegance.</span>
            <span>MS WATCHES Boutique.</span>
            <span>On Your Wrist.</span>
          </div>

          <div className="hero-ctas" data-hero-ctas>
            <Link to="/collections" className="btn btn-gold btn-sm">
              Explore Collection <ArrowRight size={14} />
            </Link>
            <Link to="/collections/mens" className="btn btn-line btn-sm">
              Men&apos;s
            </Link>
            <Link to="/collections/womens" className="btn btn-line btn-sm">
              Women&apos;s
            </Link>
          </div>

          <figure className="plate pl-a" data-card="0">
            <img
              src="/assets/img/detail_movement-512.webp"
              srcSet="/assets/img/detail_movement-512.webp 512w, /assets/img/detail_movement.webp 1024w"
              sizes="(max-width: 767px) 30vw, 15vw"
              alt="The open-worked movement close up"
              loading="lazy"
            />
            <figcaption>
              <b>The movement</b>
              <span>Open-worked, hand-wound</span>
            </figcaption>
          </figure>

          <figure className="plate pl-b" data-card="1">
            <img
              src="/assets/img/detail_crown-512.webp"
              srcSet="/assets/img/detail_crown-512.webp 512w, /assets/img/detail_crown.webp 1024w"
              sizes="(max-width: 767px) 30vw, 15vw"
              alt="The rose gold knurled crown"
              loading="lazy"
            />
            <figcaption>
              <b>The crown</b>
              <span>Knurled rose gold</span>
            </figcaption>
          </figure>
        </div>

        <div className="say" ref={sayRef}>
          <div className="say-labels">
            <span>MS WATCHES</span>
            <span>Signature Box</span>
          </div>
          <p className="st-type" ref={sayTypeRef} aria-label="Every wheel on show. Every hour yours.">
            <span className="st-line">
              <span className="st-word">Every</span> <span className="st-word">wheel</span>{" "}
              <span className="st-box" ref={stBoxRef} /> <span className="st-br" />
              <span className="st-word">on</span> <span className="st-word">show.</span>
            </span>
            <span className="st-line">
              <span className="st-word">Every</span> <span className="st-word">hour</span> <span className="st-br" />
              <span className="st-img">
                <img src="/assets/img/detail_balance-512.webp" alt="Balance wheel and spring" loading="lazy" />
              </span>{" "}
              <span className="st-word">yours.</span>
            </span>
          </p>
        </div>

        <div className="collection" id="collection" ref={collRef}>
          <div className="col-stage" ref={colStageRef} data-col-stage>
            <div className="col-slot" ref={slotRef}>
              <img
                className="col-cushion"
                data-cushion-base
                src="/assets/img/cushion-768.webp"
                srcSet="/assets/img/cushion-768.webp 768w, /assets/img/cushion.webp 1536w"
                sizes="(max-width: 899px) 80vw, 60vh"
                alt=""
                aria-hidden="true"
              />
              <div className="col-watches" ref={colWatchesRef} data-col-watches>
                {stageWatches.map((w) => (
                  <img
                    key={w.geometryKey}
                    data-for={w.geometryKey}
                    alt={w.alt}
                    decoding="async"
                    data-src={imgUrl(`${w.geometryKey}_cushion`, 768)}
                    data-srcset={`${imgUrl(`${w.geometryKey}_cushion`, 768)} 768w, ${imgUrl(`${w.geometryKey}_cushion`)} 1536w`}
                  />
                ))}
              </div>
            </div>
            <div className="col-tags" data-col-tags>
              <span className="tag">{activeWatch?.name}</span>
              <span className="tag tag-quiet">{activeWatch?.tagline}</span>
            </div>
            <p className="col-hint" data-col-hint aria-hidden="true">
              {finePointer ? "Click to view · drag for more" : "Tap to view · swipe for more"}
            </p>
          </div>

          <div className="col-copy">
            <p className="eyebrow">MS WATCHES · Atelier Stage</p>
            <h2 className="col-title">
              <span>Six dials,</span> <span className="it">one house</span>
            </h2>
            <div className="col-nav">
              <button className="arrow" type="button" onClick={() => scrollCarousel(-1)} aria-label="Previous watch">
                <ChevronLeft size={18} />
              </button>
              <button className="arrow" type="button" onClick={() => scrollCarousel(1)} aria-label="Next watch">
                <ChevronRight size={18} />
              </button>
              <Link to="/collections" className="col-note" style={{ textDecoration: "none" }}>
                View Full Catalog &rarr;
              </Link>
            </div>
            <ul className="carousel" ref={carouselRef} aria-label="Featured watches">
              {stageWatches.map((p, i) => (
                <li key={p.geometryKey} className={`card${i === activeIndex ? " is-active" : ""}`}>
                  <button
                    className="card-pick"
                    type="button"
                    aria-pressed={i === activeIndex}
                    onClick={() => setLookIndex(i)}
                  >
                    <span className="card-img">
                      <img src={imgUrl(`${p.geometryKey}_top`, 512)} alt={p.alt} loading="lazy" decoding="async" />
                    </span>
                    <span className="card-txt">
                      <span className="card-tag">{p.tagline}</span>
                      <span className="card-name">{p.name}</span>
                      <span className="card-price">
                        <strong style={{ color: "var(--ink)" }}>{formatINR(p.sellingPrice)}</strong>
                        {p.originalPrice > p.sellingPrice && (
                          <span style={{ textDecoration: "line-through", fontSize: 11 }}>{formatINR(p.originalPrice)}</span>
                        )}
                      </span>
                    </span>
                  </button>
                  <button
                    className="btn btn-line"
                    type="button"
                    disabled={p.stock === 0}
                    onClick={() => addToCart({ ...p, _id: p._id || p.geometryKey, images: [{ url: imgUrl(`${p.geometryKey}_top`, 512), isPrimary: true }] }, 1)}
                  >
                    Add<span className="long"> to bag</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>
        </div>

        <div className="zoom-ui">
          <svg className="zoom-lines" ref={zLinesRef} aria-hidden="true">
            {MACRO_CALLOUTS.map((m) => (
              <g key={m.at}>
                <path pathLength="1" strokeDasharray="1" strokeDashoffset="1" />
                <circle r="3" opacity="0" />
              </g>
            ))}
          </svg>
          <div className="zoom-dots" ref={zDotsRef} aria-hidden="true">
            {MACRO_CALLOUTS.map((m, i) => (
              <span key={m.at} className="zoom-dot">
                {i + 1}
              </span>
            ))}
          </div>
          <div className="zoom-labels" ref={zLabelsRef} aria-hidden="true">
            {MACRO_CALLOUTS.map((m) => (
              <span key={m.at} className={`zoom-label${m.side === "left" ? " is-left" : ""}`}>
                {m.label}
              </span>
            ))}
          </div>
          <ol className="zoom-list" ref={zListRef} aria-label="Movement callouts">
            {MACRO_CALLOUTS.map((m) => (
              <li key={m.at}>{m.label}</li>
            ))}
          </ol>
        </div>

        <img
          className="say-watch"
          ref={sayWatchRef}
          src="/assets/img/w2_top.webp"
          srcSet="/assets/img/w2_top-512.webp 512w, /assets/img/w2_top.webp 1024w"
          sizes="(max-width: 767px) 34vw, 58vh"
          alt="Heure Ivoire ivory enamel watch"
          loading="lazy"
        />

        <div className="boxc" ref={boxcRef}>
          <img
            className="boxc-box"
            src="/assets/img/box-768.webp"
            srcSet="/assets/img/box-768.webp 768w, /assets/img/box.webp 1536w"
            sizes="(max-width: 767px) 86vw, 66vh"
            alt="Signature MS WATCHES presentation box"
            loading="lazy"
          />
        </div>

        <div
          className="flyer"
          ref={flyerRef}
          aria-hidden="true"
          style={{
            "--dx": `${GEO.w1.dial.x}%`,
            "--dy": `${GEO.w1.dial.y}%`,
            "--hd": `${GEO.w1.hands.d}%`,
            "--gd": `${GEO.w1.top.d}%`,
          }}
        >
          <div className="flyer-tilt" ref={tiltRef}>
            <img className="flyer-shadow" ref={shadowImgRef} src="/assets/img/w1_top_nohands-512.webp" alt="" />
            <img
              className="flyer-watch"
              ref={watchImgRef}
              src="/assets/img/w1_top_nohands.webp"
              srcSet="/assets/img/w1_top_nohands-512.webp 512w, /assets/img/w1_top_nohands.webp 1024w"
              sizes="(max-width: 767px) 62vw, 46vh"
              alt="MS WATCHES Calibre Ouvert"
              fetchPriority="high"
            />
            <div className="hands">
              <img ref={hourRef} src="/assets/img/w1_hand_hour-384.webp" alt="" />
              <img ref={minuteRef} src="/assets/img/w1_hand_minute-384.webp" alt="" />
              <img ref={secondRef} src="/assets/img/w1_hand_second-384.webp" alt="" />
            </div>
            <div className="glint" ref={glintRef} />
          </div>
        </div>
        </section>
      </div>

      {/* Close Look Modal */}
      <div className={`look${lookOpen ? " is-open" : ""}`} hidden={!lookOpen}>
        <button className="look-shade" type="button" aria-label="Close" onClick={() => setLookIndex(-1)} />
        {lookWatch && (
          <article className="look-panel" role="dialog" aria-modal="true" aria-labelledby="look-name">
            <button
              className="icon-btn look-x"
              type="button"
              onClick={() => setLookIndex(-1)}
              aria-label="Close close-up"
            >
              <X size={20} />
            </button>
            <div
              className="look-media"
              ref={lookMediaRef}
              onPointerDown={(e) => {
                e.currentTarget.dataset.swipeX = String(e.clientX);
              }}
              onPointerUp={(e) => {
                const startX = Number(e.currentTarget.dataset.swipeX);
                delete e.currentTarget.dataset.swipeX;
                if (!Number.isFinite(startX)) return;
                const dx = e.clientX - startX;
                if (Math.abs(dx) > 40) {
                  setLookIndex((i) => (i + (dx < 0 ? 1 : -1) + stageWatches.length) % stageWatches.length);
                }
              }}
            >
              <img
                ref={lookImgRef}
                src={imgUrl(`${lookWatch.geometryKey}_top`)}
                srcSet={`${imgUrl(`${lookWatch.geometryKey}_top`, 512)} 512w, ${imgUrl(`${lookWatch.geometryKey}_top`)} 1024w`}
                sizes="(max-width: 899px) 140vw, 60vw"
                alt={lookWatch.alt}
              />
              <button
                className="arrow look-arrow look-prev"
                type="button"
                onClick={() => setLookIndex((i) => (i - 1 + stageWatches.length) % stageWatches.length)}
                aria-label="Previous watch"
              >
                <ChevronLeft size={18} />
              </button>
              <button
                className="arrow look-arrow look-next"
                type="button"
                onClick={() => setLookIndex((i) => (i + 1) % stageWatches.length)}
                aria-label="Next watch"
              >
                <ChevronRight size={18} />
              </button>
            </div>
            <div className="look-info">
              <p className="eyebrow">MS WATCHES · {lookWatch.tagline}</p>
              <h2 className="look-name" id="look-name">
                {lookWatch.name}
              </h2>
              <p className="look-price">
                <span>{formatINR(lookWatch.sellingPrice)}</span>
                {lookWatch.originalPrice > lookWatch.sellingPrice && (
                  <span className="price-orig">{formatINR(lookWatch.originalPrice)}</span>
                )}
                {lookWatch.discountPercent > 0 && <span className="badge-discount">{lookWatch.discountPercent}% OFF</span>}
              </p>
              <ul className="look-specs">
                {(lookWatch.specs || []).slice(0, 4).map((s) => (
                  <li key={s.label}>
                    {s.value || s}
                  </li>
                ))}
              </ul>
              <div style={{ display: "grid", gap: 8 }}>
                <button
                  className="btn btn-dark btn-wide"
                  type="button"
                  onClick={() => {
                    addToCart(
                      {
                        ...lookWatch,
                        _id: lookWatch._id || lookWatch.geometryKey,
                        images: [{ url: imgUrl(`${lookWatch.geometryKey}_top`, 512), isPrimary: true }],
                      },
                      1
                    );
                    setLookIndex(-1);
                  }}
                >
                  Add to bag
                </button>
                <Link
                  to={`/products/${lookWatch.slug}`}
                  className="btn btn-line btn-wide"
                  onClick={() => setLookIndex(-1)}
                >
                  Full Product Page <ArrowRight size={14} />
                </Link>
              </div>
              <div className="look-foot">
                <p className="look-hint">Use arrow keys or swipe to browse</p>
                <div className="look-dots" aria-hidden="true">
                  {stageWatches.map((w, k) => (
                    <span key={w.geometryKey} className={k === lookIndex ? "on" : ""} />
                  ))}
                </div>
              </div>
            </div>
          </article>
        )}
      </div>
    </>
  );
}
