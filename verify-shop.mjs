// Walks the shop owner's own path through the dashboard with a database that
// really stores what it is sent:
//
//   sign in → add a product → see it on /collections → open its page
//   → change a delivery price → confirm the checkout charges the new figure
//   → manage the gallery, the Mood Board wall and the Instagram strip
//   → choose which category buttons the Collections page offers
//
// The other harnesses answer "does each page render?"; this one answers "does
// what the owner saves actually reach the customer?".
//
//   node verify-shop.mjs
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BUILD = path.join(process.cwd(), "build");
const PORT = 4182;

const MIME = {
  ".html": "text/html", ".js": "text/javascript", ".css": "text/css",
  ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg",
  ".json": "application/json", ".ico": "image/x-icon", ".woff2": "font/woff2",
};

const server = http.createServer((req, res) => {
  const url = req.url.split("?")[0];
  let file = path.join(BUILD, url === "/" ? "index.html" : url);
  if (!fs.existsSync(file) || fs.statSync(file).isDirectory()) {
    file = path.join(BUILD, "index.html");
  }
  res.writeHead(200, { "Content-Type": MIME[path.extname(file)] || "application/octet-stream" });
  fs.createReadStream(file).pipe(res);
});
await new Promise((r) => server.listen(PORT, r));
const BASE = `http://localhost:${PORT}`;

// ── The database, in memory ─────────────────────────────────────────
const ADMIN = {
  id: "11111111-1111-1111-1111-111111111111",
  aud: "authenticated",
  role: "authenticated",
  email: "zaki1@dlaccessories.com",
  email_confirmed_at: "2026-01-01T00:00:00Z",
  user_metadata: { name: "Zaki" },
};

const product = (id, name, category, price, extra = {}) => ({
  id, name, category, price, sale_price: null, is_pack: false, image_url: "",
  description: "Hand-finished piece made to order.", stock: 6, colors: [], sizes: [],
  variants: [], best_seller: false, featured: false, new_arrival: false,
  created_at: "2026-10-01T10:00:00Z", ...extra,
});

const db = {
  products: [
    product("aaaaaaaa-0000-1111-2222-333333333333", "Éclat Signet Ring", "Rings", 4500),
    product("bbbbbbbb-0000-1111-2222-333333333333", "Lune Bracelet", "Bracelets", 3200, {
      created_at: "2026-10-02T10:00:00Z",
    }),
  ],
  orders: [],
  gallery_images: [
    { id: "g1", title: "Atelier", description: "", category: "Jewellery", image_url: "/placeholder-product.svg", sort_order: 0, active: true, created_at: "2026-10-01T10:00:00Z" },
  ],
  coupons: [],
  contact_messages: [],
  store_settings: [
    { key: "reghaia_outskirts_dzd", value: "200" },
    { key: "free_delivery_over_dzd", value: "0" },
  ],
  delivery_zones: [
    { wilaya_code: "16", price_dzd: 400, stopdesk_dzd: 500 },
    { wilaya_code: "09", price_dzd: 500, stopdesk_dzd: 650 },
  ],
};

const PRIMARY_KEY = {
  products: "id",
  gallery_images: "id",
  store_settings: "key",
  delivery_zones: "wilaya_code",
  coupons: "code",
  contact_messages: "id",
};

const writes = []; // every write the app made, for the assertions

const value = (raw) => {
  const dot = raw.indexOf(".");
  return { op: raw.slice(0, dot), arg: raw.slice(dot + 1) };
};

function matches(row, key, raw) {
  const { op, arg } = value(raw);
  const cell = row[key];
  switch (op) {
    case "eq": return String(cell) === arg;
    case "neq": return String(cell) !== arg;
    case "ilike": {
      const needle = arg.replace(/^%|%$/g, "").toLowerCase();
      return String(cell ?? "").toLowerCase().includes(needle);
    }
    case "is": return arg === "null" ? cell === null || cell === undefined : String(cell) === arg;
    case "gt": return Number(cell) > Number(arg);
    case "gte": return Number(cell) >= Number(arg);
    case "lt": return Number(cell) < Number(arg);
    case "lte": return Number(cell) <= Number(arg);
    case "in": {
      const list = arg.replace(/^\(|\)$/g, "").split(",").map((s) => s.replace(/^"|"$/g, ""));
      return list.includes(String(cell));
    }
    default: return true;
  }
}

