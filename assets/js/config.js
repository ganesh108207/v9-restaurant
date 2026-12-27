// ============================================================
//  V9 — SITE CONFIG.  Restaurant details anni ikkada matrame.
//  Values marked  TODO  are placeholders: owner nunchi confirm cheyali.
// ============================================================

export const CONFIG = {
  name: "V9 Multi Cuisine Restaurant",
  shortName: "V9",
  tagline: "Biryani, curries & tandoori — fresh from our kitchen, near Aditya & Pragati.",
  area: "Surampalem, Kakinada District",

  // Restaurant location (Google Maps pin)
  location: { lat: 17.0835625, lng: 82.0618125 },
  mapsUrl: "https://maps.app.goo.gl/aMrf1DNVz7i1GgNe7",

  // TODO: owner WhatsApp number, country code tho, + leda spaces lekunda
  whatsapp: "",                     // e.g. "919876543210"  (empty = customer picks the chat)
  phone: "",                        // TODO e.g. "+91 98765 43210"
  // TODO: owner UPI ID (GPay / PhonePe / Paytm)
  upiId: "",                        // TODO e.g. "name@okaxis"  (empty = UPI pay button hidden)
  upiName: "V9 Restaurant",

  // TODO: timings confirm cheyali (24h format)
  hours: { open: "11:00", close: "23:00" },

  // Delivery rules
  delivery: {
    maxKm: 5,                       // TODO: entha dooram varaku delivery
    minOrder: 150,                  // TODO
    // distance slabs (GPS share chesinappudu)
    slabs: [
      { upToKm: 1.5, fee: 20 },
      { upToKm: 3, fee: 30 },
      { upToKm: 5, fee: 40 },
    ],
    // Quick picks (GPS share cheyyakapothe)  — TODO fees confirm
    landmarks: [
      { id: "aditya", label: "Aditya University", fee: 20 },
      { id: "pragati", label: "Pragati Engineering College", fee: 20 },
      { id: "surampalem", label: "Surampalem village", fee: 30 },
      { id: "other", label: "Other (we'll confirm fee)", fee: 40 },
    ],
  },
  packingFee: 0,                    // TODO: per order packing charge, unte

  // Order time slots
  slotMinutes: 30,
  defaultSlotCapacity: 25,          // owner dashboard nunchi maarchochu
  defaultPrepMinutes: 25,

  // Demo dashboard PIN (Firebase lekunda demo mode lo matrame)
  demoPin: "9999",

  // ------------------------------------------------------------
  // Firebase — null unte site DEMO MODE lo run avtundi (browser lo
  // matrame data). README lo steps follow chesi config paste cheyandi.
  // ------------------------------------------------------------
  firebase: null,
  // firebase: {
  //   apiKey: "...", authDomain: "...", projectId: "...",
  //   storageBucket: "...", messagingSenderId: "...", appId: "..."
  // },
};

// Setup lo inka pending unnavi — demo badge lo chupistam
export const SETUP_PENDING = [
  "WhatsApp number & phone",
  "UPI ID",
  "Opening hours",
  "Delivery distance, fees & minimum order",
  "Real food photos & logo",
  "Menu items marked “confirm” (blurry in photos)",
  "Firebase project (for live orders & tracking)",
];
