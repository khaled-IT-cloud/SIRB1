// سِرب · SIRB Digital — Agency + SIRB Stores + Admin Worker
const PW_HASH = "pbkdf2$100000$SkW0RcqZxgEBjZwSe+47TQ==$HkXj+rCke6/vXDbmCzhlDyKndmJnAaSzmUeok8A9oV0=";
const COOKIE = "sirb_adm";
const SESSION_DAYS = 14;
const SERVICES = ["web", "social", "content", "ads", "other"];
const BUDGETS = ["", "lt100", "100-300", "300-700", "gt700", "unsure"];
const TIMELINES = ["", "asap", "month", "months", "flex"];
const STORE_CATS = ["watches", "perfumes", "fashion", "electronics", "other"];
const DEFAULT_WA = "962789608250";
const DEFAULT_PROJECTS = [
  {
    id: "0000000000000001",
    title_ar: "Percent Perfume",
    title_en: "Percent Perfume",
    project_type_ar: "متجر إلكتروني · سوشال ميديا · إعلانات",
    project_type_en: "E-commerce · Social media · Ads",
    description_ar: "متجر عطور إلكتروني بالعربي والإنجليزي، مع إدارة حساب إنستغرام وصناعة ريلز وإعلانات ممولة.",
    description_en: "An Arabic-English perfume store with Instagram management, reels and paid campaigns.",
    project_url: "https://percent-perfume.com",
    instagram_url: "https://instagram.com/percent._.perfume",
    desktop_image: "../img/percent-d.webp",
    mobile_image: "../img/percent-m.webp",
    tags: ["متجر إلكتروني", "محتوى وريلز", "إعلانات"],
    sort_order: 1
  },
  {
    id: "0000000000000002",
    title_ar: "دفتر ديون بقالة قصي",
    title_en: "Qusai Grocery Debt Book",
    project_type_ar: "تطبيق ويب للمحلات",
    project_type_en: "Web app for shops",
    description_ar: "بدل الدفتر الورقي: صاحب البقالة بسجّل الديون والتسديدات من تلفونه، بذكّر الزبون على واتساب، وبشوف جرد اليوم.",
    description_en: "A mobile debt ledger for shops with WhatsApp reminders and daily summaries.",
    project_url: "",
    instagram_url: "",
    desktop_image: "",
    mobile_image: "../img/daftar-m-home.webp",
    tags: ["تطبيق ويب", "نظام محلات", "واتساب"],
    sort_order: 2
  },
  {
    id: "0000000000000003",
    title_ar: "موقع أحمد الحموي",
    title_en: "Ahmed Alhmwe Website",
    project_type_ar: "موقع شخصي لصانع محتوى",
    project_type_en: "Creator portfolio website",
    description_ar: "موقع فيه حركة بطابع سينمائي، معرض لريلز أحمد، قسم للمعلنين، ولوحة تحكم خاصة بيعدّل منها المحتوى بنفسه.",
    description_en: "A cinematic creator website with reels, advertiser information and a custom admin panel.",
    project_url: "",
    instagram_url: "",
    desktop_image: "../img/alhmwe-d.webp",
    mobile_image: "../img/alhmwe-m.webp",
    tags: ["موقع شخصي", "Motion", "لوحة تحكم"],
    sort_order: 3
  },
  {
    id: "0000000000000004",
    title_ar: "By AlZein",
    title_en: "By AlZein",
    project_type_ar: "متجر إكسسوارات وحقائب وأكواب",
    project_type_en: "Accessories, bags and cups store",
    description_ar: "موقع متجر بهوية أنيقة، أقسام واضحة للإكسسوارات والحقائب والأكواب، وطريقة تواصل سهلة للطلب.",
    description_en: "An elegant accessories store with clear categories and easy ordering.",
    project_url: "https://alzein0.netlify.app",
    instagram_url: "",
    desktop_image: "../img/alzein-d.webp",
    mobile_image: "../img/alzein-m.webp",
    tags: ["متجر إلكتروني", "هوية أنيقة", "موبايل"],
    sort_order: 4
  }
];


