import { CONFIG } from "./config.js?v=20261227134348";
import { store, DEMO } from "./store.js?v=20261227134348";
import { $, rupee, esc, toast, km, makeMap, pin } from "./ui.js?v=20261227134348";

const wantId = new URLSearchParams(location.search).get("id");
let orders = [], activeId = null, watchId = null, simTimer = null, wake = null, lastSent = null, map, meM, dstM, started = false;

// ---------------- auth ----------------
if (DEMO) {
  $("#emailField").style.display = "none"; $("#passLabel").textContent = "Demo PIN";
  $("#loginHint").textContent = "Staff only.";
}
$("#loginForm").onsubmit = async (e) => {
  e.preventDefault();
  try { await store.signIn($("#email").value.trim(), $("#pass").value); if (DEMO) boot(); } catch { toast("Wrong login", "bad"); }
};
$("#outBtn").onclick = async () => { stop(); await store.signOut(); location.reload(); };
store.onAuth((u) => (u ? boot() : (($("#login").style.display = ""), ($("#app").style.display = "none"))));

function boot() {
  if (started) return; started = true;
  $("#login").style.display = "none"; $("#app").style.display = "";
  store.onOrders((list) => {
    orders = list.filter((o) => o.mode === "delivery" && ["accepted", "preparing", "out"].includes(o.status));
    if (activeId && !orders.find((o) => o.id === activeId)) stop();
    render();
  });
}

// ---------------- UI ----------------
function render() {
  const list = orders.slice().sort((a, b) => (b.id === wantId) - (a.id === wantId) || a.createdAt - b.createdAt);
  $("#list").innerHTML = list.length ? list.map((o) => {
    const a = o.address;
    return `<div class="ocard" data-id="${esc(o.id)}">
      <header><b>${esc(o.code)}</b><span class="pill ${o.status === "out" ? "good" : ""}">${o.status === "out" ? "on the way" : o.status}</span></header>
      <div class="meta"><span>👤 ${esc(o.customer.name)} · ${esc(o.customer.phone)}</span><span>📍 ${esc(a?.text)}${a?.landmark ? " · " + esc(a.landmark) : ""}${a?.km ? ` · ${a.km.toFixed(1)} km` : ""}</span>
      <span>💰 ${rupee(o.total)} · ${o.paid ? "paid" : o.payment === "upi" ? "UPI (check payment)" : "collect cash"}</span></div>
      <div class="acts">${activeId === o.id ? `<span class="pill good">sharing location</span>` : `<button class="btn" data-start>Start delivery</button>`}</div></div>`;
  }).join("") : `<p class="muted">No deliveries right now. New ones appear here automatically.</p>`;
  renderLive();
}

function renderLive() {
  const o = orders.find((x) => x.id === activeId);
  if (!o) { $("#liveBox").innerHTML = ""; map = null; return; }
  if (!$("#liveBox .rider-live")) {
    const a = o.address;
    const nav = a?.lat ? `https://www.google.com/maps/dir/?api=1&destination=${a.lat},${a.lng}&travelmode=two-wheeler` : `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent((a?.text || "") + " " + (a?.landmark || "") + " Surampalem")}`;
    $("#liveBox").innerHTML = `<div class="rider-live">
      <span class="kicker" style="color:var(--ok);margin:0"><span class="dot-live" style="display:inline-block;margin-right:8px"></span>Live location on</span>
      <div class="big">${esc(o.code)} → ${esc(o.customer.name)}</div>
      <p class="muted" style="margin:0;font-size:14px">Keep this screen open while riding. The customer sees you on their map.</p>
      <div class="rider-map" id="rmap"></div>
      <p class="muted" id="gpsInfo" style="font-size:13px;margin:0 0 14px">Waiting for GPS…</p>
      <div class="acts" style="display:flex;gap:8px;flex-wrap:wrap">
        <a class="btn sm" href="${nav}" target="_blank" rel="noopener">Navigate ↗</a>
        <a class="btn ghost sm" href="tel:${esc(o.customer.phone)}">Call customer</a>
        <button class="btn wa sm" id="doneBtn">Delivered ✓</button>
        ${DEMO ? `<button class="btn ghost sm" id="simBtn">▶ Simulate ride (demo)</button>` : ""}
      </div></div>`;
    map = makeMap($("#rmap"), CONFIG.location, 15);
    L.marker([CONFIG.location.lat, CONFIG.location.lng], { icon: pin("shop", "V9") }).addTo(map);
    if (a?.lat) dstM = L.marker([a.lat, a.lng], { icon: pin("home", "🏠") }).addTo(map);
    $("#doneBtn").onclick = async () => {
      await store.updateOrder(o.id, { status: "delivered", history: { ...(o.history || {}), delivered: Date.now() } });
      toast("Delivered — great job!"); stop();
    };
    $("#simBtn") && ($("#simBtn").onclick = () => simulate(o));
  }
}

