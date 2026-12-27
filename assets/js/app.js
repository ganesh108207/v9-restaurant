import { CONFIG } from "./config.js?v=20261227134348";
import { MENU, ITEM_INDEX, minPrice } from "./menu.js?v=20261227134348";
import { store, newId, newCode, DEMO } from "./store.js?v=20261227134348";
import { $, $$, rupee, esc, toast, reveal, reduceMotion, buildSlots, isOpenNow, km, feeForKm, orderText, waLink, upiLink, demoBadge, makeMap, pin } from "./ui.js?v=20261227134348";

// ---------------- state ----------------
const LS = { cart: "v9.cart", mode: "v9.mode", me: "v9.me", mine: "v9.myOrders" };
const load = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
const cart = new Map(load(LS.cart, []));             // key -> {id,n,variant,p,q,veg}
const variantSel = {};                               // itemId -> variant label
let mode = load(LS.mode, "delivery");
let settings = null;
let step = 1;
let pay = "upi";
let loc = null;                                      // {lat,lng,km,fee}
let landmark = null;                                 // landmark object
let slotKey = null;
let slotList = [];
const markEl = (veg) => `<span class="mark ${veg ? "" : "nv"}" title="${veg ? "Veg" : "Non-veg"}"></span>`;
let placing = false;

const saveCart = () => localStorage.setItem(LS.cart, JSON.stringify([...cart]));
const keyOf = (id, v) => `${id}|${v || ""}`;
const count = () => [...cart.values()].reduce((s, l) => s + l.q, 0);
const subtotal = () => [...cart.values()].reduce((s, l) => s + l.p * l.q, 0);
const deliveryFee = () => (mode !== "delivery" ? 0 : loc ? loc.fee : landmark ? landmark.fee : 0);
const total = () => subtotal() + deliveryFee() + (cart.size ? CONFIG.packingFee : 0);

// ---------------- static bits ----------------
$("#yr").textContent = new Date().getFullYear();
$("#vArea").textContent = CONFIG.area;
$("#vHours").textContent = `${CONFIG.hours.open} – ${CONFIG.hours.close}, every day`;
$("#vPhone").textContent = CONFIG.phone || "Number coming soon"; if (CONFIG.phone) $("#vPhone").href = "tel:" + CONFIG.phone.replace(/\s/g, "");
$("#vDelivery").textContent = `Within ${CONFIG.delivery.maxKm} km · min order ${rupee(CONFIG.delivery.minOrder)}`;
$("#vMaps").href = CONFIG.mapsUrl;
$("#vWa").href = waLink("Hi V9! I have a question about ordering.");
$("#statDishes").textContent = ITEM_INDEX.size + "+";

// hero headline word split
const h1 = $("[data-split]");
if (h1) {
  let i = 0;
  const wrapWords = (node) => {
    for (const ch of [...node.childNodes]) {
      if (ch.nodeType === 3) {
        const frag = document.createDocumentFragment();
        ch.textContent.split(/(\s+)/).forEach((w) => {
          if (!w) return;
          if (/^\s+$/.test(w)) { frag.append(w); return; }
          const o = document.createElement("span"); o.className = "w";
          const s = document.createElement("span"); s.textContent = w; s.style.animationDelay = 0.2 + i++ * 0.07 + "s";
          o.append(s); frag.append(o);
        });
        ch.replaceWith(frag);
      } else wrapWords(ch);
    }
  };
  wrapWords(h1);
}

// marquee
const mq = ["Chicken Dum Biryani", "Paneer Butter Masala", "Tandoori Chicken", "Chicken 65", "Kaju Paneer", "Apollo Fish", "Garlic Naan", "Mutton Biryani", "Dragon Chicken", "Schezwan Noodles"];
$("#marquee").innerHTML = [...mq, ...mq].map((t) => `<span>${esc(t)}</span>`).join("");

// ---------------- render menu ----------------