let ready = null;
async function init(env) {
  if (!ready) {
    const stmts = [
      // Existing tables (preserved intact)
      env.DB.prepare("CREATE TABLE IF NOT EXISTS requests (id TEXT PRIMARY KEY, type TEXT NOT NULL, created INTEGER NOT NULL, done INTEGER NOT NULL DEFAULT 0, lang TEXT, data TEXT NOT NULL)"),
      env.DB.prepare("CREATE INDEX IF NOT EXISTS requests_created ON requests (created)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS sessions (token TEXT PRIMARY KEY, expires INTEGER)"),
      env.DB.prepare("CREATE TABLE IF NOT EXISTS attempts (k TEXT NOT NULL, at INTEGER NOT NULL)"),

      // SIRB Stores tables
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS stores (
        id TEXT PRIMARY KEY,
        slug TEXT UNIQUE NOT NULL,
        name_ar TEXT NOT NULL,
        name_en TEXT NOT NULL DEFAULT '',
        category TEXT NOT NULL DEFAULT 'other',
        description_ar TEXT NOT NULL DEFAULT '',
        description_en TEXT NOT NULL DEFAULT '',
        store_type TEXT NOT NULL DEFAULT 'builtin',
        external_url TEXT NOT NULL DEFAULT '',
        logo_url TEXT NOT NULL DEFAULT '',
        cover_url TEXT NOT NULL DEFAULT '',
        whatsapp TEXT NOT NULL DEFAULT '',
        badge_ar TEXT NOT NULL DEFAULT '',
        active INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      )`),
      env.DB.prepare("CREATE INDEX IF NOT EXISTS stores_slug_idx ON stores (slug)"),
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS store_products (
        id TEXT PRIMARY KEY,
        store_id TEXT NOT NULL,
        name_ar TEXT NOT NULL,
        name_en TEXT NOT NULL DEFAULT '',
        description_ar TEXT NOT NULL DEFAULT '',
        price_jod REAL NOT NULL DEFAULT 0,
        image_url TEXT NOT NULL DEFAULT '',
        in_stock INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      )`),
      env.DB.prepare("CREATE INDEX IF NOT EXISTS store_products_store_idx ON store_products (store_id)"),

      // Portfolio projects
      env.DB.prepare(`CREATE TABLE IF NOT EXISTS portfolio_projects (
        id TEXT PRIMARY KEY,
        title_ar TEXT NOT NULL,
        title_en TEXT NOT NULL DEFAULT '',
        project_type_ar TEXT NOT NULL DEFAULT '',
        project_type_en TEXT NOT NULL DEFAULT '',
        description_ar TEXT NOT NULL DEFAULT '',
        description_en TEXT NOT NULL DEFAULT '',
        project_url TEXT NOT NULL DEFAULT '',
        instagram_url TEXT NOT NULL DEFAULT '',
        desktop_image TEXT NOT NULL DEFAULT '',
        mobile_image TEXT NOT NULL DEFAULT '',
        tags_json TEXT NOT NULL DEFAULT '[]',
        active INTEGER NOT NULL DEFAULT 1,
        sort_order INTEGER NOT NULL DEFAULT 0,
        created_at INTEGER NOT NULL
      )`)
    ];
    for (const p of DEFAULT_PROJECTS) {
      stmts.push(env.DB.prepare(
        `INSERT OR IGNORE INTO portfolio_projects
         (id,title_ar,title_en,project_type_ar,project_type_en,description_ar,description_en,project_url,instagram_url,desktop_image,mobile_image,tags_json,active,sort_order,created_at)
         VALUES (?,?,?,?,?,?,?,?,?,?,?,?,1,?,?)`
      ).bind(
        p.id, p.title_ar, p.title_en, p.project_type_ar, p.project_type_en,
        p.description_ar, p.description_en, p.project_url, p.instagram_url,
        p.desktop_image, p.mobile_image, JSON.stringify(p.tags), p.sort_order, Date.now()
      ));
    }
    ready = env.DB.batch(stmts).catch(e => { ready = null; throw e; });
  }
  return ready;
}

