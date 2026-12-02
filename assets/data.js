// Licensed under Spatial Sites key SS-121-ZFPD67. Redistribution prohibited. https://spatialsites.co/licence
// Every word, watch and price on the page. Change them here: the page reads nothing else.
// The watches are drawn in Blender by tools/watches.py; tools/prepare.mjs turns the renders into the pictures in
// assets/img and writes assets/geometry.js (where each dial sits on each picture), which this file reads.
import { GEO } from "./geometry.js";

// While true, every price on the page and in the bag says it is an example.
export const EXAMPLE = true;

// Where Checkout and the sign-up send. Left blank, the page says it is not connected and nothing leaves it.
export const STORE = {
  checkoutUrl: "",
  signupUrl: "",
  currency: "GBP",
};

const watch = (id, rest) => ({ id, ...rest, ring: { top: GEO[id].top, cushion: GEO[id].cushion }, head: GEO[id].top, dial: GEO[id].dial });

export const products = [
  // The first is the signature watch: the page opens on it, its hands keep the visitor's time, and the zoom goes into it.
  watch("w1", {
    house: "Spatial Horology",
    name: "Calibre Ouvert",
    price: 4800,
    tag: "Open-worked",
    alt: "An open-worked watch in rose gold on black calf, its wheels, rubies and balance seen through the dial",
    specs: ["Rose gold, 41 mm", "Hand-wound, open-worked", "Sapphire crystal", "Black calf strap"],
  }),
  watch("w2", {
    house: "Spatial Horology",
    name: "Heure Ivoire",
    price: 3200,
    tag: "Enamel dial",
    alt: "A yellow gold dress watch with an ivory enamel dial, gold indices and a blued seconds hand on chestnut leather",
    specs: ["Yellow gold, 38 mm", "Ivory enamel dial", "Blued seconds hand", "Chestnut calf strap"],
  }),
  watch("w3", {
    house: "Spatial Horology",
    name: "Minuit",
    price: 2650,
    tag: "Steel bracelet",
    alt: "A steel watch with a midnight blue sunray dial on a three-row steel bracelet",
    specs: ["Steel, 40 mm", "Midnight sunray dial", "Three-row bracelet", "Dauphine hands"],
  }),
  watch("w4", {
    house: "Spatial Horology",
    name: "Forêt",
    price: 3400,
    tag: "Sunray dial",
    alt: "A yellow gold watch with a forest green sunray dial on green calf",
    specs: ["Yellow gold, 39 mm", "Forest sunray dial", "Applied gold indices", "Green calf strap"],
  }),
  watch("w5", {
    house: "Spatial Horology",
    name: "Saumon",
    price: 2900,
    tag: "Small seconds",
    alt: "A steel watch with a salmon sunray dial and small seconds at six on grey suede",
    specs: ["Steel, 39 mm", "Salmon sunray dial", "Small seconds at six", "Grey suede strap"],
  }),
  watch("w6", {
    house: "Spatial Horology",
    name: "Nuit Noire",
    price: 3100,
    tag: "Black case",
    alt: "A black-cased watch with a black dial, gold hands and indices on black calf with gold stitching",
    specs: ["Black case, 42 mm", "Matte black dial", "Gold hands and indices", "Black calf, gold stitch"],
  }),
];

export const money = (n) => (typeof n === "number" ? `£${n.toLocaleString("en-GB")}` : String(n));

export const site = {
  name: "Spatial Horology",
  announcement: "Delivered insured and signed for, in its box · Thirty days to return",
  hero: {
    // Two words a line, standing either side of the watch: keep each word short, or it runs off a phone's edge.
    lines: [["Time", "made"], ["by", "hand"]],
    words: ["Open-worked.", "Hand-finished.", "Made to be kept."],
    tags: ["Calibre Ouvert", "Rose gold, 41 mm"],
    cards: [
      { image: "detail_movement", caption: "The movement", sub: "Open-worked, hand-wound", alt: "The open-worked movement close up: gold wheels, rubies in gold settings and polished bridges" },
      { image: "detail_crown", caption: "The crown", sub: "Knurled rose gold", alt: "The rose gold crown and the flank of the case" },
    ],
  },
  collection: { label: "The collection", lines: ["Six dials,", "one bench"], note: "Example prices" },
  macro: {
    // Each callout starts at a point on the signature watch's cushion picture (GEO.w1.points); side is where its
    // label sits on a wide screen.
    points: [
      { at: "movement", label: "Open-worked movement", side: "left" },
      { at: "case", label: "Rose gold case, 41 mm", side: "left" },
      { at: "strap", label: "Black calf strap", side: "left" },
      { at: "hands", label: "Rose gold sword hands", side: "right" },
      { at: "jewels", label: "Rubies in gold settings", side: "right" },
      { at: "crown", label: "Knurled crown", side: "right" },
    ],
  },
  statement: {
    labels: ["Calibre Ouvert", "In its box"],
    // {box} is where the box lands in the line; {img:0} is a picture set in the line like a word; {br} is where a
    // phone breaks the line (a wide screen ignores it).
    lines: [["Every", "wheel", "{box}", "{br}", "on", "show."], ["Every", "hour", "{br}", "{img:0}", "yours."]],
    images: [{ src: "detail_balance", alt: "The balance wheel and its spring", focus: "50% 50%" }],
    watch: "w2",
  },
  atelier: {
    label: "The atelier",
    title: "Made slowly, at one bench",
    items: [
      { image: "detail_movement", title: "Cut back to its bones", text: "The plate is opened until only what holds the wheels is left, then every edge is bevelled and polished by hand." },
      { image: "detail_balance", title: "The balance", text: "Eighteen gold screws round the rim, a blued spring inside it. It is what keeps the time." },
      { image: "detail_dial", title: "Enamel, fired", text: "An ivory dial with gold indices set proud of it, so each one catches the light on its own." },
      { image: "detail_crown", title: "The crown", text: "Knurled so it turns under a thumb, and polished to the same mirror as the case." },
    ],
  },
  trust: [
    { icon: "box", title: "In its box", text: "Delivered insured, signed for" },
    { icon: "swap", title: "Thirty days", text: "To return it, unworn" },
    { icon: "bench", title: "Servicing", text: "At the bench it was made on" },
    { icon: "pen", title: "Engraving", text: "On the caseback, by hand" },
  ],
  email: {
    title: "Hear of the next watch first",
    offer: "One letter when a new piece leaves the bench. Nothing else.",
    button: "Join",
    thanks: "You are on the list.",
  },
  footer: {
    line: "Watches made slowly, by hand, to be kept.",
    links: [["The collection", "#collection"], ["The atelier", "#atelier"], ["Contact", "#footer"], ["Delivery and returns", "#footer"]],
    instagram: "",
  },
  menu: [["The collection", "#collection"], ["Calibre Ouvert", "#top"], ["The atelier", "#atelier"], ["Contact", "#footer"]],
};