function controlHTML(it) {
  const v = it.v ? variantSel[it.id] || it.v[0].l : "";
  if (settings?.soldOut?.includes(it.id)) return `<span class="pill">Sold out</span>`;
  const line = cart.get(keyOf(it.id, v));
  if (line) return `<div class="stepper" data-id="${it.id}"><button data-act="dec" aria-label="Remove one">−</button><span>${line.q}</span><button data-act="inc" aria-label="Add one">+</button></div>`;
  return `<button class="add" data-act="add" data-id="${it.id}">Add <span aria-hidden="true">+</span></button>`;
}
function priceHTML(it) {
  if (!it.v) return rupee(it.p);
  const cur = variantSel[it.id] || it.v[0].l;
  const p = it.v.find((x) => x.l === cur).p;
  return `${rupee(p)} <span class="seg" role="group">${it.v.map((x) => `<button type="button" data-var="${esc(x.l)}" data-id="${it.id}" class="${x.l === cur ? "on" : ""}">${esc(x.l)}</button>`).join("")}</span>`;
}
function itemHTML(it) {
  return `<div class="item ${settings?.soldOut?.includes(it.id) ? "soldout" : ""}" data-item="${it.id}" data-veg="${it.veg ? 1 : 0}" data-name="${esc(it.n.toLowerCase())}">
    ${markEl(it.veg)}
    <div><div class="name">${esc(it.n)}${it.tag ? ` <span class="tag">${esc(it.tag)}</span>` : ""}${it.c ? ` <span class="tag confirm" title="Price to be confirmed by the restaurant">confirm</span>` : ""}</div>
    ${it.d ? `<div class="desc">${esc(it.d)}</div>` : ""}<div class="price">${priceHTML(it)}</div></div>
    <div class="ctl-slot">${controlHTML(it)}</div></div>`;
}

function renderMenu() {
  $("#catBar").innerHTML = MENU.map((c) => `<a href="#cat-${c.id}" data-cat="${c.id}">${esc(c.name)}</a>`).join("");
  $("#menuList").innerHTML = MENU.map((c) => `
    <div class="cat" id="cat-${c.id}" data-catwrap="${c.id}">
      <div class="cat-head" data-reveal="scale"><img src="assets/img/${c.img}.jpg" alt="" loading="lazy"><div><h3>${esc(c.name)}</h3><p>${esc(c.blurb)}</p></div><span class="cnt">${c.items.length} items</span></div>
      <div class="items">${c.items.map(itemHTML).join("")}</div>
    </div>`).join("");

  const [veg, nv] = MENU[0].items;
  $("#comboGrid").innerHTML = [[veg, "vegcurry"], [nv, "biryani2"]].map(([it, img], i) => `
    <article class="combo" data-reveal data-delay="${i * 120}" data-item="${it.id}">
      <img src="assets/img/${img}.jpg" alt="" loading="lazy">
      <span class="tag badge-top">${markEl(it.veg)} ${it.veg ? "Pure veg" : "Non-veg"}</span>
      <h3>${esc(it.n)}</h3>
      <ul>${it.d.split(" · ").map((x) => `<li>${esc(x)}</li>`).join("")}</ul>
      <div class="row"><div class="price">${rupee(it.p)}<small>Serves 3–4</small></div><div class="ctl-slot">${controlHTML(it)}</div></div>
    </article>`).join("");

  const cheap = [...ITEM_INDEX.values()].filter((it) => minPrice(it) <= 100 && !["breads", "sides"].includes(it.cat) && it.id !== "meal-30").slice(0, 10);
  $("#budget").innerHTML = cheap.map((it, i) => `
    <div class="mini" data-reveal data-delay="${i * 60}" data-item="${it.id}">${markEl(it.veg)}<div class="p">${rupee(minPrice(it))}</div><div class="n">${esc(it.n)}</div><div class="ctl-slot">${controlHTML(it)}</div></div>`).join("");
  reveal();
  filter();
}

/** refresh only the +/− controls (cheap, keeps animations) */
function refreshControls() {
  $$("[data-item]").forEach((el) => {
    const it = ITEM_INDEX.get(el.dataset.item);
    const slot = $(".ctl-slot", el);
    const html = controlHTML(it);
    if (slot && slot.dataset.h !== html) { slot.innerHTML = html; slot.dataset.h = html; }
    el.classList.toggle("soldout", !!settings?.soldOut?.includes(it.id));
  });
}

// ---------------- cart ops ----------------
function add(id, fromEl) {
  const it = ITEM_INDEX.get(id);
  if (settings?.soldOut?.includes(id)) return toast("Sorry, that's sold out right now", "bad");
  const v = it.v ? variantSel[id] || it.v[0].l : "";
  const p = it.v ? it.v.find((x) => x.l === v).p : it.p;
  const k = keyOf(id, v);
  const line = cart.get(k) || { id, n: it.n, variant: v, p, q: 0, veg: it.veg };
  line.q++; line.p = p; cart.set(k, line);
  if (fromEl) fly(fromEl);
  changed();
}
function setQty(k, q) {
  if (q <= 0) cart.delete(k); else cart.get(k).q = q;
  changed();
}
function changed() {
  saveCart(); refreshControls(); renderCart(); renderBadges();
}
function renderBadges() {
  const c = count(), t = subtotal();
  $("#cartCount").textContent = c;
  $("#cartTotalTop").textContent = rupee(t);
  $("#barCount").textContent = `${c} item${c === 1 ? "" : "s"}`;
  $("#barTotal").textContent = rupee(t);
  $("#barMode").textContent = mode === "delivery" ? "Delivery" : "Takeaway";
  $("#cartBar").classList.toggle("show", c > 0 && !$("#drawer").classList.contains("open"));
  const b = $("#cartBtn"); b.classList.remove("bump"); void b.offsetWidth; if (c) b.classList.add("bump");
}

