import { CONFIG } from "./config.js";
import { MENU, priceOf } from "./menu.js";
import { store, DEMO, STATUS_LABEL } from "./store.js";
import { $, $$, rupee, esc, toast, ping, fmtTime, waLink } from "./ui.js";

let settings = null, orders = [], known = null, alerts = false, unsubOrders = null;

// ---------------- auth ----------------
if (DEMO) {
  $("#emailField").style.display = "none";
  $("#passLabel").textContent = "Demo PIN";
  $("#pass").type = "password"; $("#pass").inputMode = "numeric";
  $("#loginHint").textContent = `Demo mode: PIN is ${CONFIG.demoPin}. With Firebase, staff sign in with email & password.`;
  $("#demoTab").hidden = false;
}
$("#loginForm").onsubmit = async (e) => {
  e.preventDefault();
  try { await store.signIn($("#email").value.trim(), $("#pass").value); if (DEMO) boot({ demo: true }); }
  catch { toast("Wrong login", "bad"); }
};
$("#outBtn").onclick = async () => { await store.signOut(); location.reload(); };
store.onAuth((u) => (u ? boot(u) : showLogin()));

function showLogin() { $("#login").style.display = ""; $("#app").style.display = "none"; }
function boot() {
  if (unsubOrders) return;
  $("#login").style.display = "none"; $("#app").style.display = "";
  store.onSettings((s) => { settings = s; renderControls(); renderSoldOut(); });
  unsubOrders = store.onOrders((list) => { orders = list; checkNew(); renderBoard(); renderKpis(); }) || true;
}

// ---------------- alerts ----------------
$("#soundBtn").onclick = async () => {
  alerts = true; ping();
  if ("Notification" in window && Notification.permission === "default") await Notification.requestPermission();
  $("#soundBtn").textContent = "🔔 Alerts on"; toast("You'll hear a ping for every new order");
};
function checkNew() {
  const ids = new Set(orders.map((o) => o.id));
  if (known) {
    const fresh = orders.filter((o) => !known.has(o.id));
    if (fresh.length) {
      if (alerts) ping();
      if (alerts && "Notification" in window && Notification.permission === "granted")
        fresh.forEach((o) => new Notification(`New ${o.mode} order ${o.code}`, { body: `${o.customer.name} · ${rupee(o.total)}` }));
      fresh.forEach((o) => (o._fresh = true));
    }
  }
  known = ids;
  const n = orders.filter((o) => o.status === "new").length;
  document.title = (n ? `(${n}) ` : "") + "V9 — Owner dashboard";
}

// ---------------- controls ----------------
function renderControls() {
  $$("[data-set]").forEach((i) => (i.checked = !!settings[i.dataset.set]));
  $$("[data-num]").forEach((i) => { if (document.activeElement !== i) i.value = settings[i.dataset.num]; });
  if (document.activeElement !== $("#notice")) $("#notice").value = settings.notice || "";
}
$$("[data-set]").forEach((i) => (i.onchange = () => store.updateSettings({ [i.dataset.set]: i.checked }).then(() => toast("Saved"))));
$$("[data-num]").forEach((i) => (i.onchange = () => {
  const v = Math.max(+i.min, Math.min(+i.max, Math.round(+i.value || 0)));
  store.updateSettings({ [i.dataset.num]: v }).then(() => toast("Saved"));
}));
$("#notice").onchange = (e) => store.updateSettings({ notice: e.target.value.trim().slice(0, 90) }).then(() => toast("Banner updated"));

// tabs
$$(".tabs button").forEach((b) => (b.onclick = () => {
  $$(".tabs button").forEach((x) => x.classList.toggle("on", x === b));
  ["board", "soldout", "demo"].forEach((t) => ($("#tab-" + t).hidden = t !== b.dataset.tab));
}));
$("#resetBtn").onclick = async () => { if (confirm("Clear all demo orders?")) { await store.resetDemo(); known = null; toast("Cleared"); } };

// ---------------- sold out ----------------
function renderSoldOut() {
  const so = new Set(settings.soldOut || []);
  $("#soList").innerHTML = MENU.map((c) => `<h4 style="grid-column:1/-1;margin:16px 0 4px;color:var(--muted)">${esc(c.name)}</h4>` +
    c.items.map((it) => `<label><input type="checkbox" data-so="${it.id}" ${so.has(it.id) ? "checked" : ""}>${esc(it.n)}</label>`).join("")).join("");
}
$("#soList").addEventListener("change", (e) => {
  const id = e.target.dataset.so; if (!id) return;
  const so = new Set(settings.soldOut || []); e.target.checked ? so.add(id) : so.delete(id);
  store.updateSettings({ soldOut: [...so] }).then(() => toast(e.target.checked ? "Marked sold out" : "Back on the menu"));
});

// ---------------- KPIs ----------------
function renderKpis() {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const t = orders.filter((o) => o.createdAt >= today && o.status !== "rejected");
  const active = orders.filter((o) => !["delivered", "picked", "rejected"].includes(o.status)).length;
  $("#kpis").innerHTML = [
    [t.length, "orders today"], [rupee(t.reduce((s, o) => s + o.total, 0)), "sales today"], [active, "active now"],
    [t.filter((o) => o.mode === "delivery").length, "deliveries"], [t.filter((o) => o.mode === "takeaway").length, "takeaways"],
  ].map(([b, s]) => `<div class="kpi"><b>${b}</b><span>${s}</span></div>`).join("");
}

