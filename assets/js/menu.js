// ============================================================
//  V9 MENU — restaurant menu card (PDF) nunchi teesukunnadi.
//  Price maarchali ante ikkada number maarchi save cheyandi.
//
//  Item fields:
//    id    unique (maarchakandi — orders lo vaadutam)
//    n     name
//    p     price            (or)  v: [{ l: "Half", p: 130 }, ...]
//    veg   true = veg, false = non-veg
//    tag   optional badge ("Chef's pick", "Student fav" ...)
//    d     optional short description
//    c     true = menu photo lo clear ga ledu, owner confirm cheyali
// ============================================================

export const MENU = [
  {
    id: "combos", name: "V9 Special Combos", img: "thali", blurb: "Feeds the gang. Best value on the menu.",
    items: [
      { id: "combo-veg", n: "Veg Combo", p: 500, veg: true, tag: "Group deal",
        d: "Veg Manchuria · Paneer Biryani · Mushroom Fried Rice · Kaju Paneer Curry · 2 Butter Naan · Cold drink 750ml" },
      { id: "combo-nv", n: "Non-Veg Combo", p: 600, veg: false, tag: "Group deal",
        d: "Chicken 65 · Chicken Fry Biryani · Chicken Fried Rice · Chicken Curry Boneless · 2 Butter Naan · Cold drink 750ml" },
    ],
  },
  {
    id: "nv-biryani", name: "Non-Veg Biryani", img: "hero", blurb: "Dum and fry, slow-cooked the V9 way.",
    items: [
      { id: "b90-dum", n: "90 Biryani (Dum)", p: 90, veg: false, tag: "Student fav" },
      { id: "b90-fry", n: "90 Biryani (Fry)", p: 90, veg: false, tag: "Student fav" },
      { id: "egg-biryani", n: "Egg Biryani", p: 160, veg: false },
      { id: "ch-dum", n: "Chicken Dum Biryani", v: [{ l: "Half", p: 130 }, { l: "Full", p: 180 }], veg: false },
      { id: "ch-fry", n: "Chicken Fry Biryani", v: [{ l: "Half", p: 150 }, { l: "Full", p: 190 }], veg: false },
      { id: "roasted-b", n: "Roasted Biryani", p: 190, veg: false },
      { id: "lollipop-b", n: "Lollipop Biryani", p: 200, veg: false },
      { id: "wings-b", n: "Wings Biryani", p: 200, veg: false },
      { id: "moghalai-b", n: "Moghalai Biryani", p: 210, veg: false },
      { id: "v9-special-b", n: "V9 Special Biryani", p: 220, veg: false, tag: "Chef's pick" },
      { id: "joint-b", n: "Joint Biryani", p: 230, veg: false },
      { id: "mutton-b", n: "Mutton Biryani", p: 280, veg: false },
      { id: "prawns-b", n: "Prawns Biryani", p: 270, veg: false },
      { id: "fish-b", n: "Fish Biryani", p: 230, veg: false },
      { id: "mixed-b", n: "Mixed Biryani", p: 300, veg: false },
      { id: "family-dum", n: "Family Pack Biryani (Dum)", p: 340, veg: false },
      { id: "family-fry", n: "Family Pack Biryani (Fry)", p: 360, veg: false },
    ],
  },
  {
    id: "veg-biryani", name: "Veg Biryani", img: "vegbiryani", blurb: "Fragrant basmati, layered with veg, paneer & kaju.",
    items: [
      { id: "plain-b", n: "Plain Biryani", p: 100, veg: true },
      { id: "veg-b", n: "Veg Biryani", p: 150, veg: true },
      { id: "mixveg-b", n: "Mixed Veg Biryani", p: 200, veg: true },
      { id: "paneer-b", n: "Paneer Biryani", p: 160, veg: true },
      { id: "mushroom-b", n: "Mushroom Biryani", p: 160, veg: true },
      { id: "angara-b", n: "Angara Biryani", p: 190, veg: true },
      { id: "kaju-b", n: "Kaju Biryani", p: 210, veg: true },
      { id: "kajupaneer-b", n: "Kaju Paneer Biryani", p: 210, veg: true },
      { id: "kajumush-b", n: "Kaju Mushroom Biryani", p: 210, veg: true },
    ],
  },
  {
    id: "meals", name: "Meals", img: "rice", blurb: "Everyday lunch, sorted.",
    items: [
      // Menu photo lo item names cut ayyayi — owner confirm cheyali
      { id: "meal-90", n: "Veg Meals", p: 90, veg: true, c: true },
      { id: "meal-75", n: "Mini Meal", p: 75, veg: true, c: true },
      { id: "meal-110", n: "Curd Rice", p: 110, veg: true, c: true },
      { id: "meal-30", n: "Extra Rice", p: 30, veg: true, c: true },
    ],
  },
  {
    id: "fried-rice", name: "Fried Rice", img: "friedrice", blurb: "Wok-tossed, smoky, generous.",
    items: [
      // Ee page photo blur ga undi — names & prices confirm cheyali
      { id: "jeera-rice", n: "Jeera Rice", p: 120, veg: true, c: true },
      { id: "veg-fr", n: "Veg Fried Rice", p: 100, veg: true, c: true },
      { id: "veg-sch-fr", n: "Veg Schezwan Fried Rice", p: 120, veg: true, c: true },
      { id: "sp-veg-fr", n: "Special Veg Fried Rice", p: 150, veg: true, c: true },
      { id: "paneer-fr", n: "Paneer Fried Rice", p: 150, veg: true, c: true },
      { id: "sp-paneer-fr", n: "Special Paneer Fried Rice", p: 170, veg: true, c: true },
      { id: "mush-fr", n: "Mushroom Fried Rice", p: 150, veg: true, c: true },
      { id: "sp-mush-fr", n: "Special Mushroom Fried Rice", p: 170, veg: true, c: true },
      { id: "kaju-fr", n: "Kaju Fried Rice", p: 190, veg: true, c: true },
      { id: "sp-kaju-fr", n: "Special Kaju Fried Rice", p: 210, veg: true, c: true },
      { id: "egg-fr", n: "Egg Fried Rice", p: 120, veg: false, c: true },
      { id: "ch-fr", n: "Chicken Fried Rice", p: 140, veg: false, c: true },
      { id: "sp-ch-fr", n: "Special Chicken Fried Rice", p: 170, veg: false, c: true },
      { id: "ch-sch-fr", n: "Chicken Schezwan Fried Rice", p: 160, veg: false, c: true },
      { id: "prawn-fr", n: "Prawn Fried Rice", p: 190, veg: false, c: true },
      { id: "fish-fr", n: "Fish Fried Rice", p: 190, veg: false, c: true },
      { id: "mixed-fr", n: "Mixed Fried Rice", p: 260, veg: false, c: true },
    ],
  },
  {
    id: "nv-starters", name: "Non-Veg Starters", img: "starters", blurb: "Crispy, fiery, made to share.",
    items: [
      { id: "ch65", n: "Chicken 65", p: 200, veg: false, tag: "Bestseller" },
      { id: "chilli-ch", n: "Chilli Chicken", p: 200, veg: false },
      { id: "ch-manch", n: "Chicken Manchuria", p: 200, veg: false },
      { id: "ch555", n: "Chicken 555", p: 225, veg: false },
      { id: "ch-majestic", n: "Chicken Majestic", p: 230, veg: false },
      { id: "pepper-ch", n: "Pepper Chicken", p: 230, veg: false },
      { id: "rr-ch", n: "RR Chicken", p: 250, veg: false },
      { id: "dragon-ch", n: "Dragon Chicken", p: 250, veg: false },
      { id: "ch-drum", n: "Chicken Drumstick", p: 210, veg: false },
      { id: "ch-lolli", n: "Chicken Lollipop", p: 210, veg: false },
      { id: "ch-wings", n: "Chicken Wings", p: 210, veg: false },
      { id: "lemon-ch", n: "Lemon Chicken", p: 250, veg: false },
      { id: "ch-joints", n: "Chicken Joints", v: [{ l: "Half · 2pc", p: 180 }, { l: "Full · 4pc", p: 320 }], veg: false },
      { id: "fish65", n: "Fish 65", p: 250, veg: false },
      { id: "chilli-fish", n: "Chilli Fish", p: 250, veg: false },
      { id: "fish-manch", n: "Fish Manchuria", p: 250, veg: false },
      { id: "pepper-fish", n: "Pepper Fish", p: 260, veg: false },
      { id: "apollo-fish", n: "Apollo Fish", p: 260, veg: false },
      { id: "prawn65", n: "Prawn 65", p: 260, veg: false },
      { id: "chilli-prawns", n: "Chilli Prawns", p: 260, veg: false },
      { id: "prawns-manch", n: "Prawns Manchuria", p: 260, veg: false },
      { id: "pepper-prawns", n: "Pepper Prawns", p: 260, veg: false },
    ],
  },
  {
    id: "veg-starters", name: "Veg Starters", img: "paneer", blurb: "Paneer, mushroom & kaju — the good stuff.",
    items: [
      { id: "veg-manch", n: "Veg Manchuria", p: 130, veg: true },
      { id: "mush65", n: "Mushroom 65", p: 190, veg: true },
      { id: "chilli-mush", n: "Chilli Mushroom", p: 190, veg: true },
      { id: "mush-manch", n: "Mushroom Manchuria", p: 190, veg: true },
      { id: "sp-mush", n: "Salt & Pepper Mushroom", p: 200, veg: true },
      { id: "paneer65", n: "Paneer 65", p: 190, veg: true },
      { id: "chilli-paneer", n: "Chilli Paneer", p: 190, veg: true },
      { id: "paneer-manch", n: "Paneer Manchuria", p: 190, veg: true },
      { id: "paneer-majestic", n: "Paneer Majestic", p: 210, veg: true },
      { id: "kaju-fry", n: "Kaju Fry", p: 260, veg: true },
    ],
  },
  {
    id: "tandoori", name: "Tandoori", img: "tandoori", blurb: "Straight from the clay oven.",
    items: [
      { id: "tandoori-ch", n: "Tandoori Chicken", v: [{ l: "Half", p: 240 }, { l: "Full", p: 390 }], veg: false, tag: "Chef's pick" },
      { id: "ch-tikka", n: "Chicken Tikka (8 pcs)", p: 250, veg: false },
      { id: "tangdi", n: "Tangdi Kabab", v: [{ l: "Half", p: 160 }, { l: "Full", p: 275 }], veg: false },
      { id: "paneer-tikka", n: "Paneer Tikka", p: 240, veg: true },
    ],
  },
  {
    id: "nv-curries", name: "Non-Veg Curries", img: "curry", blurb: "Andhra heat to Punjabi butter — pick your mood.",
    items: [
      // Top 4 prices photo lo cheyyi adda undi — confirm cheyali
      { id: "egg-fry", n: "Egg Fry", p: 130, veg: false, c: true },
      { id: "egg-bhurji", n: "Egg Bhurji", p: 120, veg: false, c: true },
      { id: "egg-curry", n: "Egg Curry", p: 150, veg: false, c: true },
      { id: "egg-masala", n: "Egg Masala", p: 160, veg: false, c: true },
      { id: "ch-curry-bone", n: "Chicken Curry (Bone)", p: 200, veg: false },
      { id: "ch-curry-bl", n: "Chicken Curry (Boneless)", p: 220, veg: false },
      { id: "andhra-ch", n: "Andhra Chicken Curry", p: 220, veg: false, tag: "Spicy" },
      { id: "punjabi-ch", n: "Punjabi Chicken", p: 240, veg: false },
      { id: "kadai-ch", n: "Kadai Chicken", p: 240, veg: false },
      { id: "butter-ch", n: "Butter Chicken", p: 250, veg: false },
      { id: "methi-ch", n: "Methi Chicken", p: 250, veg: false },
      { id: "afghani-ch", n: "Chicken Afghani", p: 260, veg: false },
      { id: "kaju-ch", n: "Kaju Chicken", p: 260, veg: false },
      { id: "moghalai-ch", n: "Moghalai Chicken", p: 260, veg: false },
      { id: "tikka-masala", n: "Chicken Tikka Masala", p: 260, veg: false },
      { id: "mutton-curry", n: "Mutton Curry", p: 280, veg: false },
      { id: "mutton-masala", n: "Mutton Masala", p: 280, veg: false },
      { id: "kadai-mutton", n: "Kadai Mutton", p: 280, veg: false },
      { id: "prawns-masala", n: "Prawns Masala", p: 280, veg: false },
      { id: "kadai-prawns", n: "Kadai Prawns", p: 280, veg: false },
      { id: "fish-curry", n: "Fish Curry", p: 250, veg: false },
      { id: "fish-masala", n: "Fish Masala", p: 250, veg: false },
    ],
  },
  {
    id: "veg-curries", name: "Veg Curries", img: "vegcurry", blurb: "Rich gravies that love a butter naan.",
    items: [
      { id: "dal-fry", n: "Dal Fry", p: 130, veg: true },
      { id: "dal-tadka", n: "Dal Tadka", p: 130, veg: true },
      { id: "mix-veg", n: "Mix Veg", p: 170, veg: true },
      { id: "kadai-veg", n: "Kadai Veg", p: 160, veg: true },
      { id: "plain-palak", n: "Plain Palak", p: 140, veg: true },
      { id: "palak-paneer", n: "Palak Paneer", p: 210, veg: true },
      { id: "methi-chaman", n: "Methi Chaman", p: 240, veg: true },
      { id: "mush-masala", n: "Mushroom Masala", p: 190, veg: true },
      { id: "kadai-mush", n: "Kadai Mushroom", p: 190, veg: true },
      { id: "kaju-mush", n: "Kaju Mushroom", p: 240, veg: true },
      { id: "kaju-masala", n: "Kaju Masala", p: 240, veg: true },
      { id: "kaju-tomato", n: "Kaju Tomato", p: 225, veg: true },
      { id: "kadai-paneer", n: "Kadai Paneer", p: 220, veg: true },
      { id: "kaju-paneer", n: "Kaju Paneer", p: 240, veg: true },
      { id: "pbm", n: "Paneer Butter Masala", p: 220, veg: true, tag: "Bestseller" },
      { id: "paneer-mirchi", n: "Paneer Mirchi Masala", p: 220, veg: true },
    ],
  },
  {
    id: "breads", name: "Indian Breads", img: "curry", blurb: "Hot off the tandoor.",
    items: [
      { id: "phulka", n: "Phulka", p: 10, veg: true },
      { id: "roti", n: "Roti", p: 30, veg: true },
      { id: "butter-roti", n: "Butter Roti", p: 35, veg: true },
      { id: "plain-naan", n: "Plain Naan", p: 45, veg: true },
      { id: "butter-naan", n: "Butter Naan", p: 50, veg: true },
      { id: "garlic-naan", n: "Garlic Naan", p: 65, veg: true },
      { id: "aloo-paratha", n: "Aloo Paratha", p: 65, veg: true },
    ],
  },
  {
    id: "noodles", name: "Noodles", img: "noodles", blurb: "Indo-Chinese, the way campus likes it.",
    items: [
      { id: "veg-noodles", n: "Veg Noodles", p: 100, veg: true },
      { id: "egg-noodles", n: "Egg Noodles", p: 120, veg: false },
      { id: "ch-noodles", n: "Chicken Noodles", p: 145, veg: false },
      { id: "ch-sch-noodles", n: "Chicken Schezwan Noodles", p: 175, veg: false },
    ],
  },
  {
    id: "soups", name: "Soups", img: "mutton", blurb: "Warm bowls for cold evenings.",
    items: [
      // Menu lo (1/2) price Full kanna ekkuva undi — swap ayyindemo, confirm cheyali
      { id: "veg-hns", n: "Veg Hot & Sour Soup", v: [{ l: "Half", p: 100 }, { l: "Full", p: 120 }], veg: true, c: true },
      { id: "veg-manchow", n: "Veg Manchow Soup", v: [{ l: "Half", p: 100 }, { l: "Full", p: 120 }], veg: true, c: true },
      { id: "ch-hns", n: "Chicken Hot & Sour Soup", v: [{ l: "Half", p: 120 }, { l: "Full", p: 130 }], veg: false, c: true },
      { id: "ch-manchow", n: "Chicken Manchow Soup", v: [{ l: "Half", p: 120 }, { l: "Full", p: 130 }], veg: false, c: true },
    ],
  },
  {
    id: "sides", name: "Salads & Papads", img: "salad", blurb: "The little extras.",
    items: [
      { id: "onion-salad", n: "Onion Salad", p: 30, veg: true },
      { id: "green-salad", n: "Green Salad", p: 50, veg: true },
      { id: "fry-papad", n: "Fry Papad", p: 35, veg: true },
      { id: "roasted-papad", n: "Roasted Papad", p: 35, veg: true },
      { id: "masala-papad", n: "Masala Papad", p: 50, veg: true },
    ],
  },
];

// Helpers -----------------------------------------------------
export const ITEM_INDEX = new Map();
for (const cat of MENU) for (const it of cat.items) ITEM_INDEX.set(it.id, { ...it, cat: cat.id });

export function priceOf(itemId, variant) {
  const it = ITEM_INDEX.get(itemId);
  if (!it) return null;
  if (it.v) { const v = it.v.find((x) => x.l === variant); return v ? v.p : null; }
  return it.p;
}
export const minPrice = (it) => (it.v ? Math.min(...it.v.map((x) => x.p)) : it.p);
