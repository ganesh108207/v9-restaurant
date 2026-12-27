// ============================================================
//  Data layer. Okate interface, rendu backends:
//   • DEMO mode  (CONFIG.firebase == null): browser localStorage lo
//     save avtundi. Okate browser lo tabs madhya live sync avtundi,
//     so demo lo customer / owner / rider pages pakkapakkana chupinchochu.
//   • LIVE mode  (Firebase config unte): Firestore free tier.
// ============================================================
import { CONFIG } from "./config.js?v=20261227133510";

export const DEMO = !CONFIG.firebase;

const DEFAULT_SETTINGS = {
  accepting: true,          // orders teesukuntunnama
  busy: false,              // kitchen rush — ASAP off, slots matrame
  delivery: true,
  takeaway: true,
  prepMinutes: CONFIG.defaultPrepMinutes,
  slotCapacity: CONFIG.defaultSlotCapacity,
  soldOut: [],
  notice: "",
};

export const STATUS_FLOW = {
  delivery: ["new", "accepted", "preparing", "out", "delivered"],
  takeaway: ["new", "accepted", "preparing", "ready", "picked"],
};
export const STATUS_LABEL = {
  new: "Order placed", accepted: "Accepted", preparing: "Being prepared",
  ready: "Ready for pickup", out: "Out for delivery", delivered: "Delivered",
  picked: "Picked up", rejected: "Cancelled",
};

export function newId(len = 20) {
  const a = "abcdefghijkmnpqrstuvwxyzABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const r = crypto.getRandomValues(new Uint8Array(len));
  return Array.from(r, (x) => a[x % a.length]).join("");
}
export const newCode = () => "V9-" + String(1000 + (crypto.getRandomValues(new Uint16Array(1))[0] % 9000));

// ------------------------------------------------------------------
//  DEMO backend
// ------------------------------------------------------------------
function demoBackend() {
  const K = { orders: "v9.orders", settings: "v9.settings", slots: "v9.slots" };
  const bc = "BroadcastChannel" in window ? new BroadcastChannel("v9-demo") : null;
  const subs = new Set();
  const read = (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch { return d; } };
  const write = (k, v) => { localStorage.setItem(k, JSON.stringify(v)); bc?.postMessage(k); fire(); };
  const fire = () => subs.forEach((f) => f());
  bc && (bc.onmessage = fire);
  window.addEventListener("storage", fire);
  const sub = (f) => { subs.add(f); f(); return () => subs.delete(f); };

  return {
    onSettings: (cb) => sub(() => cb({ ...DEFAULT_SETTINGS, ...read(K.settings, {}) })),
    async updateSettings(patch) { write(K.settings, { ...read(K.settings, {}), ...patch }); },

    async slotCounts(day) {
      const s = read(K.slots, {}); const out = {};
      for (const [k, v] of Object.entries(s)) if (k.startsWith(day)) out[k] = v;
      return out;
    },

    async createOrder(order, settings) {
      const slots = read(K.slots, {});
      const n = slots[order.slotKey] || 0;
      if (n >= settings.slotCapacity) throw new Error("SLOT_FULL");
      slots[order.slotKey] = n + 1;
      const orders = read(K.orders, {});
      orders[order.id] = order;
      localStorage.setItem(K.slots, JSON.stringify(slots));
      write(K.orders, orders);
      return order.id;
    },

    onOrder: (id, cb) => sub(() => cb(read(K.orders, {})[id] || null)),
    onOrders: (cb) => sub(() => {
      const since = Date.now() - 36 * 3600e3;
      cb(Object.values(read(K.orders, {})).filter((o) => o.createdAt > since).sort((a, b) => b.createdAt - a.createdAt));
    }),
    async updateOrder(id, patch) {
      const orders = read(K.orders, {});
      if (!orders[id]) return;
      orders[id] = { ...orders[id], ...patch };
      write(K.orders, orders);
    },

    // demo staff login = PIN
    onAuth(cb) { cb(sessionStorage.getItem("v9.staff") === "1" ? { demo: true } : null); },
    async signIn(_email, pin) {
      if (pin !== CONFIG.demoPin) throw new Error("Wrong PIN");
      sessionStorage.setItem("v9.staff", "1");
    },
    async signOut() { sessionStorage.removeItem("v9.staff"); },
    async resetDemo() { Object.values(K).forEach((k) => localStorage.removeItem(k)); bc?.postMessage("reset"); fire(); },
  };
}

// ------------------------------------------------------------------
//  FIREBASE backend (free Spark plan)
// ------------------------------------------------------------------
async function firebaseBackend() {
  const V = "12.7.0";
  const [{ initializeApp }, fs, au] = await Promise.all([
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-app.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-firestore.js`),
    import(`https://www.gstatic.com/firebasejs/${V}/firebase-auth.js`),
  ]);
  const app = initializeApp(CONFIG.firebase);
  const db = fs.getFirestore(app);
  const auth = au.getAuth(app);
  const settingsRef = fs.doc(db, "config", "settings");

  return {
    onSettings: (cb) => fs.onSnapshot(settingsRef, (s) => cb({ ...DEFAULT_SETTINGS, ...(s.data() || {}) }), () => cb(DEFAULT_SETTINGS)),
    updateSettings: (patch) => fs.setDoc(settingsRef, patch, { merge: true }),

    async slotCounts(day) {
      const q = fs.query(fs.collection(db, "slots"), fs.where("day", "==", day));
      const snap = await fs.getDocs(q); const out = {};
      snap.forEach((d) => (out[d.id] = d.data().count));
      return out;
    },

    async createOrder(order, settings) {
      const slotRef = fs.doc(db, "slots", order.slotKey);
      const orderRef = fs.doc(db, "orders", order.id);
      await fs.runTransaction(db, async (tx) => {
        const s = await tx.get(slotRef);
        const n = s.exists() ? s.data().count : 0;
        if (n >= settings.slotCapacity) throw new Error("SLOT_FULL");
        if (s.exists()) tx.update(slotRef, { count: n + 1 });
        else tx.set(slotRef, { count: 1, day: order.slotKey.slice(0, 8) });
        tx.set(orderRef, order);
      });
      return order.id;
    },

    onOrder: (id, cb) => fs.onSnapshot(fs.doc(db, "orders", id), (d) => cb(d.exists() ? d.data() : null), () => cb(null)),
    onOrders: (cb) => {
      const q = fs.query(fs.collection(db, "orders"), fs.where("createdAt", ">", Date.now() - 36 * 3600e3), fs.orderBy("createdAt", "desc"));
      return fs.onSnapshot(q, (snap) => cb(snap.docs.map((d) => d.data())));
    },
    updateOrder: (id, patch) => fs.updateDoc(fs.doc(db, "orders", id), patch),

    onAuth: (cb) => au.onAuthStateChanged(auth, cb),
    signIn: (email, pass) => au.signInWithEmailAndPassword(auth, email, pass),
    signOut: () => au.signOut(auth),
  };
}

export const store = DEMO ? demoBackend() : await firebaseBackend();