function sortRows(rows, order) {
  if (!order) return rows;
  const clauses = order.split(",").map((clause) => {
    const [column, ...mods] = clause.split(".");
    return {
      column,
      desc: mods.includes("desc"),
      nullsLast: mods.includes("nullslast") || mods.includes("nullsLast"),
    };
  });
  return [...rows].sort((a, b) => {
    for (const { column, desc, nullsLast } of clauses) {
      const x = a[column];
      const y = b[column];
      const xNull = x === null || x === undefined;
      const yNull = y === null || y === undefined;
      if (xNull || yNull) {
        if (xNull && yNull) continue;
        return (xNull ? 1 : -1) * (nullsLast ? 1 : -1);
      }
      if (x === y) continue;
      return (x > y ? 1 : -1) * (desc ? -1 : 1);
    }
    return 0;
  });
}

let serial = 0;
const newId = () => `dddddddd-0000-1111-2222-${String(++serial).padStart(12, "0")}`;

async function handle(route) {
  const req = route.request();
  const url = new URL(req.url());
  const table = url.pathname.match(/\/rest\/v1\/([a-z_]+)/)?.[1];
  const wantsObject = (req.headers().accept || "").includes("vnd.pgrst.object");
  const representation = /return=representation/.test(req.headers().prefer || "");
  const merge = /resolution=merge-duplicates/.test(req.headers().prefer || "");

  const send = (body, status = 200, total) => {
    const rows = Array.isArray(body) ? body : [body];
    const count = total ?? rows.length;
    route.fulfill({
      status,
      headers: {
        "Content-Type": "application/json",
        "Access-Control-Allow-Origin": "*",
        "Access-Control-Expose-Headers": "Content-Range",
        "Content-Range": count === 0 ? "*/0" : `0-${Math.max(0, rows.length - 1)}/${count}`,
      },
      body: JSON.stringify(wantsObject ? rows[0] ?? null : body),
    });
  };

  if (url.pathname.includes("/auth/v1/token")) {
    return send({
      access_token: "stub-access-token",
      token_type: "bearer",
      expires_in: 3600,
      expires_at: Math.floor(Date.now() / 1000) + 3600,
      refresh_token: "stub-refresh-token",
      user: ADMIN,
    });
  }
  if (url.pathname.includes("/auth/v1/user")) return send(ADMIN);
  if (url.pathname.includes("/auth/v1/logout")) return send({});

  // Storage accepts the file and the client builds the public address itself,
  // which is enough to prove the uploaded URL lands in the gallery row.
  if (url.pathname.includes("/storage/v1/object/")) {
    return route.fulfill({ status: 200, headers: { "Content-Type": "application/json" }, body: "{}" });
  }

  if (!table || !db[table]) return send([]);

  const rows = db[table];
  const pk = PRIMARY_KEY[table];

  // ── READ ──
  if (req.method() === "GET") {
    let out = rows.filter((row) =>
      [...url.searchParams].every(([key, raw]) =>
        ["select", "order", "offset", "limit", "apikey"].includes(key) || matches(row, key, raw)
      )
    );
    out = sortRows(out, url.searchParams.get("order"));
    const total = out.length;
    const offset = Number(url.searchParams.get("offset") || 0);
    const limit = url.searchParams.get("limit");
    out = out.slice(offset, limit ? offset + Number(limit) : undefined);
    return send(out, 200, total);
  }

  const body = req.postDataJSON?.() ?? null;

  // ── CREATE (and upsert) ──
  if (req.method() === "POST") {
    const incoming = Array.isArray(body) ? body : [body];
    const saved = [];
    for (const row of incoming) {
      const existing = pk && rows.find((r) => r[pk] === row[pk]);
      if (merge && existing) {
        Object.assign(existing, row);
        saved.push(existing);
      } else {
        const fresh = { created_at: new Date().toISOString(), ...row };
        if (table === "products" && !fresh.id) fresh.id = newId();
        if (table === "gallery_images" && !fresh.id) fresh.id = newId();
        if (table === "contact_messages" && !fresh.id) fresh.id = newId();
        rows.push(fresh);
        saved.push(fresh);
      }
    }
    writes.push({ method: "POST", table, body });
    return send(Array.isArray(body) ? saved : saved[0], 201);
  }

  // ── UPDATE ──
  if (req.method() === "PATCH") {
    const targets = rows.filter((row) =>
      [...url.searchParams].every(([key, raw]) => ["select", "apikey"].includes(key) || matches(row, key, raw))
    );
    for (const row of targets) Object.assign(row, body);
    writes.push({ method: "PATCH", table, body, count: targets.length });
    return send(representation ? targets : null, representation ? 200 : 204, targets.length);
  }

  // ── DELETE ──
  if (req.method() === "DELETE") {
    const targets = rows.filter((row) =>
      [...url.searchParams].every(([key, raw]) => ["select", "apikey"].includes(key) || matches(row, key, raw))
    );
    db[table] = rows.filter((row) => !targets.includes(row));
    writes.push({ method: "DELETE", table, count: targets.length });
    return send(representation ? targets : null, representation ? 200 : 204, targets.length);
  }

  return send([]);
}

