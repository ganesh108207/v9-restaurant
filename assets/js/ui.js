// Shared helpers: formatting, animations, slots, delivery fee, WhatsApp/UPI.
import { CONFIG, SETUP_PENDING } from "./config.js?v=20261227133510";
import { DEMO } from "./store.js?v=20261227133510";

export const $ = (s, r = document) => r.querySelector(s);
export const $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const rupee = (n) => "₹" + Number(n || 0).toLocaleString("en-IN");
export const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
export const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)").matches;

// ---------- toast ----------
export function toast(msg, kind = "") {
  let box = $(".toasts");
  if (!box) { box = document.createElement("div"); box.className = "toasts"; box.setAttribute("aria-live", "polite"); document.body.append(box); }
  const t = document.createElement("div");
  t.className = "toast " + kind; t.textContent = msg;
  box.append(t);
  requestAnimationFrame(() => t.classList.add("in"));
  setTimeout(() => { t.classList.remove("in"); setTimeout(() => t.remove(), 400); }, 2600);
}

// ---------- scroll reveal ----------
export function reveal(root = document) {
  const els = $$("[data-reveal]:not(.revealed)", root);
  if (reduceMotion || !("IntersectionObserver" in window)) { els.forEach((e) => e.classList.add("revealed")); return; }
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) if (e.isIntersecting) {
      const el = e.target;
      el.style.transitionDelay = (Number(el.dataset.delay || 0)) + "ms";
      el.classList.add("revealed"); io.unobserve(el);
    }
  }, { rootMargin: "0px 0px -8% 0px", threshold: 0.08 });
  els.forEach((e) => io.observe(e));
}

// ---------- time & slots ----------
const pad = (n) => String(n).padStart(2, "0");
export const dayKey = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const hm = (s) => s.split(":").map(Number);
export function fmtTime(d) {
  let h = d.getHours(), m = d.getMinutes(); const ap = h >= 12 ? "PM" : "AM"; h = h % 12 || 12;
  return `${h}:${pad(m)} ${ap}`;
}

export function isOpenNow(now = new Date()) {
  const [oh, om] = hm(CONFIG.hours.open), [ch, cm] = hm(CONFIG.hours.close);
  const mins = now.getHours() * 60 + now.getMinutes();
  return mins >= oh * 60 + om && mins < ch * 60 + cm;
}

/** Next available slots. Returns [{key, start, end, label, day}] */
export function buildSlots(settings, now = new Date(), count = 10) {
  const step = CONFIG.slotMinutes;
  const [oh, om] = hm(CONFIG.hours.open), [ch, cm] = hm(CONFIG.hours.close);
  const out = [];
  for (let dayOffset = 0; dayOffset < 2 && out.length < count; dayOffset++) {
    const base = new Date(now); base.setDate(base.getDate() + dayOffset); base.setSeconds(0, 0);
    const open = new Date(base); open.setHours(oh, om, 0, 0);
    const close = new Date(base); close.setHours(ch, cm, 0, 0);
    let t = dayOffset === 0 ? new Date(Math.max(now.getTime() + settings.prepMinutes * 60e3, open.getTime())) : new Date(open.getTime() + settings.prepMinutes * 60e3);
    // round up to slot step
    const r = t.getMinutes() % step; if (r) t.setMinutes(t.getMinutes() + (step - r)); t.setSeconds(0, 0);
    while (t < close && out.length < count) {
      const end = new Date(t.getTime() + step * 60e3);
      out.push({ key: `${dayKey(t)}-${pad(t.getHours())}${pad(t.getMinutes())}`, day: dayKey(t), start: t.getTime(),
        label: `${dayOffset ? "Tomorrow · " : ""}${fmtTime(t)} – ${fmtTime(end)}` });
      t = end;
    }
  }
  return out;
}