$("#list").addEventListener("click", async (e) => {
  if (!e.target.closest("[data-start]")) return;
  const id = e.target.closest("[data-id]").dataset.id, o = orders.find((x) => x.id === id);
  if (activeId && activeId !== id) stop();
  activeId = id;
  if (o.status !== "out") await store.updateOrder(id, { status: "out", history: { ...(o.history || {}), out: Date.now() } });
  startGps(); keepAwake(); render();
});

// ---------------- GPS sharing (free: browser Geolocation + Firestore) ----------------
function send(lat, lng, acc) {
  const now = Date.now();
  // throttle: every 8 s, or sooner if moved > 25 m  (keeps Firestore writes inside the free tier)
  if (lastSent && now - lastSent.t < 8000 && km(lastSent, { lat, lng }) < 0.025) return;
  lastSent = { lat, lng, t: now };
  store.updateOrder(activeId, { rider: { lat: +lat.toFixed(6), lng: +lng.toFixed(6), ts: now, acc: Math.round(acc || 0) } });
  if (map) {
    if (!meM) meM = L.marker([lat, lng], { icon: pin("rider", "🛵"), zIndexOffset: 1000 }).addTo(map); else meM.setLatLng([lat, lng]);
    map.panTo([lat, lng]);
  }
  const info = $("#gpsInfo"); if (info) info.textContent = `Sent ${new Date(now).toLocaleTimeString()}${acc ? ` · accuracy ±${Math.round(acc)} m` : ""}`;
}
function startGps() {
  if (!("geolocation" in navigator)) return toast("GPS not available on this phone", "bad");
  watchId = navigator.geolocation.watchPosition((p) => send(p.coords.latitude, p.coords.longitude, p.coords.accuracy),
    (err) => toast(err.code === 1 ? "Allow location access to share your ride" : "GPS signal lost, retrying…", "bad"),
    { enableHighAccuracy: true, maximumAge: 5000, timeout: 20000 });
}
async function keepAwake() {
  try { wake = await navigator.wakeLock?.request("screen"); } catch {}
}
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "visible" && activeId) keepAwake();
  else if (activeId) toast("Keep this page open so the customer can track you");
});
function stop() {
  if (watchId != null) navigator.geolocation.clearWatch(watchId);
  clearInterval(simTimer); watchId = null; simTimer = null; activeId = null; lastSent = null; meM = null; dstM = null;
  wake?.release?.(); wake = null; $("#liveBox").innerHTML = ""; render();
}

// demo: fake a ride from the restaurant to the customer in ~60 s
function simulate(o) {
  if (watchId != null) { navigator.geolocation.clearWatch(watchId); watchId = null; }
  clearInterval(simTimer);
  const A = CONFIG.location, B = o.address?.lat ? { lat: o.address.lat, lng: o.address.lng } : { lat: A.lat + 0.009, lng: A.lng + 0.007 };
  let k = 0; toast("Simulating ride — open the customer's tracking page");
  simTimer = setInterval(() => {
    k = Math.min(1, k + 1 / 30);
    const wob = Math.sin(k * Math.PI * 3) * 0.0006;
    lastSent = null; send(A.lat + (B.lat - A.lat) * k + wob, A.lng + (B.lng - A.lng) * k, 8);
    if (k >= 1) clearInterval(simTimer);
  }, 2000);
}