function fly(fromEl) {
  if (reduceMotion) return;
  const target = innerWidth <= 640 ? $("#cartBar") : $("#cartBtn");
  const a = fromEl.getBoundingClientRect(), b = target.getBoundingClientRect();
  const d = document.createElement("div"); d.className = "fly"; document.body.append(d);
  const x0 = a.left + a.width / 2 - 9, y0 = a.top + a.height / 2 - 9, x1 = b.left + b.width / 2 - 9, y1 = b.top + b.height / 2 - 9;
  d.animate([
    { transform: `translate(${x0}px,${y0}px) scale(1)`, opacity: 1 },
    { transform: `translate(${(x0 + x1) / 2}px,${Math.min(y0, y1) - 120}px) scale(1.2)`, opacity: 1, offset: 0.5 },
    { transform: `translate(${x1}px,${y1}px) scale(0.4)`, opacity: 0.2 },
  ], { duration: 750, easing: "cubic-bezier(.5,0,.5,1)" }).onfinish = () => d.remove();
}

// menu clicks (delegated)
document.addEventListener("click", (e) => {
  const varBtn = e.target.closest("[data-var]");
  if (varBtn) {
    variantSel[varBtn.dataset.id] = varBtn.dataset.var;
    const row = varBtn.closest("[data-item]");
    $(".price", row).innerHTML = priceHTML(ITEM_INDEX.get(varBtn.dataset.id));
    refreshControls(); return;
  }
  const btn = e.target.closest("[data-act]");
  if (!btn || btn.closest("#lines")) return;
  const row = btn.closest("[data-item]");
  if (!row) return;
  const id = row.dataset.item, it = ITEM_INDEX.get(id);
  const v = it.v ? variantSel[id] || it.v[0].l : "";
  const k = keyOf(id, v);
  if (btn.dataset.act === "add" || btn.dataset.act === "inc") add(id, btn);
  else if (btn.dataset.act === "dec") setQty(k, (cart.get(k)?.q || 0) - 1);
});

// ---------------- category tabs + search ----------------
// One category at a time (tap a chip or swipe left/right). Search shows matches from every category.
let activeCat = "nv-biryani";
const catIds = MENU.map((c) => c.id);
const visibleCats = () => catIds.filter((id) => $(`[data-catwrap="${id}"]`).dataset.match > 0);

function filter() {
  const q = $("#search").value.trim().toLowerCase(), veg = $("#vegOnly").checked;
  let any = false;
  $$("[data-catwrap]").forEach((cat) => {
    let shown = 0;
    $$(".item", cat).forEach((row) => {
      const ok = (!q || row.dataset.name.includes(q)) && (!veg || row.dataset.veg === "1");
      row.classList.toggle("hidden", !ok); if (ok) shown++;
    });
    cat.dataset.match = shown; if (shown) any = true;
    $(`#catBar [data-cat="${cat.dataset.catwrap}"]`).style.display = shown ? "" : "none";
  });
  $("#menuList").classList.toggle("searching", !!q);
  $("#noResults").style.display = any ? "none" : "block";
  if (!q && !visibleCats().includes(activeCat)) {
    // jump to the nearest category that still has dishes (e.g. Non-Veg Curries → Veg Curries)
    const at = catIds.indexOf(activeCat), vis = visibleCats();
    activeCat = vis.sort((a, b) => Math.abs(catIds.indexOf(a) - at) - Math.abs(catIds.indexOf(b) - at))[0] || activeCat;
  }
  showCat(activeCat, 0);
}

