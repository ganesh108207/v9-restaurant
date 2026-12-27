import { CONFIG } from "./config.js?v=20261227133510";
import { store, STATUS_FLOW, STATUS_LABEL } from "./store.js?v=20261227133510";
import { $, rupee, esc, km, waLink, upiLink, makeMap, pin, fmtTime, demoBadge } from "./ui.js?v=20261227133510";

const params = new URLSearchParams(location.search);
const mine = (() => { try { return JSON.parse(localStorage.getItem("v9.myOrders")) || []; } catch { return []; } })();
const id = params.get("id") || mine[0]?.id;

if (CONFIG.phone) $("#callBtn").href = "tel:" + CONFIG.phone.replace(/\s/g, ""); else $("#callBtn").hidden = true;
demoBadge();

const SUB = {
  new: "Waiting for the restaurant to accept", accepted: "The kitchen has your order", preparing: "Fresh on the stove",
  ready: "Head over — it's hot and packed", out: "Your rider is on the way", delivered: "Enjoy your meal!", picked: "Enjoy your meal!",
};

let map, shopM, homeM, riderM, lastStatus, fitted = false;

function notFound() {
  $("#notFound").style.display = "";
  $("#recent").innerHTML = mine.slice(0, 4).map((m) => `<a class="btn ghost sm" href="track.html?id=${encodeURIComponent(m.id)}">${esc(m.code)} · ${new Date(m.at).toLocaleString()}</a>`).join("");
}
if (!id) notFound();
else store.onOrder(id, (o) => (o ? render(o) : notFound()));

function render(o) {
  $("#notFound").style.display = "none"; $("#view").style.display = "";
  const flow = STATUS_FLOW[o.mode];
  const cur = o.status === "rejected" ? -1 : flow.indexOf(o.status);
  $("#tKicker").textContent = o.mode === "delivery" ? "Delivery order" : "Takeaway order";
  $("#tTitle").textContent = STATUS_LABEL[o.status] || "Order placed";
  $("#tCode").textContent = o.code;
  document.title = `${STATUS_LABEL[o.status]} · ${o.code} — V9`;

  $("#timeline").innerHTML = o.status === "rejected"
    ? `<li class="now"><span class="b"></span><b>Order cancelled</b><small>${esc(o.rejectReason || "The restaurant couldn't take this order. Please call us.")}</small></li>`
    : flow.map((s, i) => {
        const t = o.history?.[s];
        return `<li class="${i < cur || (i === cur && i === flow.length - 1) ? "done" : i === cur ? "now" : ""}"><span class="b"></span><b>${STATUS_LABEL[s]}</b><small>${i === cur ? esc(SUB[s]) : t ? fmtTime(new Date(t)) : ""}</small></li>`;
      }).join("");

  $("#tItems").innerHTML = o.items.map((i) => `<div style="display:flex;justify-content:space-between;padding:6px 0;font-size:14.5px"><span>${i.q} × ${esc(i.n)}${i.variant ? ` <span class="muted">(${esc(i.variant)})</span>` : ""}</span><b>${rupee(i.p * i.q)}</b></div>`).join("");
  $("#tBill").innerHTML = `${o.deliveryFee ? `<div><span>Delivery</span><span>${rupee(o.deliveryFee)}</span></div>` : ""}<div class="total"><span>${o.paid ? "Paid" : o.payment === "upi" ? "To pay (UPI)" : o.mode === "delivery" ? "Cash on delivery" : "Pay at counter"}</span><span>${rupee(o.total)}</span></div>`;
  const pay = $("#tPay"); pay.hidden = !(CONFIG.upiId && o.payment === "upi" && !o.paid && o.status !== "rejected"); pay.href = upiLink(o); pay.textContent = `Pay ${rupee(o.total)} with UPI`;
  $("#tWa").href = waLink(`Hi V9, about my order ${o.code}`);

  if (lastStatus && lastStatus !== o.status) navigator.vibrate?.([80, 60, 80]);
  lastStatus = o.status;
  renderMap(o);
}

