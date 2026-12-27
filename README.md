# V9 Multi Cuisine Restaurant — Online ordering site

Delivery + Takeaway website. Domain tappa **migathavi anni free**.

| Page | Evaru vaadutaru | Em chestundi |
|---|---|---|
| `index.html` | Customers | Menu, cart, delivery/takeaway, GPS location, time slots, UPI/COD, WhatsApp order |
| `track.html?id=…` | Customers | Live order status + rider live map (Blinkit style) |
| `admin.html` | Owner | Orders board, accept/reject, kitchen busy, slot limit, sold-out items, banner |
| `rider.html` | Delivery boy | GPS share, navigate, mark delivered |

## Free stack
- **Hosting:** Cloudflare Pages (free, unlimited bandwidth). `_headers` file lo security headers unnayi.
- **Database + live updates:** Firebase Firestore (Spark free plan). Free limit cross aithe bill raadu, aa roju ki aagipotundi.
- **Staff login:** Firebase Auth email/password (free).
- **Maps:** Leaflet + OpenStreetMap (free, API key ledu).
- **Payments:** UPI deep link + QR (commission ledu) + Cash.
- **Notifications:** WhatsApp click-to-chat link + dashboard sound/browser notification (free).

## Demo mode (ippudu)
`assets/js/config.js` lo `firebase: null` unte site **demo mode** lo run avtundi. Data browser lone untundi.
Demo cheyyadaniki: order place cheyandi → kotha tab lo `admin.html` (PIN `9999`) → Accept → Start cooking → Send out →
`rider.html` lo **Start delivery** → **Simulate ride** → customer `track.html` lo bike move avtundi.

Local ga open cheyyali ante oka server kavali (ES modules): `npx serve .` ani run chesi http://localhost:3000 open cheyandi.

## Update chesinappudu
Push cheyyadaniki mundu `node tools/bump-version.mjs` run cheyandi. CSS/JS links ki kotha version number vastundi, so phones paatha cached files vaadavu.

## Go-live steps
1. **Owner details:** `assets/js/config.js` lo `TODO` values anni maarchandi (WhatsApp, UPI ID, hours, fees).
2. **Menu:** `assets/js/menu.js` lo `c: true` unna items owner tho confirm chesi `c: true` teeseyandi.
3. **Photos:** `assets/img/` lo same file names tho restaurant real photos pettandi (ippudu Unsplash stock photos unnayi).
4. **Firebase (free):**
   - console.firebase.google.com → New project → **Firestore Database** create (region: `asia-south1`).
   - **Authentication** → Email/Password enable → owner & rider kosam users add cheyandi.
   - Firestore lo `staff` collection → document ID = user UID → any field (e.g. `role: "owner"`).
   - Firestore → Rules → `firestore.rules` content paste → Publish.
   - Firestore → Indexes: orders dashboard first time open chesinappudu console lo index link vastundi, click chesi create cheyandi.
   - Project settings → Web app add → config object ni `config.js` lo `firebase:` ki paste cheyandi.
   - `config/settings` document first time dashboard nunchi toggle maarchagane auto create avtundi.
5. **Deploy:** GitHub repo → Cloudflare Pages → connect → build command empty, output folder `/`.
6. **Domain:** Cloudflare Pages → Custom domains → domain add.
7. `robots.txt` & `<meta name="robots" content="noindex">` live ki mundu teeseyandi.

## Free-tier limits (approx — Firebase pricing page lo check cheyandi)
- Firestore: ~50k reads/day, ~20k writes/day → rojuki ~150 live-tracked deliveries, plain orders thousands.
- Rider GPS 8 sec ki okasari (or 25 m move aithe) pamputundi, writes save avvadaniki.

## Known limits
- Rider page phone lo open ga undali (Screen Wake Lock vaadi screen on ga unchutam). Background tracking ki native app kavali.
- UPI payment auto-verify avvadu: owner app lo chusi dashboard lo **Mark paid** nokkali. Auto kavalante tarvata Razorpay (~2% per txn).
- Prices browser lo calculate avtayi; dashboard menu tho recheck chesi mismatch unte ⚠ chupistundi.

Photo credits: Unsplash (free licence) — placeholders only.