function showCat(id, dir = 0) {
  activeCat = id;
  const searching = $("#menuList").classList.contains("searching");
  $$("[data-catwrap]").forEach((c) => {
    const on = searching ? c.dataset.match > 0 : c.dataset.catwrap === id;
    c.classList.toggle("on", on);
    if (on && dir && !reduceMotion) { c.classList.remove("in-l", "in-r"); void c.offsetWidth; c.classList.add(dir > 0 ? "in-r" : "in-l"); }
  });
  $$("#catBar a").forEach((a) => a.classList.toggle("active", !searching && a.dataset.cat === id));
  const chip = $(`#catBar [data-cat="${id}"]`);
  if (chip) $("#catBar").scrollTo({ left: chip.offsetLeft - ($("#catBar").clientWidth - chip.offsetWidth) / 2, behavior: "smooth" });
  // prev / next buttons under the list
  const vis = visibleCats(), i = vis.indexOf(id), name = (cid) => MENU.find((c) => c.id === cid).name;
  const prev = vis[i - 1], next = vis[i + 1];
  $("#catNav").innerHTML = searching || i < 0 ? "" :
    `${prev ? `<button class="cat-step" data-goto="${prev}"><small>Previous</small>← ${esc(name(prev))}</button>` : "<span></span>"}
     ${next ? `<button class="cat-step next" data-goto="${next}"><small>Next</small>${esc(name(next))} →</button>` : ""}`;
}

function goCat(id, dir) {
  if (!id || id === activeCat) return;
  showCat(id, dir ?? Math.sign(catIds.indexOf(id) - catIds.indexOf(activeCat)));
  // keep the category bar in view so the new list starts at the top
  const bar = $(".cat-bar"), top = $("#menuList").getBoundingClientRect().top + scrollY - bar.offsetHeight - $("#nav").offsetHeight - 8;
  if (scrollY > top + 10 || $("#menuList").getBoundingClientRect().top > innerHeight * 0.6) scrollTo({ top, behavior: reduceMotion ? "auto" : "smooth" });
}

$("#catBar").addEventListener("click", (e) => {
  const a = e.target.closest("[data-cat]"); if (!a) return;
  e.preventDefault();
  if ($("#search").value) { $("#search").value = ""; filter(); }
  goCat(a.dataset.cat);
});
$("#catNav").addEventListener("click", (e) => { const b = e.target.closest("[data-goto]"); if (b) goCat(b.dataset.goto); });

// swipe left / right on phones
let sx = 0, sy = 0, st = 0;
$("#menuList").addEventListener("touchstart", (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; st = Date.now(); }, { passive: true });
$("#menuList").addEventListener("touchend", (e) => {
  if ($("#menuList").classList.contains("searching")) return;
  const t = e.changedTouches[0], dx = t.clientX - sx, dy = t.clientY - sy;
  if (Math.abs(dx) < 60 || Math.abs(dx) < Math.abs(dy) * 1.6 || Date.now() - st > 700) return;
  const vis = visibleCats(), i = vis.indexOf(activeCat);
  goCat(vis[i + (dx < 0 ? 1 : -1)], dx < 0 ? 1 : -1);
}, { passive: true });

$("#search").addEventListener("input", filter);
$("#vegOnly").addEventListener("change", filter);

// ---------------- nav behaviour + hero parallax ----------------
let lastY = 0;
const heroImg = $("#heroImg");
addEventListener("scroll", () => {
  const y = scrollY, nav = $("#nav");
  nav.classList.toggle("scrolled", y > 20);
  const hide = innerWidth > 960 && y > lastY && y > 600 && !document.body.classList.contains("locked");
  nav.classList.toggle("hide", hide); document.body.classList.toggle("nav-hidden", hide);
  lastY = y;
  if (!reduceMotion && y < innerHeight * 1.2) heroImg.style.transform = `translate3d(0, ${y * 0.25}px, 0) scale(${1 + y * 0.0002})`;
}, { passive: true });

// ---------------- store status ----------------
function renderStatus() {
  const s = settings, el = $("#statusStrip");
  let msg = "";
  if (!s.accepting) msg = `<span class="chip off">● Not taking online orders right now</span>`;
  else if (!isOpenNow()) msg = `<span class="chip warn">● Closed now — pre-order for ${CONFIG.hours.open}</span>`;
  else if (s.busy) msg = `<span class="chip warn">● Kitchen is busy — pick a time slot</span>`;
  if (s.notice) msg = `<span class="chip warn">${esc(s.notice)}</span>`;
  el.innerHTML = msg;
  $("#statPrep").textContent = `~${s.prepMinutes} min`;
  const ms = $("#modeSwitch");
  $(`[data-m="delivery"]`, ms).disabled = !s.delivery;
  $(`[data-m="takeaway"]`, ms).disabled = !s.takeaway;
  if (!s[mode]) setMode(s.delivery ? "delivery" : "takeaway");
}