// ---------------- board ----------------
const COLS = [
  { t: "New", f: (o) => o.status === "new" },
  { t: "Kitchen", f: (o) => ["accepted", "preparing"].includes(o.status) },
  { t: "Ready / On the way", f: (o) => ["ready", "out"].includes(o.status) },
  { t: "Done", f: (o) => ["delivered", "picked", "rejected"].includes(o.status), limit: 25 },
];
const NEXT = {
  new: [["accepted", "Accept"], ["rejected", "Reject"]],
  accepted: [["preparing", "Start cooking"]],
  preparing: { delivery: [["out", "Send out"]], takeaway: [["ready", "Ready for pickup"]] },
  ready: [["picked", "Picked up"]],
  out: [["delivered", "Delivered"]],
};

/** recompute prices from the menu, so a tampered cart is caught */
function priceCheck(o) {
  let sum = 0, bad = [];
  for (const i of o.items) {
    const real = priceOf(i.id, i.variant);
    if (real == null || real !== i.p) bad.push(i.n);
    sum += (real ?? i.p) * i.q;
  }
  const expect = sum + (o.deliveryFee || 0) + (o.packing || 0);
  return { ok: !bad.length && expect === o.total, expect, bad };
}

function card(o) {
  const pc = priceCheck(o);
  const nx = NEXT[o.status]; const acts = Array.isArray(nx) ? nx : nx?.[o.mode] || [];
  const a = o.address;
  const mapUrl = a?.lat ? `https://www.google.com/maps/dir/?api=1&destination=${a.lat},${a.lng}` : null;
  return `<div class="ocard ${o._fresh ? "fresh" : ""}" data-id="${esc(o.id)}">
    <header><b>${esc(o.code)}</b><span class="pill ${o.mode === "delivery" ? "del" : "tk"}">${o.mode}</span></header>
    ${pc.ok ? "" : `<div class="warn-box">⚠ Price mismatch. Should be ${rupee(pc.expect)}${pc.bad.length ? ` (check: ${esc(pc.bad.join(", "))})` : ""}</div>`}
    <ul>${o.items.map((i) => `<li><span>${i.q} × ${esc(i.n)}${i.variant ? ` (${esc(i.variant)})` : ""}</span><span>${rupee(i.p * i.q)}</span></li>`).join("")}</ul>
    <div class="meta">
      <span><b style="color:var(--text)">${rupee(o.total)}</b> · ${o.payment === "upi" ? "UPI" : "Cash"} ${o.paid ? '<span class="pill good">paid</span>' : '<span class="pill">unpaid</span>'}</span>
      <span>⏰ ${esc(o.slotLabel)} · placed ${fmtTime(new Date(o.createdAt))}</span>
      <span>👤 ${esc(o.customer.name)} · <a href="tel:${esc(o.customer.phone)}">${esc(o.customer.phone)}</a></span>
      ${a ? `<span>📍 ${esc(a.text)}${a.landmark ? " · " + esc(a.landmark) : ""}${a.km ? ` · ${a.km.toFixed(1)} km` : ""} ${mapUrl ? `· <a href="${mapUrl}" target="_blank" rel="noopener">Map ↗</a>` : ""}</span>` : ""}
      ${o.note ? `<span>📝 ${esc(o.note)}</span>` : ""}
      ${o.status === "rejected" ? `<span class="pill bad" style="justify-self:start">cancelled</span>` : ""}
      ${o.status === "out" && o.rider?.ts ? `<span>🛵 rider GPS ${Math.round((Date.now() - o.rider.ts) / 1000)}s ago</span>` : ""}
    </div>
    <div class="acts">
      ${acts.map(([s, l]) => `<button class="btn ${s === "rejected" ? "ghost" : ""}" data-go="${s}">${l}</button>`).join("")}
      ${!o.paid && o.status !== "rejected" ? `<button class="btn ghost" data-paid>Mark paid</button>` : ""}
      <a class="btn ghost" target="_blank" rel="noopener" href="${waLink(`Hi ${o.customer.name}, this is V9 about your order ${o.code}: ${STATUS_LABEL[o.status]}.`, o.customer.phone.replace(/\D/g, ""))}">WhatsApp</a>
      ${o.mode === "delivery" && ["preparing", "out"].includes(o.status) ? `<button class="btn ghost" data-rider>Rider link</button>` : ""}
    </div></div>`;
}

function renderBoard() {
  $("#board").innerHTML = COLS.map((c) => {
    let list = orders.filter(c.f);
    if (c.t !== "Done") list = list.slice().reverse(); // oldest first for active columns
    const n = list.length; if (c.limit) list = list.slice(0, c.limit);
    return `<div class="col"><h4>${c.t}<span>${n}</span></h4>${list.map(card).join("") || `<p class="muted" style="font-size:13px;padding:0 6px">Nothing here.</p>`}</div>`;
  }).join("");
  orders.forEach((o) => delete o._fresh);
}

$("#board").addEventListener("click", async (e) => {
  const c = e.target.closest("[data-id]"); if (!c) return;
  const id = c.dataset.id, o = orders.find((x) => x.id === id);
  const go = e.target.closest("[data-go]");
  if (go) {
    const s = go.dataset.go; const patch = { status: s, history: { ...(o.history || {}), [s]: Date.now() } };
    if (s === "rejected") { const r = prompt("Reason for cancelling (customer will see this):", "Sorry, we can't take this order right now."); if (r === null) return; patch.rejectReason = r.slice(0, 140); }
    await store.updateOrder(id, patch); toast(STATUS_LABEL[s]);
  }
  if (e.target.closest("[data-paid]")) { await store.updateOrder(id, { paid: true }); toast("Marked paid"); }
  if (e.target.closest("[data-rider]")) {
    const url = `${location.origin}${location.pathname.replace(/[^/]*$/, "")}rider.html?id=${id}`;
    try { await navigator.clipboard.writeText(url); toast("Rider link copied — send it to the rider"); } catch { prompt("Rider link:", url); }
  }
});
setInterval(() => orders.length && renderBoard(), 15000); // refresh "x s ago"