// ---------- distance & delivery fee ----------
export function km(a, b) {
  const R = 6371, rad = Math.PI / 180;
  const dLat = (b.lat - a.lat) * rad, dLng = (b.lng - a.lng) * rad;
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(dLng / 2) ** 2;
  return 2 * R * Math.asin(Math.sqrt(h));
}
/** road distance ~ 1.3x straight line */
export function feeForKm(d) {
  const road = d * 1.3;
  const slab = CONFIG.delivery.slabs.find((s) => road <= s.upToKm);
  return slab ? { fee: slab.fee, road } : null;
}

// ---------- WhatsApp & UPI ----------
export function orderText(o) {
  const lines = [
    `*New ${o.mode === "delivery" ? "DELIVERY" : "TAKEAWAY"} order — ${o.code}*`, "",
    ...o.items.map((i) => `• ${i.q} × ${i.n}${i.variant ? ` (${i.variant})` : ""} — ${rupee(i.p * i.q)}`), "",
    `Subtotal: ${rupee(o.subtotal)}`,
    o.deliveryFee ? `Delivery: ${rupee(o.deliveryFee)}` : null,
    o.packing ? `Packing: ${rupee(o.packing)}` : null,
    `*Total: ${rupee(o.total)}*`,
    `Payment: ${o.payment === "upi" ? "UPI" : o.mode === "delivery" ? "Cash on delivery" : "Pay at counter"}`, "",
    `${o.mode === "delivery" ? "Deliver" : "Pickup"}: ${o.slotLabel}`,
    `Name: ${o.customer.name}`, `Phone: ${o.customer.phone}`,
    o.mode === "delivery" ? `Address: ${o.address.text}${o.address.landmark ? " (" + o.address.landmark + ")" : ""}` : null,
    o.address?.lat ? `Location: https://maps.google.com/?q=${o.address.lat},${o.address.lng}` : null,
    o.note ? `Note: ${o.note}` : null, "",
    `Track: ${location.origin}${location.pathname.replace(/[^/]*$/, "")}track.html?id=${o.id}`,
  ];
  return lines.filter((l) => l !== null).join("\n");
}
export const waLink = (text, to = CONFIG.whatsapp) => `https://wa.me/${to}?text=${encodeURIComponent(text)}`;
export const upiLink = (o) =>
  `upi://pay?pa=${encodeURIComponent(CONFIG.upiId)}&pn=${encodeURIComponent(CONFIG.upiName)}&am=${o.total}&cu=INR&tn=${encodeURIComponent(o.code)}`;

// ---------- demo badge ----------
export function demoBadge() {
  if (!DEMO || !CONFIG.showSetupBadge) return;
  const b = document.createElement("details");
  b.className = "demo-badge";
  b.innerHTML = `<summary><span class="pulse"></span>Demo mode</summary>
    <div><p>This is a preview. Orders stay in this browser only. Before going live, add:</p>
    <ul>${SETUP_PENDING.map((s) => `<li>${esc(s)}</li>`).join("")}</ul>
    <p class="muted">Try it: place an order, then open <a href="admin.html" target="_blank">Owner</a> (PIN ${CONFIG.demoPin}) and <a href="rider.html" target="_blank">Rider</a> in new tabs.</p></div>`;
  document.body.append(b);
}

// ---------- tiny audio ping (free, no files) ----------
export function ping() {
  try {
    const ctx = new (window.AudioContext || window.webkitAudioContext)();
    [0, 0.18].forEach((t, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.frequency.value = i ? 1320 : 880; o.type = "sine";
      g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
      g.gain.exponentialRampToValueAtTime(0.25, ctx.currentTime + t + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.35);
      o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.4);
    });
  } catch {}
}

// ---------- Leaflet map with dark tiles ----------
export function makeMap(el, center, zoom = 15) {
  const map = L.map(el, { zoomControl: false, attributionControl: true }).setView([center.lat, center.lng], zoom);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    maxZoom: 19, attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>', className: "dark-tiles",
  }).addTo(map);
  L.control.zoom({ position: "bottomright" }).addTo(map);
  return map;
}
export const pin = (cls, html = "") => L.divIcon({ className: "", html: `<div class="pin ${cls}">${html}</div>`, iconSize: [44, 44], iconAnchor: [22, 22] });