// ---------------- drawer ----------------
function openDrawer() {
  $("#drawer").classList.add("open"); $("#scrim").classList.add("open"); $("#drawer").setAttribute("aria-hidden", "false");
  document.body.classList.add("locked"); goStep(1); renderBadges();
  setTimeout(() => $("#closeBtn").focus(), 300);
}
function closeDrawer() {
  $("#drawer").classList.remove("open"); $("#scrim").classList.remove("open"); $("#drawer").setAttribute("aria-hidden", "true");
  document.body.classList.remove("locked"); renderBadges();
}
$("#cartBtn").onclick = openDrawer; $("#cartBar").onclick = openDrawer;
$("#closeBtn").onclick = closeDrawer; $("#scrim").onclick = closeDrawer;
$("#backBtn").onclick = () => goStep(1);
addEventListener("keydown", (e) => { if (e.key === "Escape") { closeSuccess(); closeDrawer(); } });

function goStep(n) {
  step = n;
  $("#pane1").className = "pane" + (n === 2 ? " left" : "");
  $("#pane2").className = "pane" + (n === 1 ? " right" : "");
  $("#backBtn").hidden = n === 1;
  $("#drawerTitle").textContent = n === 1 ? "Your order" : mode === "delivery" ? "Delivery details" : "Takeaway details";
  if (n === 2) { renderSlots(); renderDeliveryBox(); }
  renderCart();
}

function setMode(m) {
  mode = m; localStorage.setItem(LS.mode, JSON.stringify(m));
  $("#modeSwitch").dataset.mode = m;
  $$("#modeSwitch button").forEach((b) => b.classList.toggle("on", b.dataset.m === m));
  renderCart(); renderBadges();
}
$$("#modeSwitch button").forEach((b) => (b.onclick = () => setMode(b.dataset.m)));

function billHTML() {
  const sub = subtotal(), fee = deliveryFee();
  const rows = [`<div><span>Item total</span><span>${rupee(sub)}</span></div>`];
  if (mode === "delivery") rows.push(`<div><span>Delivery${loc ? ` · ${loc.km.toFixed(1)} km` : ""}</span><span>${loc || landmark ? rupee(fee) : "Add location"}</span></div>`);
  if (CONFIG.packingFee) rows.push(`<div><span>Packing</span><span>${rupee(CONFIG.packingFee)}</span></div>`);
  rows.push(`<div class="total"><span>To pay</span><span>${rupee(total())}</span></div>`);
  let note = "";
  if (mode === "delivery" && sub < CONFIG.delivery.minOrder) note = `<div class="note-strip">Add ${rupee(CONFIG.delivery.minOrder - sub)} more for delivery (minimum ${rupee(CONFIG.delivery.minOrder)}), or switch to takeaway.</div>`;
  return `<div class="bill">${rows.join("")}</div>${note}`;
}

function renderCart() {
  const box = $("#lines");
  if (!cart.size) {
    box.innerHTML = `<div class="empty"><div class="bowl">V9</div><p>Your bag is empty.<br>Add a biryani, we'll take it from there.</p></div>`;
    $("#billBox").innerHTML = ""; $("#billBox2").innerHTML = "";
  } else {
    box.innerHTML = [...cart.entries()].map(([k, l]) => `
      <div class="line-item">${markEl(l.veg)}<div><div class="ln">${esc(l.n)}</div><div class="lv">${l.variant ? esc(l.variant) + " · " : ""}${rupee(l.p)}</div></div>
      <div style="text-align:right"><div class="stepper" data-k="${esc(k)}"><button data-act="dec" aria-label="Remove one">−</button><span>${l.q}</span><button data-act="inc" aria-label="Add one">+</button></div><div class="lp" style="margin-top:6px">${rupee(l.p * l.q)}</div></div></div>`).join("");
    $("#billBox").innerHTML = billHTML(); $("#billBox2").innerHTML = billHTML();
  }
  const pb = $("#primaryBtn");
  pb.disabled = !cart.size || placing;
  pb.innerHTML = step === 1 ? `Continue · ${rupee(total())} <span class="arrow">→</span>` : placing ? "Placing order…" : `Place order · ${rupee(total())}`;
  $("#codLabel").textContent = mode === "delivery" ? "Cash on delivery" : "Pay at counter";
  $("#deliveryBox").style.display = mode === "delivery" ? "" : "none";
  $("#whenLabel").textContent = mode === "delivery" ? "Deliver when?" : "Pickup time";
}
$("#lines").addEventListener("click", (e) => {
  const b = e.target.closest("[data-act]"); if (!b) return;
  const k = b.closest("[data-k]").dataset.k, l = cart.get(k);
  setQty(k, l.q + (b.dataset.act === "inc" ? 1 : -1));
});