const SEC = { "x-content-type-options": "nosniff", "referrer-policy": "strict-origin-when-cross-origin" };
const J = (data, status = 200, extra = {}) => new Response(JSON.stringify(data), {
  status,
  headers: { "content-type": "application/json; charset=utf-8", "cache-control": "no-store", ...SEC, ...extra }
});
const err = (ar, en, status = 400) => J({ ok: false, error: { ar, en } }, status);
const rid = (n = 12) => { const a = new Uint8Array(n); crypto.getRandomValues(a); return [...a].map(b => b.toString(16).padStart(2, "0")).join(""); };
const b64 = (bytes) => btoa(String.fromCharCode(...bytes));
const unb64 = (s) => Uint8Array.from(atob(s), c => c.charCodeAt(0));
const clip = (s, n) => String(s == null ? "" : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, "").trim().slice(0, n);
const asciiDigits = s => String(s || "").replace(/[٠-٩]/g, d => "٠١٢٣٤٥٦٧٨٩".indexOf(d)).replace(/[۰-۹]/g, d => "۰۱۲۳۴۵۶۷۸۹".indexOf(d));
const cleanSlug = s => String(s || "").toLowerCase().trim().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
const safeUrl = s => {
  const v = clip(s, 500);
  if (!v) return "";
  if (/^https?:\/\//i.test(v) || v.startsWith("/")) return v;
  return "";
};
const safeAssetUrl = s => {
  const v = clip(s, 500);
  if (!v) return "";
  if (/^https?:\/\//i.test(v) || /^\/|^\.\.?\//.test(v)) return v;
  return "";
};
const parseTags = s => {
  const values = Array.isArray(s) ? s : String(s || "").split(/[,\\n]/);
  return [...new Set(values.map(v => clip(v, 40)).filter(Boolean))].slice(0, 8);
};

async function verifyHash(pw, encoded) {
  try {
    const parts = String(encoded || "").split("$");
    if (parts.length !== 4 || parts[0] !== "pbkdf2") return false;
    const [, iter, salt, hash] = parts;
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(pw || "").slice(0, 200)), "PBKDF2", false, ["deriveBits"]);
    const got = new Uint8Array(await crypto.subtle.deriveBits({ name: "PBKDF2", hash: "SHA-256", salt: unb64(salt), iterations: parseInt(iter, 10) }, key, 256));
    const want = unb64(hash);
    if (got.length !== want.length) return false;
    let r = 0;
    for (let i = 0; i < got.length; i++) r |= got[i] ^ want[i];
    return r === 0;
  } catch {
    return false;
  }
}

async function verifyAdminPassword(pw) {
  return verifyHash(pw, PW_HASH);
}

function getCookie(req, name) {
  const c = req.headers.get("cookie") || "";
  for (const part of c.split(/;\s*/)) {
    const i = part.indexOf("=");
    if (i > 0 && part.slice(0, i) === name) return part.slice(i + 1);
  }
  return null;
}

async function adminSession(req, env) {
  const t = getCookie(req, COOKIE);
  if (!t || !/^[a-f0-9]{64}$/.test(t)) return null;
  const row = await env.DB.prepare("SELECT expires FROM sessions WHERE token=?").bind(t).first();
  if (!row || row.expires < Date.now()) return null;
  return t;
}

async function rateLimit(env, key, max, ttl) {
  const now = Date.now();
  await env.DB.prepare("DELETE FROM attempts WHERE at < ?").bind(now - 3600 * 1000).run();
  const r = await env.DB.prepare("SELECT COUNT(*) AS n FROM attempts WHERE k=? AND at > ?").bind(key, now - ttl * 1000).first();
  if (r && r.n >= max) return false;
  await env.DB.prepare("INSERT INTO attempts (k,at) VALUES (?,?)").bind(key, now).run();
  return true;
}

async function readJson(req, maxBytes = 65536) {
  const len = parseInt(req.headers.get("content-length") || "0", 10);
  if (len > maxBytes) return null;
  try {
    const t = await req.text();
    if (t.length > maxBytes) return null;
    return JSON.parse(t);
  } catch {
    return null;
  }
}