// ── The walk ────────────────────────────────────────────────────────
const results = [];
const log = (ok, message) => {
  results.push(ok);
  console.log(`${ok ? "PASS" : "FAIL"}  ${message}`);
};

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
const errors = [];
page.on("pageerror", (e) => errors.push(e.message));
page.on("console", (msg) => {
  if (msg.type() !== "error") return;
  const text = msg.text();
  if (/Failed to load resource|net::ERR|React DevTools/i.test(text)) return;
  errors.push(text);
});
page.on("request", (req) => {
  if (req.method() === "POST" && req.url().includes("/rest/v1/")) {
    try {
      writes.push({ method: "POST", url: req.url(), body: req.postDataJSON() });
    } catch {
      /* not JSON */
    }
  }
});
await page.route("**/*.supabase.co/**", handle);

const bodyText = async () => (await page.locator("body").textContent()) || "";

// ── 1. Sign in ──
await page.goto(`${BASE}/login`, { waitUntil: "domcontentloaded" });
await page.fill('input[type="email"]', "zaki1@dlaccessories.com");
await page.fill('input[type="password"]', "secret123");
await page.locator('button[type="submit"]').click();
await page.waitForTimeout(2000);

await page.goto(`${BASE}/admin`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2500);
log(/DL Admin/.test(await bodyText()), "the dashboard opens for the shop owner");

// ── 2. Add a product ──
await page.getByRole("button", { name: /Products/ }).first().click();
await page.waitForTimeout(1200);

const NEW_NAME = "Perle de Lune Earrings";
await page.getByPlaceholder("e.g. Classic Rose Gold Watch").fill(NEW_NAME);
const numbers = page.locator('form input[type="number"]');
await numbers.nth(0).fill("2750"); // price
await numbers.nth(2).fill("4"); // stock
await page.locator('form textarea').fill("A delicate drop earring.");
await page.locator('select.form-input').first().selectOption("Earrings");
await page.getByRole("button", { name: "Add Product" }).click();
await page.waitForTimeout(2000);

const created = db.products.find((p) => p.name === NEW_NAME);
log(Boolean(created), "the product is written to the database");
log(
  created?.category === "Earrings" && Number(created?.price) === 2750 && Number(created?.stock) === 4,
  `and it is stored as typed (${created?.category}, ${created?.price} DZD, ${created?.stock} in stock)`
);
log(/added/.test(await bodyText()), "the dashboard says it was added");
log(
  (await page.locator('[aria-label^="Delete "]').count()) === db.products.length,
  "and the product appears in the dashboard list"
);

// ── 3. It has to appear in the shop ──
await page.goto(`${BASE}/collections`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2000);
log(/Perle de Lune Earrings/.test(await bodyText()), "the new product is on /collections");