// ---------------- slots ----------------
async function renderSlots() {
  slotList = buildSlots(settings, new Date(), 8);
  let counts = {};
  try { const days = [...new Set(slotList.map((s) => s.day))]; for (const d of days) Object.assign(counts, await store.slotCounts(d)); } catch {}
  const canAsap = settings.accepting && !settings.busy && isOpenNow();
  const opts = [];
  slotList.forEach((s, i) => {
    const full = (counts[s.key] || 0) >= settings.slotCapacity;
    const left = settings.slotCapacity - (counts[s.key] || 0);
    if (i === 0 && canAsap) opts.push({ key: s.key, label: `ASAP · ~${settings.prepMinutes} min`, sub: "Fastest", full, asap: true });
    opts.push({ key: s.key, label: s.label, sub: full ? "Full" : left <= 5 ? `${left} left` : "", full });
  });
  // keep the previous choice (by label) if still free, else first free option
  let idx = opts.findIndex((o) => o.label === slotLabelSel && !o.full);
  if (idx < 0) idx = opts.findIndex((o) => !o.full);
  slotKey = idx >= 0 ? opts[idx].key : null; slotLabelSel = idx >= 0 ? opts[idx].label : null;
  $("#slots").innerHTML = opts.length ? opts.map((o, i) => `<button type="button" class="opt ${i === idx ? "on" : ""}" data-slot="${o.key}" data-label="${esc(o.label)}" ${o.full ? "disabled" : ""}>${esc(o.label)}${o.sub ? `<small>${esc(o.sub)}</small>` : ""}</button>`).join("")
    : `<p class="muted">No slots left today.</p>`;
}
let slotLabelSel = null;
$("#slots").addEventListener("click", (e) => {
  const b = e.target.closest("[data-slot]"); if (!b || b.disabled) return;
  $$("#slots .opt").forEach((x) => x.classList.remove("on")); b.classList.add("on");
  slotKey = b.dataset.slot; slotLabelSel = b.dataset.label;
});

// ---------------- delivery location ----------------
let mini = null, miniMarker = null;
function loadLeaflet() {
  if (window.L) return Promise.resolve();
  return new Promise((res, rej) => {
    const css = document.createElement("link"); css.rel = "stylesheet"; css.href = "assets/vendor/leaflet.css"; document.head.append(css);
    const s = document.createElement("script"); s.src = "assets/vendor/leaflet.js"; s.onload = res; s.onerror = rej; document.head.append(s);
  });
}
function renderDeliveryBox() {
  $("#landmarks").innerHTML = CONFIG.delivery.landmarks.map((l) => `<button type="button" class="opt ${landmark?.id === l.id && !loc ? "on" : ""}" data-lm="${l.id}">${esc(l.label)}<small>${rupee(l.fee)} delivery</small></button>`).join("");
}
$("#landmarks").addEventListener("click", (e) => {
  const b = e.target.closest("[data-lm]"); if (!b) return;
  landmark = CONFIG.delivery.landmarks.find((l) => l.id === b.dataset.lm);
  renderDeliveryBox(); renderCart();
});
function setLoc(lat, lng) {
  const d = km(CONFIG.location, { lat, lng }), f = feeForKm(d);
  const g = $("#gpsBtn");
  if (!f) {
    loc = null; g.classList.remove("ok");
    $("#gpsTitle").textContent = "Outside our delivery area";
    $("#gpsSub").textContent = `About ${(d * 1.3).toFixed(1)} km away. We deliver within ${CONFIG.delivery.maxKm} km. Takeaway works!`;
  } else {
    loc = { lat: +lat.toFixed(6), lng: +lng.toFixed(6), km: f.road, fee: f.fee };
    g.classList.add("ok"); landmark = null; renderDeliveryBox();
    $("#gpsTitle").textContent = `Location set · ${f.road.toFixed(1)} km away`;
    $("#gpsSub").textContent = `Delivery ${rupee(f.fee)}. Drag the pin if it's slightly off.`;
  }
  renderCart();
}
$("#gpsBtn").onclick = () => {
  if (!("geolocation" in navigator)) return toast("Location isn't available on this device", "bad");
  const g = $("#gpsBtn"); g.classList.add("loading"); $("#gpsTitle").textContent = "Finding you…";
  navigator.geolocation.getCurrentPosition(async (p) => {
    g.classList.remove("loading");
    await loadLeaflet();
    const { latitude: lat, longitude: lng } = p.coords;
    $("#miniMap").classList.add("show");
    if (!mini) {
      mini = makeMap($("#miniMap"), { lat, lng }, 16);
      L.marker([CONFIG.location.lat, CONFIG.location.lng], { icon: pin("shop", "V9") }).addTo(mini);
      miniMarker = L.marker([lat, lng], { draggable: true, icon: pin("home", "📍") }).addTo(mini);
      miniMarker.on("dragend", () => { const ll = miniMarker.getLatLng(); setLoc(ll.lat, ll.lng); });
    } else { miniMarker.setLatLng([lat, lng]); mini.setView([lat, lng], 16); }
    setTimeout(() => mini.invalidateSize(), 50);
    setLoc(lat, lng);
  }, (err) => {
    g.classList.remove("loading");
    $("#gpsTitle").textContent = "Couldn't get your location";
    $("#gpsSub").textContent = err.code === 1 ? "Permission denied. Pick your area below instead." : "Try again, or pick your area below.";
  }, { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 });
};