function parseSubmission(b) {
  const type = b.type === "audit" ? "audit" : b.type === "project" ? "project" : null;
  if (!type) return { e: ["نوع الطلب غير معروف", "Unknown request type"] };
  const phone = clip(asciiDigits(b.phone), 30);
  const pd = phone.replace(/\D/g, "");
  if (pd.length < 7 || pd.length > 15) return { e: ["اكتب رقم هاتف صحيح", "Please enter a valid phone number"] };
  if (type === "audit") {
    const shop = clip(b.shop, 100), instagram = clip(b.instagram, 200);
    if (!shop) return { e: ["اكتب اسم المحل", "Please enter the shop name"] };
    if (!instagram) return { e: ["اكتب رابط أو يوزر الإنستغرام", "Please enter the Instagram link or username"] };
    return { type, data: { shop, instagram, phone, btype: clip(b.btype, 60), note: clip(b.note, 600) } };
  }

  function mapPortfolioProject(p) {
    let tags = [];
    try { tags = JSON.parse(p.tags_json || "[]"); } catch {}
    return {
      id: p.id,
      title_ar: p.title_ar,
      title_en: p.title_en || "",
      project_type_ar: p.project_type_ar || "",
      project_type_en: p.project_type_en || "",
      description_ar: p.description_ar || "",
      description_en: p.description_en || "",
      project_url: p.project_url || "",
      instagram_url: p.instagram_url || "",
      desktop_image: p.desktop_image || "",
      mobile_image: p.mobile_image || "",
      tags: Array.isArray(tags) ? tags : [],
      active: !!p.active,
      sort_order: Number(p.sort_order) || 0,
      created_at: p.created_at
    };
  }
  const name = clip(b.name, 80);
  if (!name) return { e: ["اكتب اسمك", "Please enter your name"] };
  const services = (Array.isArray(b.services) ? b.services : []).map(s => String(s)).filter(s => SERVICES.includes(s));
  if (!services.length) return { e: ["اختار خدمة وحدة على الأقل", "Please choose at least one service"] };
  const budget = BUDGETS.includes(String(b.budget || "")) ? String(b.budget || "") : "";
  const timeline = TIMELINES.includes(String(b.timeline || "")) ? String(b.timeline || "") : "";
  return { type, data: { name, business: clip(b.business, 100), phone, services: [...new Set(services)], budget, timeline, details: clip(b.details, 2000) } };
}

