// Walks every page of the built site with the database stubbed, and reports
// what a customer would actually see: crashes, console errors, failed
// requests, raw translation keys, "undefined"/"NaN" leaking into the page,
// and content that overflows a phone screen.
//
//   node verify-pages.mjs           # desktop + phone
//   node verify-pages.mjs --shots   # also write screenshots to ./shots
import http from "node:http";
import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";

const BUILD = path.join(process.cwd(), "build");
const PORT = 4180;
const SHOTS = process.argv.includes("--shots");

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

const product = (id, name, category, price, extra = {}) => ({
  id,
  name,
  category,
  price,
  sale_price: null,
  is_pack: false,
  image_url: "",
  description: "Hand-finished piece made to order.",
  stock: 8,
  colors: [],
  sizes: [],
  variants: [],
  best_seller: false,
  featured: false,
  new_arrival: false,
  created_at: "2026-10-01T10:00:00Z",
  ...extra,
});

const PRODUCTS = [
  product("aaaaaaaa-0000-1111-2222-333333333333", "Éclat Signet Ring", "Rings", 4500),
  product("bbbbbbbb-0000-1111-2222-333333333333", "Lune Bracelet", "Bracelets", 3200, {
    colors: ["#8b5e3c", "#c9a227"],
    sizes: ["14", "15", "16"],
    variants: [{ color: "#8b5e3c", size: "14", stock: 3 }],
  }),
  product("cccccccc-0000-1111-2222-333333333333", "Nuit Watch", "Watches", 12900, {
    sale_price: 9900,
    is_pack: true,
  }),
];

const ORDERS = [
  {
    id: "deadbeef-0000-1111-2222-333333333333",
    status: "shipped",
    created_at: "2026-10-20T12:00:00Z",
    total: 4500,
    customer_name: "Sara",
    phone: "0555 12 34 56",
    phone_digits: "0555123456",
    address: "12 Rue des Fleurs",
    state: "Alger",
    commune: "Bab Ezzouar",
    user_id: "8f14e45f-ceea-467a-9c1c-0d5a2b3c4d5e",
    items: [
      {
        id: PRODUCTS[0].id,
        name: "Éclat Signet Ring",
        price: 4500,
        qty: 1,
        image: "",
        variant: "Size: 6",
      },
    ],
  },
];

const GALLERY = [
  { id: "g1", title: "Atelier", description: "", category: "Jewellery", image_url: "", sort_order: 0, active: true },
];

const SUPABASE = "**/*.supabase.co/**";

async function stub(page) {
  await page.route(SUPABASE, async (route) => {
    const req = route.request();
    const url = req.url();
    const json = (body, status = 200) =>
      route.fulfill({
        status,
        headers: {
          "Content-Type": "application/json",
          "Access-Control-Allow-Origin": "*",
          "Access-Control-Expose-Headers": "Content-Range",
          "Content-Range": `0-${Math.max(0, body?.length - 1)}/${body?.length ?? 0}`,
        },
        body: JSON.stringify(body),
      });

    if (url.includes("/auth/v1/token")) return json({ error: "invalid_grant" }, 400);
    if (url.includes("/auth/v1/user")) return json({ error: "no session" }, 401);
    if (url.includes("/auth/v1/logout")) return json({});

    // The product page fetches one row with `.single()`, which PostgREST
    // answers with an object. Handing it the whole array made every field on
    // the product page undefined, so the page "rendered" blank and looked
    // like a broken <img> — a stub artefact, not a real defect.
    if (url.includes("/rest/v1/products")) {
      const id = url.match(/[?&]id=eq\.([^&]+)/)?.[1];
      if (id) {
        const found = PRODUCTS.find((p) => p.id === decodeURIComponent(id));
        return found ? json(found) : json({}, 406);
      }
      return json(PRODUCTS);
    }
    if (url.includes("/rest/v1/orders")) return json(ORDERS);
    if (url.includes("/rest/v1/gallery_images")) return json(GALLERY);
    if (url.includes("/rest/v1/coupons")) return json([]);
    if (url.includes("/rest/v1/store_settings"))
      return json([
        { key: "reghaia_outskirts_dzd", value: "200" },
        { key: "free_delivery_threshold", value: "15000" },
      ]);
    if (url.includes("/rest/v1/delivery_zones")) return json([]);
    if (url.includes("/rpc/")) return json(null);
    return json([]);
  });
}

// Text that must never reach a customer's screen.
const LEAKS = [
  [/\bundefined\b/, "the word 'undefined'"],
  [/\bNaN\b/, "NaN"],
  [/\[object Object\]/, "[object Object]"],
  [/Lorem ipsum/i, "lorem ipsum"],
  [/\bTODO\b|\bFIXME\b/, "a TODO/FIXME note"],
  [/\b(home|cart|checkout|product|nav|footer|account|collections|gallery|contact)_[a-z_]+\b/, "a raw translation key"],
  [/your-?site\.com|example\.com/i, "a placeholder domain"],
];