// ---------------- payment ----------------
$("#payOpts").addEventListener("click", (e) => {
  const b = e.target.closest("[data-p]"); if (!b) return;
  pay = b.dataset.p; $$("#payOpts .pay").forEach((x) => x.classList.toggle("on", x === b));
});

// remember customer details on this device (no login needed)
const me = load(LS.me, {});
$("#cname").value = me.name || ""; $("#cphone").value = me.phone || ""; $("#addr").value = me.addr || "";
$("#cphone").addEventListener("input", (e) => (e.target.value = e.target.value.replace(/\D/g, "").slice(0, 10)));

// ---------------- primary button ----------------
$("#primaryBtn").onclick = async () => {
  if (step === 1) {
    if (!settings.accepting) return toast("Online orders are paused right now", "bad");
    return goStep(2);
  }
  // validate
  const bad = (sel, msg) => { const f = $(sel).closest(".field"); f.classList.remove("err"); void f.offsetWidth; f.classList.add("err"); $(sel).focus(); toast(msg, "bad"); };
  $$(".field.err").forEach((f) => f.classList.remove("err"));
  const name = $("#cname").value.trim(), phone = $("#cphone").value.trim(), addr = $("#addr").value.trim();
  if (mode === "delivery") {
    if (subtotal() < CONFIG.delivery.minOrder) return toast(`Minimum ${rupee(CONFIG.delivery.minOrder)} for delivery`, "bad");
    if (!loc && !landmark) return toast("Share your location or pick an area", "bad");
    if (addr.length < 4) return bad("#addr", "Add hostel / room details so the rider can find you");
  }
  if (!slotKey) return toast("Pick a time slot", "bad");
  if (name.length < 2) return bad("#cname", "Please enter your name");
  if (!/^[6-9]\d{9}$/.test(phone)) return bad("#cphone", "Enter a valid 10-digit mobile number");

  localStorage.setItem(LS.me, JSON.stringify({ name, phone, addr }));
  const slotBtn = $("#slots .opt.on");
  const order = {
    id: newId(), code: newCode(), createdAt: Date.now(), mode, status: "new",
    items: [...cart.values()].map(({ id, n, variant, p, q }) => ({ id, n, variant, p, q })),
    subtotal: subtotal(), deliveryFee: deliveryFee(), packing: CONFIG.packingFee, total: total(),
    customer: { name, phone: "+91" + phone },
    address: mode === "delivery" ? { text: addr, landmark: landmark?.label || "", lat: loc?.lat ?? null, lng: loc?.lng ?? null, km: loc ? +loc.km.toFixed(2) : null } : null,
    slotKey, slotLabel: slotBtn?.dataset.label || "", payment: pay, paid: false, note: $("#note").value.trim(),
    rider: null, history: { new: Date.now() },
  };
  placing = true; renderCart();
  try {
    await store.createOrder(order, settings);
  } catch (err) {
    placing = false; renderCart();
    if (String(err.message).includes("SLOT_FULL")) { toast("That slot just filled up. Pick another.", "bad"); return renderSlots(); }
    console.error(err); return toast("Couldn't place the order. Check your internet and try again.", "bad");
  }
  placing = false;
  const mine = load(LS.mine, []); mine.unshift({ id: order.id, code: order.code, at: order.createdAt });
  localStorage.setItem(LS.mine, JSON.stringify(mine.slice(0, 10)));
  cart.clear(); changed(); closeDrawer(); showSuccess(order); trackPill();
};