function renderMap(o) {
  if (!map) {
    map = makeMap($("#map"), CONFIG.location, 15);
    shopM = L.marker([CONFIG.location.lat, CONFIG.location.lng], { icon: pin("shop", "V9") }).addTo(map).bindTooltip("V9 kitchen");
  }
  const home = o.address?.lat ? { lat: o.address.lat, lng: o.address.lng } : null;
  if (home && !homeM) homeM = L.marker([home.lat, home.lng], { icon: pin("home", "🏠") }).addTo(map).bindTooltip("You");

  const live = o.mode === "delivery" && o.status === "out" && o.rider?.lat;
  const wait = $("#mapWait");
  if (o.mode === "takeaway") {
    const ready = ["ready", "picked"].includes(o.status);
    wait.style.display = ready ? "none" : "";
    $("#waitTitle").textContent = ready ? "" : "Cooking your food";
    $("#waitSub").innerHTML = `Pickup at V9 · ${esc(o.slotLabel)}<br><a class="btn ghost sm" style="margin-top:14px" target="_blank" rel="noopener" href="https://www.google.com/maps/dir/?api=1&destination=${CONFIG.location.lat},${CONFIG.location.lng}">Directions ↗</a>`;
    if (!fitted) { map.setView([CONFIG.location.lat, CONFIG.location.lng], 16); fitted = true; }
    return;
  }
  if (o.status === "delivered") { wait.style.display = ""; $("#waitTitle").textContent = "Delivered"; $("#waitSub").textContent = "Thanks for ordering from V9!"; $("#eta").style.display = "none"; return; }
  wait.style.display = live ? "none" : "";
  if (!live) {
    $("#waitTitle").textContent = o.status === "out" ? "Rider is starting…" : "Cooking your food";
    $("#waitSub").textContent = o.status === "out" ? "Waiting for the rider's GPS." : "The map goes live when your rider leaves.";
    if (!fitted && home) { map.fitBounds([[CONFIG.location.lat, CONFIG.location.lng], [home.lat, home.lng]], { padding: [60, 60] }); fitted = true; }
    return;
  }
  const r = o.rider;
  if (!riderM) riderM = L.marker([r.lat, r.lng], { icon: pin("rider", "🛵"), zIndexOffset: 1000 }).addTo(map);
  else glide(riderM, r.lat, r.lng);
  if (!fitted || !map.getBounds().pad(-0.1).contains([r.lat, r.lng])) {
    const pts = [[r.lat, r.lng]]; if (home) pts.push([home.lat, home.lng]);
    pts.length > 1 ? map.fitBounds(pts, { padding: [80, 80], maxZoom: 17 }) : map.setView(pts[0], 16);
    fitted = true;
  }
  // ETA: road ≈ 1.3 × straight line, bike ≈ 22 km/h in town
  const eta = $("#eta"); eta.style.display = "";
  if (home) {
    const d = km(r, home) * 1.3, mins = Math.max(1, Math.round((d / 22) * 60));
    $("#etaVal").textContent = d < 0.08 ? "Arriving" : `${mins} min`;
    $("#etaSub").textContent = `${d.toFixed(1)} km away`;
  } else { $("#etaVal").textContent = "On the way"; $("#etaSub").textContent = ""; }
  const age = (Date.now() - r.ts) / 1000;
  if (age > 90) $("#etaSub").textContent += ` · updated ${Math.round(age / 60)} min ago`;
}

// smooth marker movement between GPS updates
function glide(m, lat, lng) {
  const a = m.getLatLng(), t0 = performance.now(), D = 1200;
  const step = (t) => {
    const k = Math.min(1, (t - t0) / D), e = 1 - Math.pow(1 - k, 3);
    m.setLatLng([a.lat + (lat - a.lat) * e, a.lng + (lng - a.lng) * e]);
    if (k < 1) requestAnimationFrame(step);
  };
  requestAnimationFrame(step);
}