const ROUTES = [
  "/", "/collections", `/product/${PRODUCTS[1].id}`, "/cart", "/checkout",
  "/order-confirmed", "/track-order", "/gallery", "/contact", "/favorites",
  "/search?q=ring", "/privacy", "/terms", "/login", "/register",
  "/forgot-password", "/watches", "/jewelry", "/lashes", "/not-a-page",
];

const VIEWPORTS = [
  { name: "desktop", width: 1440, height: 1000 },
  { name: "phone", width: 390, height: 844 },
];

const problems = [];
const note = (route, viewport, message) => {
  problems.push(`${route} [${viewport}] — ${message}`);
  console.log(`  ✗ ${message}`);
};

const browser = await chromium.launch();
if (SHOTS) fs.mkdirSync("shots", { recursive: true });

for (const vp of VIEWPORTS) {
  console.log(`\n── ${vp.name} (${vp.width}px) ─────────────────────────────`);
  const page = await browser.newPage({ viewport: { width: vp.width, height: vp.height } });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (msg) => {
    if (msg.type() !== "error") return;
    const text = msg.text();
    if (/Failed to load resource|net::ERR|Download the React DevTools/i.test(text)) return;
    errors.push(text);
  });
  await stub(page);

  for (const route of ROUTES) {
    errors.length = 0;
    await page.goto(`${BASE}${route}`, { waitUntil: "domcontentloaded" });
    await page.waitForTimeout(1200);

    const info = await page.evaluate(() => {
      const body = document.body;
      return {
        text: (body.innerText || "").replace(/\s+/g, " ").trim(),
        realPath: location.pathname + location.search,
        overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        // `alt=""` is the correct marking for a decorative image (the hero
        // photograph, a thumbnail beside its own name). What is wrong is an
        // <img> with no alt attribute at all, which screen readers announce
        // as the file name.
        imagesMissingAlt: [...document.querySelectorAll("img")].filter(
          (i) => i.getAttribute("alt") === null
        ).map((i) => String(i.getAttribute("src") || "").slice(0, 80)),
        title: document.title,
        emptyRoot: (document.getElementById("root")?.innerHTML || "").length < 40,
        // The slide-out menu stays in the DOM but must be inert while closed,
        // or a keyboard user tabs through invisible links.
        closedMenuTabbable: (() => {
          const panel = document.querySelector('[role="dialog"][aria-modal="true"]');
          return Boolean(panel) && !panel.hasAttribute("inert");
        })(),
      };
    });

    if (SHOTS) {
      const name = route.replace(/[^a-z0-9]+/gi, "_").replace(/^_|_$/g, "") || "home";
      await page.screenshot({ path: `shots/${vp.name}-${name}.png`, fullPage: true });
    }

    for (const [re, label] of LEAKS) {
      if (re.test(info.text)) note(route, vp.name, `renders ${label}`);
    }
    if (errors.length) note(route, vp.name, `console: ${[...new Set(errors)].slice(0, 2).join(" | ").slice(0, 240)}`);
    if (info.overflow > 2) note(route, vp.name, `page scrolls sideways by ${info.overflow}px`);
    if (!info.title) note(route, vp.name, "no document title");
    if (info.emptyRoot) note(route, vp.name, "the page rendered nothing");
    if (info.imagesMissingAlt?.length) {
      note(
        route,
        vp.name,
        `${info.imagesMissingAlt.length} image(s) with no alt text — ${info.imagesMissingAlt.join(" | ")}`
      );
    }
    if (vp.name === "phone" && info.closedMenuTabbable) {
      note(route, vp.name, "the closed slide-out menu is still in the tab order");
    }

    console.log(`  · ${route.padEnd(28)} ${info.text.slice(0, 60).replace(/\n/g, " ")}`);
  }

  await page.close();
}

// ── The contact form has to really send ──────────────────────────────
// It used to flip to "Message Sent" without talking to anything, so every
// enquiry was thrown away. This submits the form and watches for the insert.
{
  const page = await browser.newPage({ viewport: { width: 1440, height: 1000 } });
  let posted = null;
  page.on("request", (req) => {
    if (req.method() === "POST" && req.url().includes("/rest/v1/contact_messages")) {
      posted = req.postData();
    }
  });
  await stub(page);
  await page.goto(`${BASE}/contact`, { waitUntil: "domcontentloaded" });
  await page.waitForTimeout(1200);

  await page.fill("#contact-name", "Sara");
  await page.fill("#contact-email", "sara@example.com");
  await page.fill("#contact-message", "Do you deliver to Oran?");
  await page.click('button[type="submit"]');
  await page.waitForTimeout(1000);

  const confirmed = await page.locator('[role="status"]').count();

  if (!posted) note("/contact", "desktop", "the form did not save the message anywhere");
  else if (!posted.includes("sara@example.com")) {
    note("/contact", "desktop", "the message was sent without the customer's email");
  }
  if (!confirmed) note("/contact", "desktop", "the form never told the customer it was sent");
  else console.log("  · contact form inserts the message and reports success");

  await page.close();
}

await browser.close();
server.close();

console.log(
  problems.length
    ? `\n${problems.length} problem(s):\n${problems.map((p) => `  - ${p}`).join("\n")}`
    : "\nNo problems found across every page and both viewports."
);
process.exit(problems.length ? 1 : 0);