// ---------------- success ----------------
function showSuccess(o) {
  $("#sCode").textContent = o.code;
  // Without Firebase the kitchen only hears about the order through WhatsApp
  $("#sTitle").textContent = DEMO ? "One last step!" : "Order placed!";
  $("#sText").textContent = o.mode === "delivery"
    ? `We'll deliver ${o.slotLabel.startsWith("ASAP") ? "as soon as it's ready" : "in your slot: " + o.slotLabel}. Send it on WhatsApp so the kitchen confirms faster.`
    : `Pickup: ${o.slotLabel}. Show code ${o.code} at the counter.`;
  if (DEMO) $("#sText").textContent = `Tap the green button to send order ${o.code} to V9 on WhatsApp. The kitchen starts once they reply.`;
  $("#sWa").href = waLink(orderText(o));
  $("#sTrack").href = `track.html?id=${o.id}`;
  const payBtn = $("#sPay"), qr = $("#qr");
  if (o.payment === "upi" && !CONFIG.upiId) {
    payBtn.hidden = true; qr.classList.remove("show");
    $("#sText").textContent += " (Demo: UPI payment turns on once the restaurant adds its UPI ID.)";
  } else if (o.payment === "upi") {
    payBtn.hidden = false; payBtn.textContent = `Pay ${rupee(o.total)} with UPI`; payBtn.href = upiLink(o);
    if (window.qrcode && !matchMedia("(pointer:coarse)").matches) {
      const q = qrcode(0, "M"); q.addData(upiLink(o)); q.make();
      qr.innerHTML = q.createImgTag(5, 8, "UPI QR code"); qr.classList.add("show");
    }
  } else { payBtn.hidden = true; qr.classList.remove("show"); }
  $("#success").classList.add("open"); $("#scrim2").classList.add("open");
  confetti();
}
function closeSuccess() { $("#success").classList.remove("open"); $("#scrim2").classList.remove("open"); }
$("#scrim2").onclick = closeSuccess; $("#sClose").onclick = closeSuccess;
function confetti() {
  if (reduceMotion) return;
  const colors = ["#ff7a3d", "#ffb35c", "#f8efe6", "#3ad07a", "#e5483f"];
  for (let i = 0; i < 70; i++) {
    const c = document.createElement("div"); c.className = "confetti";
    c.style.left = Math.random() * 100 + "vw"; c.style.background = colors[i % colors.length];
    document.body.append(c);
    c.animate([{ transform: `translateY(0) rotate(0)` }, { transform: `translate(${(Math.random() - 0.5) * 200}px, ${innerHeight + 40}px) rotate(${Math.random() * 720}deg)` }],
      { duration: 1800 + Math.random() * 1400, delay: Math.random() * 300, easing: "cubic-bezier(.2,.6,.4,1)" }).onfinish = () => c.remove();
  }
}

function trackPill() {
  const mine = load(LS.mine, []);
  const recent = mine.find((m) => Date.now() - m.at < 6 * 3600e3);
  const p = $("#trackPill");
  if (recent) { p.href = `track.html?id=${recent.id}`; p.classList.add("show"); } else p.classList.remove("show");
  $("#mTrack").href = recent ? `track.html?id=${recent.id}` : "track.html";
  $("#mTrack").classList.toggle("live", !!recent);
  $("#mTrackSub").textContent = recent ? `● Live · ${recent.code}` : "See your order status";
}

// ---------------- mobile menu ----------------
function setMenu(open) {
  $("#mnav").classList.toggle("open", open); $("#mnav").setAttribute("aria-hidden", String(!open));
  $("#menuBtn").setAttribute("aria-expanded", String(open)); $("#menuBtn").setAttribute("aria-label", open ? "Close menu" : "Open menu");
  document.body.classList.toggle("menu-open", open); document.body.classList.toggle("locked", open);
}
$("#menuBtn").onclick = () => setMenu(!$("#mnav").classList.contains("open"));
$$("#mnav a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
addEventListener("keydown", (e) => e.key === "Escape" && setMenu(false));
$("#mWa").href = waLink("Hi V9! I have a question about ordering.");
if (CONFIG.phone) $("#mCall").href = "tel:" + CONFIG.phone.replace(/\s/g, ""); else $("#mCall").hidden = true;

// ---------------- boot ----------------
let first = true;
store.onSettings((s) => {
  settings = s;
  if (first) { first = false; renderMenu(); setMode(mode); renderBadges(); trackPill(); }
  else { refreshControls(); if (step === 2 && $("#drawer").classList.contains("open")) renderSlots(); }
  renderStatus();
});
demoBadge();