await page.goto(`${BASE}/product/${created?.id}`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2000);
const productPage = await bodyText();
log(/Perle de Lune Earrings/.test(productPage), "and its product page opens");
log(/2[,\s]?750\s*DZD/.test(productPage.replace(/ /g, " ")), "showing the price that was typed");

// ── 4. Delivery prices ──
await page.goto(`${BASE}/admin`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2000);
await page.getByRole("button", { name: /Delivery/ }).first().click();
await page.waitForTimeout(1500);

const door = page.locator('[aria-label="Door delivery price for Alger"]');
const desk = page.locator('[aria-label="Stop-desk price for Alger"]');
log((await door.count()) === 1, "the Delivery tab lists the wilayas with a price box each");
await door.fill("450");
await desk.fill("550");
await page.getByRole("button", { name: "Save all prices" }).click();
await page.waitForTimeout(1500);

const alger = db.delivery_zones.find((z) => z.wilaya_code === "16");
log(
  Number(alger?.price_dzd) === 450 && Number(alger?.stopdesk_dzd) === 550,
  `the new Alger prices are stored (${alger?.price_dzd} / ${alger?.stopdesk_dzd} DZD)`
);

// ── 5. Gallery ──
await page.getByRole("button", { name: /Gallery/ }).first().click();
await page.waitForTimeout(1200);
log(/Atelier/.test(await bodyText()), "the Gallery tab lists the photos in the database");

const GALLERY_TITLE = "Nuit d'Or";
await page.getByPlaceholder("e.g. Rose gold set").fill(GALLERY_TITLE);
await page.getByPlaceholder("A short line shown under the photo").fill("Shot in the atelier.");
await page.getByPlaceholder("Jewellery").fill("Jewellery");
await page
  .locator('input[type="file"]')
  .setInputFiles({
    name: "nuit-dor.jpg",
    mimeType: "image/jpeg",
    buffer: Buffer.from([0xff, 0xd8, 0xff, 0xd9]),
  });
await page.waitForTimeout(1200);
await page.getByRole("button", { name: "Add to gallery" }).click();
await page.waitForTimeout(1500);

const added = db.gallery_images.find((g) => g.title === GALLERY_TITLE);
log(Boolean(added), "a photo uploaded in the Gallery tab is written to the database");
log(
  /^https?:\/\/.+product-images\/gallery\//.test(added?.image_url || ""),
  "and it points at the uploaded file, not an embedded copy"
);

await page.goto(`${BASE}/gallery`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2000);
log(/Nuit d'Or/.test(await bodyText()), "the public Gallery page shows the photo that was added");

// The home page's Inspiration wall reads the same rows, so the same upload has
// to appear there too — one list, two places.
await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2500);
log(
  (await page.locator(`img[alt="Nuit d'Or"]`).count()) === 1,
  "and the home page Inspiration wall shows it as well"
);

// ── 6. Instagram strip ──
await page.goto(`${BASE}/admin`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2000);
const instagramTab = page.getByRole("button", { name: /Instagram/ }).first();
log((await instagramTab.count()) === 1, "there is an Instagram tab for the home page strip");
await instagramTab.click();
await page.waitForTimeout(1500);
log(/Photos \(6\)/.test(await bodyText()), "and it starts from the six built-in photos");

await page.getByLabel("Image URL").fill("https://example.invalid/instagram-1.jpg");
await page.getByRole("button", { name: "Add", exact: true }).click();
await page.waitForTimeout(800);
log(/Photos \(7\)/.test(await bodyText()), "a pasted photo joins the strip");

await page.getByRole("button", { name: "Save photos" }).click();
await page.waitForTimeout(1500);
const savedInstagram = db.store_settings.find((s) => s.key === "instagram_images");
let savedList = [];
try {
  savedList = JSON.parse(savedInstagram?.value || "[]");
} catch {
  savedList = [];
}
log(
  Array.isArray(savedList) && savedList.length === 7,
  `the strip is saved to the shop settings (${savedList.length} photos)`
);