async function api(req, env, url) {
  const p = url.pathname, m = req.method;
  const ip = req.headers.get("cf-connecting-ip") || "0";

  if (m !== "GET") {
    const origin = req.headers.get("origin");
    if (origin && origin !== url.origin) return err("طلب مرفوض", "Forbidden", 403);
    if (m !== "DELETE" && !(req.headers.get("content-type") || "").includes("application/json")) {
      return err("صيغة غير مدعومة", "Unsupported content type", 415);
    }
  }

  // ==================== PUBLIC AGENCY FORM ====================
  if (p === "/api/submit" && m === "POST") {
    const b = await readJson(req, 16384);
    if (!b || typeof b !== "object") return err("الطلب كبير أو مش صحيح", "Invalid or too large", 400);
    if (clip(b.website, 200)) return J({ ok: true });
    if (!(await rateLimit(env, "submit:" + ip, 6, 600))) return err("بعتت كثير بوقت قصير، جرّب بعد شوي", "Too many requests, try again later", 429);
    const r = parseSubmission(b);
    if (r.e) return err(r.e[0], r.e[1]);
    const id = rid(8);
    await env.DB.prepare("INSERT INTO requests (id,type,created,done,lang,data) VALUES (?,?,?,0,?,?)")
      .bind(id, r.type, Date.now(), b.lang === "en" ? "en" : "ar", JSON.stringify(r.data)).run();
    return J({ ok: true });
  }

  // ==================== PUBLIC SIRB STORES ====================
  if (p === "/api/stores" && m === "GET") {
    const rows = await env.DB.prepare(
      `SELECT s.*, (SELECT COUNT(*) FROM store_products p WHERE p.store_id = s.id AND p.in_stock = 1) AS product_count
       FROM stores s WHERE s.active = 1 ORDER BY s.sort_order ASC, s.created_at DESC`
    ).all();
    return J({ ok: true, stores: rows.results || [] });
  }
  const storeSlugMatch = p.match(/^\/api\/stores\/([a-z0-9-]+)$/);
  if (storeSlugMatch && m === "GET") {
    const slug = storeSlugMatch[1];
    const store = await env.DB.prepare("SELECT * FROM stores WHERE slug=? AND active=1").bind(slug).first();
    if (!store) return err("المتجر مش موجود", "Store not found", 404);
    const prods = await env.DB.prepare(
      "SELECT * FROM store_products WHERE store_id=? ORDER BY sort_order ASC, created_at DESC"
    ).bind(store.id).all();
    return J({ ok: true, store, products: prods.results || [] });
  }

  // ==================== PUBLIC PORTFOLIO ====================
  if (p === "/api/portfolio" && m === "GET") {
    const rows = await env.DB.prepare(
      "SELECT * FROM portfolio_projects WHERE active=1 ORDER BY sort_order ASC, created_at DESC"
    ).all();
    return J({ ok: true, projects: (rows.results || []).map(mapPortfolioProject) });
  }

  // ==================== ADMIN AUTH ====================
  if (p === "/api/login" && m === "POST") {
    if (!(await rateLimit(env, "login:" + ip, 8, 900))) return err("محاولات كثير، جرّب بعد ربع ساعة", "Too many attempts, try again in 15 minutes", 429);
    const b = (await readJson(req, 4096)) || {};
    if (!(await verifyAdminPassword(b.password))) return err("كلمة السر غلط", "Wrong password", 401);
    const t = rid(32);
    await env.DB.prepare("INSERT INTO sessions (token,expires) VALUES (?,?)").bind(t, Date.now() + SESSION_DAYS * 864e5).run();
    await env.DB.prepare("DELETE FROM sessions WHERE expires < ?").bind(Date.now()).run();
    return J({ ok: true }, 200, { "set-cookie": `${COOKIE}=${t}; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=${SESSION_DAYS * 86400}` });
  }
  if (p === "/api/me" && m === "GET") return J({ ok: true, admin: !!(await adminSession(req, env)) });
  const s = await adminSession(req, env);
  if (p === "/api/logout" && m === "POST") {
    if (s) await env.DB.prepare("DELETE FROM sessions WHERE token=?").bind(s).run();
    return J({ ok: true }, 200, { "set-cookie": `${COOKIE}=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0` });
  }
  if (!s) return err("لازم تسجّل دخول", "Login required", 401);

  // ==================== ADMIN: EXISTING REQUESTS ====================
  if (p === "/api/requests" && m === "GET") {
    const rows = await env.DB.prepare("SELECT id,type,created,done,lang,data FROM requests ORDER BY created DESC LIMIT 1000").all();
    const items = (rows.results || []).map(r => {
      let d = {}; try { d = JSON.parse(r.data); } catch {}
      return { id: r.id, type: r.type, created: r.created, done: !!r.done, lang: r.lang, data: d };
    });
    return J({ ok: true, items });
  }
  const mm = p.match(/^\/api\/requests\/([a-f0-9]{16})$/);
  if (mm && m === "PATCH") {
    const b = (await readJson(req, 4096)) || {};
    const res = await env.DB.prepare("UPDATE requests SET done=? WHERE id=?").bind(b.done ? 1 : 0, mm[1]).run();
    if (!res.meta || !res.meta.changes) return err("مش موجود", "Not found", 404);
    return J({ ok: true });
  }
  if (mm && m === "DELETE") {
    const res = await env.DB.prepare("DELETE FROM requests WHERE id=?").bind(mm[1]).run();
    if (!res.meta || !res.meta.changes) return err("مش موجود", "Not found", 404);
    return J({ ok: true });
  }

  // ==================== ADMIN: SIRB STORES ====================
  if (p === "/api/admin/stores" && m === "GET") {
    const rows = await env.DB.prepare(
      `SELECT s.*, (SELECT COUNT(*) FROM store_products p WHERE p.store_id = s.id) AS product_count
       FROM stores s ORDER BY s.sort_order ASC, s.created_at DESC`
    ).all();
    return J({ ok: true, stores: rows.results || [] });
  }
  if (p === "/api/admin/stores" && m === "POST") {
    const b = await readJson(req);
    if (!b) return err("بيانات غير صالحة", "Invalid payload");
    const name_ar = clip(b.name_ar, 100);
    if (!name_ar) return err("اكتب اسم المتجر بالعربي", "Arabic store name required");
    const name_en = clip(b.name_en, 100);
    const slug = cleanSlug(b.slug || name_en || ("store-" + rid(3)));
    if (!slug) return err("الرابط المختصر (slug) غير صالح، استخدم أحرف إنجليزية وأرقام فقط", "Invalid slug");
    const store_type = b.store_type === "external" ? "external" : "builtin";
    const external_url = store_type === "external" ? safeUrl(b.external_url) : "";
    if (store_type === "external" && !external_url) return err("اكتب رابط المتجر الخارجي (يبدأ بـ https://)", "External URL required");
    const category = STORE_CATS.includes(b.category) ? b.category : "other";
    const dup = await env.DB.prepare("SELECT id FROM stores WHERE slug=?").bind(slug).first();
    if (dup) return err("هاد الرابط المختصر مستخدم لمتجر ثاني", "Slug already exists", 409);
    const id = rid(8);
    const now = Date.now();
    await env.DB.prepare(
      `INSERT INTO stores (id,slug,name_ar,name_en,category,description_ar,description_en,store_type,external_url,logo_url,cover_url,whatsapp,badge_ar,active,sort_order,created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    ).bind(
      id, slug, name_ar, name_en, category,
      clip(b.description_ar, 500), clip(b.description_en, 500),
      store_type, external_url, safeUrl(b.logo_url), safeUrl(b.cover_url),
      clip(asciiDigits(b.whatsapp), 30).replace(/\D/g, "") || DEFAULT_WA,
      clip(b.badge_ar, 40), b.active === false ? 0 : 1, parseInt(b.sort_order || "0", 10) || 0, now
    ).run();
    const store = await env.DB.prepare("SELECT * FROM stores WHERE id=?").bind(id).first();
    return J({ ok: true, store });
  }
  const admStoreMatch = p.match(/^\/api\/admin\/stores\/([a-f0-9]{16})$/);
  if (admStoreMatch && m === "PATCH") {
    const id = admStoreMatch[1];
    const cur = await env.DB.prepare("SELECT * FROM stores WHERE id=?").bind(id).first();
    if (!cur) return err("المتجر مش موجود", "Store not found", 404);
    const b = await readJson(req);
    if (!b) return err("بيانات غير صالحة", "Invalid payload");
    const slug = b.slug !== undefined ? cleanSlug(b.slug) : cur.slug;
    if (!slug) return err("slug غير صالح", "Invalid slug");
    if (slug !== cur.slug) {
      const dup = await env.DB.prepare("SELECT id FROM stores WHERE slug=? AND id!=?").bind(slug, id).first();
      if (dup) return err("الـ slug مستخدم", "Slug already used", 409);
    }
    const store_type = b.store_type !== undefined ? (b.store_type === "external" ? "external" : "builtin") : cur.store_type;
    const external_url = store_type === "external" ? (b.external_url !== undefined ? safeUrl(b.external_url) : cur.external_url) : "";
    await env.DB.prepare(
      `UPDATE stores SET slug=?, name_ar=?, name_en=?, category=?, description_ar=?, description_en=?,
       store_type=?, external_url=?, logo_url=?, cover_url=?, whatsapp=?, badge_ar=?, active=?, sort_order=? WHERE id=?`
    ).bind(
      slug,
      b.name_ar !== undefined ? clip(b.name_ar, 100) : cur.name_ar,
      b.name_en !== undefined ? clip(b.name_en, 100) : cur.name_en,
      b.category !== undefined && STORE_CATS.includes(b.category) ? b.category : cur.category,
      b.description_ar !== undefined ? clip(b.description_ar, 500) : cur.description_ar,
      b.description_en !== undefined ? clip(b.description_en, 500) : cur.description_en,
      store_type, external_url,
      b.logo_url !== undefined ? safeUrl(b.logo_url) : cur.logo_url,
      b.cover_url !== undefined ? safeUrl(b.cover_url) : cur.cover_url,
      b.whatsapp !== undefined ? (clip(asciiDigits(b.whatsapp), 30).replace(/\D/g, "") || DEFAULT_WA) : cur.whatsapp,
      b.badge_ar !== undefined ? clip(b.badge_ar, 40) : cur.badge_ar,
      b.active !== undefined ? (b.active ? 1 : 0) : cur.active,
      b.sort_order !== undefined ? (parseInt(b.sort_order, 10) || 0) : cur.sort_order,
      id
    ).run();
    const store = await env.DB.prepare("SELECT * FROM stores WHERE id=?").bind(id).first();
    return J({ ok: true, store });
  }
  if (admStoreMatch && m === "DELETE") {
    const id = admStoreMatch[1];
    await env.DB.batch([
      env.DB.prepare("DELETE FROM store_products WHERE store_id=?").bind(id),
      env.DB.prepare("DELETE FROM stores WHERE id=?").bind(id)
    ]);
    return J({ ok: true });
  }

  const admStoreProds = p.match(/^\/api\/admin\/stores\/([a-f0-9]{16})\/products$/);
  if (admStoreProds && m === "GET") {
    const rows = await env.DB.prepare("SELECT * FROM store_products WHERE store_id=? ORDER BY sort_order ASC, created_at DESC")
      .bind(admStoreProds[1]).all();
    return J({ ok: true, products: rows.results || [] });
  }
  if (admStoreProds && m === "POST") {
    const storeId = admStoreProds[1];
    const st = await env.DB.prepare("SELECT id FROM stores WHERE id=?").bind(storeId).first();
    if (!st) return err("المتجر مش موجود", "Store not found", 404);
    const b = await readJson(req);
    if (!b) return err("بيانات غير صالحة", "Invalid payload");
    const name_ar = clip(b.name_ar, 120);
    if (!name_ar) return err("اكتب اسم المنتج", "Product name required");
    const price = Math.max(0, Number(asciiDigits(b.price_jod)) || 0);
    const pid = rid(8);
    await env.DB.prepare(
      "INSERT INTO store_products (id,store_id,name_ar,name_en,description_ar,price_jod,image_url,in_stock,sort_order,created_at) VALUES (?,?,?,?,?,?,?,?,?,?)"
    ).bind(
      pid, storeId, name_ar, clip(b.name_en, 120), clip(b.description_ar, 600),
      price, safeUrl(b.image_url), b.in_stock === false ? 0 : 1, parseInt(b.sort_order || "0", 10) || 0, Date.now()
    ).run();
    const prod = await env.DB.prepare("SELECT * FROM store_products WHERE id=?").bind(pid).first();
    return J({ ok: true, product: prod });
  }
  const admProdMatch = p.match(/^\/api\/admin\/products\/([a-f0-9]{16})$/);
  if (admProdMatch && m === "PATCH") {
    const pid = admProdMatch[1];
    const cur = await env.DB.prepare("SELECT * FROM store_products WHERE id=?").bind(pid).first();
    if (!cur) return err("المنتج مش موجود", "Product not found", 404);
    const b = await readJson(req);
    if (!b) return err("بيانات غير صالحة", "Invalid payload");
    await env.DB.prepare(
      "UPDATE store_products SET name_ar=?, name_en=?, description_ar=?, price_jod=?, image_url=?, in_stock=? WHERE id=?"
    ).bind(
      b.name_ar !== undefined ? clip(b.name_ar, 120) : cur.name_ar,
      b.name_en !== undefined ? clip(b.name_en, 120) : cur.name_en,
      b.description_ar !== undefined ? clip(b.description_ar, 600) : cur.description_ar,
      b.price_jod !== undefined ? Math.max(0, Number(asciiDigits(b.price_jod)) || 0) : cur.price_jod,
      b.image_url !== undefined ? safeUrl(b.image_url) : cur.image_url,
      b.in_stock !== undefined ? (b.in_stock ? 1 : 0) : cur.in_stock,
      pid
    ).run();
    return J({ ok: true });
  }
  if (admProdMatch && m === "DELETE") {
    await env.DB.prepare("DELETE FROM store_products WHERE id=?").bind(admProdMatch[1]).run();
    return J({ ok: true });
  }

  // ==================== ADMIN: PORTFOLIO ====================
  if (p === "/api/admin/portfolio" && m === "GET") {
    const rows = await env.DB.prepare(
      "SELECT * FROM portfolio_projects ORDER BY sort_order ASC, created_at DESC"
    ).all();
    return J({ ok: true, projects: (rows.results || []).map(mapPortfolioProject) });
  }
  if (p === "/api/admin/portfolio" && m === "POST") {
    const b = await readJson(req);
    if (!b) return err("بيانات غير صالحة", "Invalid payload");
    const title_ar = clip(b.title_ar, 100);
    if (!title_ar) return err("اكتب اسم المشروع بالعربي", "Arabic project title required");
    const id = rid(8);
    const now = Date.now();
    await env.DB.prepare(
      `INSERT INTO portfolio_projects
       (id,title_ar,title_en,project_type_ar,project_type_en,description_ar,description_en,project_url,instagram_url,desktop_image,mobile_image,tags_json,active,sort_order,created_at)
       VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`
    ).bind(
      id, title_ar, clip(b.title_en, 100), clip(b.project_type_ar, 120), clip(b.project_type_en, 120),
      clip(b.description_ar, 1000), clip(b.description_en, 1000),
      safeUrl(b.project_url), safeUrl(b.instagram_url),
      safeAssetUrl(b.desktop_image), safeAssetUrl(b.mobile_image),
      JSON.stringify(parseTags(b.tags)), b.active === false ? 0 : 1,
      parseInt(b.sort_order || "0", 10) || 0, now
    ).run();
    const project = await env.DB.prepare("SELECT * FROM portfolio_projects WHERE id=?").bind(id).first();
    return J({ ok: true, project: mapPortfolioProject(project) });
  }
  const admPortfolioMatch = p.match(/^\/api\/admin\/portfolio\/([a-f0-9]{16})$/);
  if (admPortfolioMatch && m === "PATCH") {
    const id = admPortfolioMatch[1];
    const cur = await env.DB.prepare("SELECT * FROM portfolio_projects WHERE id=?").bind(id).first();
    if (!cur) return err("المشروع مش موجود", "Project not found", 404);
    const b = await readJson(req);
    if (!b) return err("بيانات غير صالحة", "Invalid payload");
    await env.DB.prepare(
      `UPDATE portfolio_projects SET title_ar=?, title_en=?, project_type_ar=?, project_type_en=?,
       description_ar=?, description_en=?, project_url=?, instagram_url=?, desktop_image=?, mobile_image=?,
       tags_json=?, active=?, sort_order=? WHERE id=?`
    ).bind(
      b.title_ar !== undefined ? clip(b.title_ar, 100) : cur.title_ar,
      b.title_en !== undefined ? clip(b.title_en, 100) : cur.title_en,
      b.project_type_ar !== undefined ? clip(b.project_type_ar, 120) : cur.project_type_ar,
      b.project_type_en !== undefined ? clip(b.project_type_en, 120) : cur.project_type_en,
      b.description_ar !== undefined ? clip(b.description_ar, 1000) : cur.description_ar,
      b.description_en !== undefined ? clip(b.description_en, 1000) : cur.description_en,
      b.project_url !== undefined ? safeUrl(b.project_url) : cur.project_url,
      b.instagram_url !== undefined ? safeUrl(b.instagram_url) : cur.instagram_url,
      b.desktop_image !== undefined ? safeAssetUrl(b.desktop_image) : cur.desktop_image,
      b.mobile_image !== undefined ? safeAssetUrl(b.mobile_image) : cur.mobile_image,
      b.tags !== undefined ? JSON.stringify(parseTags(b.tags)) : cur.tags_json,
      b.active !== undefined ? (b.active ? 1 : 0) : cur.active,
      b.sort_order !== undefined ? (parseInt(b.sort_order, 10) || 0) : cur.sort_order,
      id
    ).run();
    const project = await env.DB.prepare("SELECT * FROM portfolio_projects WHERE id=?").bind(id).first();
    return J({ ok: true, project: mapPortfolioProject(project) });
  }
  if (admPortfolioMatch && m === "DELETE") {
    await env.DB.prepare("DELETE FROM portfolio_projects WHERE id=?").bind(admPortfolioMatch[1]).run();
    return J({ ok: true });
  }

  return err("مش موجود", "Not found", 404);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith("/api/")) {
      try {
        await init(env);
        return await api(req, env, url);
      } catch (e) {
        return err("صار خطأ بالسيرفر", "Server error", 500);
      }
    }
    if (/^\/(_worker)/.test(url.pathname)) return new Response("Not found", { status: 404 });
    if (url.pathname === "/admin") return Response.redirect(url.origin + "/admin/", 301);
    if (url.pathname === "/agency") return Response.redirect(url.origin + "/agency/", 301);
    if (url.pathname === "/stores") return Response.redirect(url.origin + "/stores/", 301);
    if (url.pathname === "/request") return Response.redirect(url.origin + "/request/", 301);

    // Dynamic built-in store route: /store/<slug> -> serve /store/ template
    let fetchReq = req;
    const isStoreSlug = /^\/store\/[a-z0-9-]+\/?$/.test(url.pathname);
    if (isStoreSlug) {
      fetchReq = new Request(url.origin + "/store/", { method: "GET", headers: req.headers });
    }

    let res = await env.ASSETS.fetch(fetchReq);
    let status = res.status;
    if (status === 404 && !isStoreSlug) {
      const nf = await env.ASSETS.fetch(new Request(url.origin + "/404.html", { method: "GET" }));
      if (nf.ok) res = nf;
    }
    const h = new Headers(res.headers);
    for (const [k, v] of Object.entries(SEC)) h.set(k, v);
    if (isStoreSlug) h.set("cache-control", "no-store");
    if (url.pathname.startsWith("/admin")) {
      h.set("x-robots-tag", "noindex, nofollow");
      h.set("cache-control", "no-store");
      h.set("x-frame-options", "DENY");
    }
    return new Response(res.body, { status, statusText: res.statusText, headers: h });
  },
};