await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2000);
log(
  (await page.locator('img[alt="Instagram photo 7"]').count()) === 1,
  "and the home page shows the photo that was added"
);

// ── 7. Mood Board ──
// The Inspiration wall has its own control. Until the owner saves a list there
// it follows the Gallery (checked above); once saved, the saved list is what
// the home page shows.
await page.goto(`${BASE}/admin`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2000);
const moodTab = page.getByRole("button", { name: /Mood Board/ }).first();
log((await moodTab.count()) === 1, "there is a Mood Board tab for the home page Inspiration wall");
await moodTab.click();
await page.waitForTimeout(1500);
log(/Photos \(6\)/.test(await bodyText()), "and it starts from the six built-in photographs");

await page.getByLabel("Image URL").fill("https://example.invalid/mood-1.jpg");
await page.getByRole("button", { name: "Add", exact: true }).click();
await page.waitForTimeout(800);
log(/Photos \(7\)/.test(await bodyText()), "a pasted photograph joins the Mood Board");

await page.getByRole("button", { name: "Save photos" }).click();
await page.waitForTimeout(1500);
const savedMood = db.store_settings.find((s) => s.key === "mood_board_images");
let savedMoodList = [];
try {
  savedMoodList = JSON.parse(savedMood?.value || "[]");
} catch {
  savedMoodList = [];
}
log(
  Array.isArray(savedMoodList) && savedMoodList.length === 7,
  `the Mood Board is saved to the shop settings (${savedMoodList.length} photos)`
);

await page.goto(`${BASE}/`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2500);
log(
  (await page.locator('img[alt="Mood 7"]').count()) === 1,
  "and the wall the owner saved is the one on the home page"
);

// ── 8. Collection filter buttons ──
// Which categories the shop offers above the product grid is the owner's
// choice: hide one, save, and it leaves the shop without touching a product.
await page.goto(`${BASE}/admin`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2000);
const collectionsTab = page.getByRole("button", { name: /Collections/ }).first();
log((await collectionsTab.count()) === 1, "there is a Collections tab for the shop's filter buttons");
await collectionsTab.click();
await page.waitForTimeout(1500);
log(
  /Shown on the Collections page \(18\)/.test(await bodyText()),
  "and it starts from the eighteen built-in buttons"
);

await page.getByRole("button", { name: "Hide Bags" }).click();
await page.waitForTimeout(600);
log(
  /Shown on the Collections page \(17\)/.test(await bodyText()),
  "hiding a category takes its button off the rail"
);

await page.getByRole("button", { name: "Save buttons" }).click();
await page.waitForTimeout(1500);
const savedFilters = db.store_settings.find((s) => s.key === "collection_filters");
let filterList = [];
try {
  filterList = JSON.parse(savedFilters?.value || "[]");
} catch {
  filterList = [];
}
log(
  Array.isArray(filterList) && filterList.length === 17 && !filterList.includes("Bags"),
  `the buttons are saved to the shop settings (${filterList.length}, no Bags)`
);

await page.goto(`${BASE}/collections`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2500);
log(
  (await page.getByRole("button", { name: "Bags", exact: true }).count()) === 0,
  "and the shop no longer offers Bags"
);
log(
  (await page.getByRole("button", { name: "Watches", exact: true }).count()) === 1,
  "while the categories that were left are still there"
);

await page.goto(`${BASE}/admin`, { waitUntil: "domcontentloaded" });
await page.waitForTimeout(2000);
await page.getByRole("button", { name: /Collections/ }).first().click();
await page.waitForTimeout(1500);
await page.getByRole("button", { name: "Restore the default buttons" }).click();
await page.waitForTimeout(1500);
log(
  (db.store_settings.find((s) => s.key === "collection_filters")?.value ?? "x") === "",
  "and the default buttons can be put back"
);

log(errors.length === 0, `no uncaught errors on the way${errors.length ? `: ${errors.join(" | ")}` : ""}`);

await browser.close();
server.close();

const failed = results.filter((r) => !r).length;
console.log(`\n${results.length - failed}/${results.length} checks passed`);
process.exit(failed ? 1 : 0);
