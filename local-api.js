(function () {
  const DB_KEY = "sirb_local_db_v1";
  const SESSION_KEY = "sirb_local_admin_session";
  const PW_HASH = "pbkdf2$100000$SkW0RcqZxgEBjZwSe+47TQ==$HkXj+rCke6/vXDbmCzhlDyKndmJnAaSzmUeok8A9oV0=";
  const DEFAULT_PROJECTS = [
    { id:"0000000000000001", title_ar:"Percent Perfume", title_en:"Percent Perfume", project_type_ar:"متجر إلكتروني · سوشال ميديا · إعلانات", project_type_en:"E-commerce · Social media · Ads", description_ar:"متجر عطور إلكتروني بالعربي والإنجليزي، مع إدارة حساب إنستغرام وصناعة ريلز وإعلانات ممولة.", description_en:"An Arabic-English perfume store with Instagram management, reels and paid campaigns.", project_url:"https://percent-perfume.com", instagram_url:"https://instagram.com/percent._.perfume", desktop_image:"../img/percent-d.webp", mobile_image:"../img/percent-m.webp", tags:["متجر إلكتروني","محتوى وريلز","إعلانات"], active:true, sort_order:1, created_at:Date.now() },
    { id:"0000000000000002", title_ar:"دفتر ديون بقالة قصي", title_en:"Qusai Grocery Debt Book", project_type_ar:"تطبيق ويب للمحلات", project_type_en:"Web app for shops", description_ar:"بدل الدفتر الورقي: صاحب البقالة بسجّل الديون والتسديدات من تلفونه، بذكّر الزبون على واتساب، وبشوف جرد اليوم.", description_en:"A mobile debt ledger for shops with WhatsApp reminders and daily summaries.", project_url:"", instagram_url:"", desktop_image:"", mobile_image:"../img/daftar-m-home.webp", tags:["تطبيق ويب","نظام محلات","واتساب"], active:true, sort_order:2, created_at:Date.now() },
    { id:"0000000000000003", title_ar:"موقع أحمد الحموي", title_en:"Ahmed Alhmwe Website", project_type_ar:"موقع شخصي لصانع محتوى", project_type_en:"Creator portfolio website", description_ar:"موقع فيه حركة بطابع سينمائي، معرض لريلز أحمد، قسم للمعلنين، ولوحة تحكم خاصة بيعدّل منها المحتوى بنفسه.", description_en:"A cinematic creator website with reels, advertiser information and a custom admin panel.", project_url:"", instagram_url:"", desktop_image:"../img/alhmwe-d.webp", mobile_image:"../img/alhmwe-m.webp", tags:["موقع شخصي","Motion","لوحة تحكم"], active:true, sort_order:3, created_at:Date.now() },
    { id:"0000000000000004", title_ar:"By AlZein", title_en:"By AlZein", project_type_ar:"متجر إكسسوارات وحقائب وأكواب", project_type_en:"Accessories, bags and cups store", description_ar:"موقع متجر بهوية أنيقة، أقسام واضحة للإكسسوارات والحقائب والأكواب، وطريقة تواصل سهلة للطلب.", description_en:"An elegant accessories store with clear categories and easy ordering.", project_url:"https://alzein0.netlify.app", instagram_url:"", desktop_image:"../img/alzein-d.webp", mobile_image:"../img/alzein-m.webp", tags:["متجر إلكتروني","هوية أنيقة","موبايل"], active:true, sort_order:4, created_at:Date.now() }
  ];

  function seed() {
    return { requests: [], stores: [], products: {}, projects: DEFAULT_PROJECTS.map(p => ({ ...p })) };
  }
  function read() {
    try {
      const value = JSON.parse(localStorage.getItem(DB_KEY) || "null");
      if (value && Array.isArray(value.requests) && Array.isArray(value.stores) && Array.isArray(value.projects)) return value;
    } catch {}
    const value = seed();
    write(value);
    return value;
  }
  function write(value) {
    localStorage.setItem(DB_KEY, JSON.stringify(value));
  }
  function rid(n = 8) {
    const bytes = new Uint8Array(n);
    crypto.getRandomValues(bytes);
    return [...bytes].map(v => v.toString(16).padStart(2, "0")).join("");
  }
  function result(j, status = 200) {
    return { status, ok: status >= 200 && status < 300 && j.ok !== false, j };
  }
  function parseBody(opts) {
    try { return opts && opts.body ? JSON.parse(opts.body) : {}; } catch { return {}; }
  }
  function unb64(v) {
    return Uint8Array.from(atob(v), c => c.charCodeAt(0));
  }
  async function verifyPassword(password) {
    const [, iter, salt, hash] = PW_HASH.split("$");
    const key = await crypto.subtle.importKey("raw", new TextEncoder().encode(String(password || "").slice(0, 200)), "PBKDF2", false, ["deriveBits"]);
    const bits = new Uint8Array(await crypto.subtle.deriveBits({ name:"PBKDF2", hash:"SHA-256", salt:unb64(salt), iterations:Number(iter) }, key, 256));
    const want = unb64(hash);
    if (bits.length !== want.length) return false;
    let diff = 0;
    for (let i = 0; i < bits.length; i++) diff |= bits[i] ^ want[i];
    return diff === 0;
  }
  function cleanSlug(v) {
    return String(v || "").toLowerCase().trim().replace(/[^a-z0-9-]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60);
  }
  function projectDto(p) {
    return { ...p, tags:Array.isArray(p.tags) ? p.tags : [] };
  }

  async function handle(path, opts = {}) {
    const method = opts.method || "GET";
    const body = parseBody(opts);
    const db = read();
    const authed = localStorage.getItem(SESSION_KEY) === "1";

    if (path === "/api/login" && method === "POST") {
      if (!(await verifyPassword(body.password))) return result({ ok:false, error:{ ar:"كلمة السر غلط", en:"Wrong password" } }, 401);
      localStorage.setItem(SESSION_KEY, "1");
      return result({ ok:true });
    }
    if (path === "/api/me" && method === "GET") return result({ ok:true, admin:authed });
    if (path === "/api/logout" && method === "POST") {
      localStorage.removeItem(SESSION_KEY);
      return result({ ok:true });
    }
    if (path === "/api/submit" && method === "POST") {
      const item = { id:rid(8), type:body.type === "audit" ? "audit" : "project", created:Date.now(), done:false, lang:body.lang === "en" ? "en" : "ar", data:{ ...body } };
      delete item.data.type;
      delete item.data.lang;
      db.requests.unshift(item);
      write(db);
      return result({ ok:true });
    }
    if (path === "/api/stores" && method === "GET") {
      return result({ ok:true, stores:db.stores.filter(s => s.active).map(s => ({ ...s, product_count:(db.products[s.id] || []).filter(p => p.in_stock).length })) });
    }
    const storeMatch = path.match(/^\/api\/stores\/([a-z0-9-]+)$/);
    if (storeMatch && method === "GET") {
      const store = db.stores.find(s => s.slug === storeMatch[1] && s.active);
      if (!store) return result({ ok:false, error:{ ar:"المتجر مش موجود", en:"Store not found" } }, 404);
      return result({ ok:true, store, products:(db.products[store.id] || []).filter(p => p.in_stock) });
    }
    if (path === "/api/portfolio" && method === "GET") {
      return result({ ok:true, projects:db.projects.filter(p => p.active).sort((a,b) => a.sort_order-b.sort_order) });
    }
    if (!authed) return result({ ok:false, error:{ ar:"لازم تسجّل دخول", en:"Login required" } }, 401);

    if (path === "/api/requests" && method === "GET") return result({ ok:true, items:db.requests });
    const requestMatch = path.match(/^\/api\/requests\/([a-f0-9]{16})$/);
    if (requestMatch && method === "PATCH") {
      const item = db.requests.find(x => x.id === requestMatch[1]);
      if (!item) return result({ ok:false }, 404);
      item.done = !!body.done;
      write(db);
      return result({ ok:true });
    }
    if (requestMatch && method === "DELETE") {
      db.requests = db.requests.filter(x => x.id !== requestMatch[1]);
      write(db);
      return result({ ok:true });
    }
    if (path === "/api/admin/stores" && method === "GET") {
      return result({ ok:true, stores:db.stores.map(s => ({ ...s, product_count:(db.products[s.id] || []).length })) });
    }
    if (path === "/api/admin/stores" && method === "POST") {
      const slug = cleanSlug(body.slug || body.name_en || `store-${rid(3)}`);
      if (!slug || db.stores.some(s => s.slug === slug)) return result({ ok:false, error:{ ar:"الرابط المختصر غير صالح أو مستخدم", en:"Invalid or duplicate slug" } }, 409);
      const store = { id:rid(8), slug, name_ar:String(body.name_ar || "").trim(), name_en:String(body.name_en || ""), category:body.category || "other", description_ar:String(body.description_ar || ""), description_en:"", store_type:body.store_type === "external" ? "external" : "builtin", external_url:String(body.external_url || ""), logo_url:String(body.logo_url || ""), cover_url:String(body.cover_url || ""), whatsapp:String(body.whatsapp || "962789608250"), badge_ar:String(body.badge_ar || ""), active:body.active !== false, sort_order:Number(body.sort_order || 0), created_at:Date.now() };
      db.stores.push(store);
      db.products[store.id] = [];
      write(db);
      return result({ ok:true, store });
    }
    const adminStoreMatch = path.match(/^\/api\/admin\/stores\/([a-f0-9]{16})$/);
    if (adminStoreMatch && method === "PATCH") {
      const store = db.stores.find(x => x.id === adminStoreMatch[1]);
      if (!store) return result({ ok:false }, 404);
      Object.assign(store, body);
      if (body.slug !== undefined) store.slug = cleanSlug(body.slug);
      write(db);
      return result({ ok:true, store });
    }
    if (adminStoreMatch && method === "DELETE") {
      db.stores = db.stores.filter(x => x.id !== adminStoreMatch[1]);
      delete db.products[adminStoreMatch[1]];
      write(db);
      return result({ ok:true });
    }
    const productsMatch = path.match(/^\/api\/admin\/stores\/([a-f0-9]{16})\/products$/);
    if (productsMatch && method === "GET") return result({ ok:true, products:db.products[productsMatch[1]] || [] });
    if (productsMatch && method === "POST") {
      const product = { id:rid(8), store_id:productsMatch[1], name_ar:String(body.name_ar || ""), name_en:String(body.name_en || ""), description_ar:String(body.description_ar || ""), price_jod:Number(body.price_jod || 0), image_url:String(body.image_url || ""), in_stock:body.in_stock !== false, sort_order:Number(body.sort_order || 0), created_at:Date.now() };
      db.products[productsMatch[1]] = db.products[productsMatch[1]] || [];
      db.products[productsMatch[1]].push(product);
      write(db);
      return result({ ok:true, product });
    }
    const productMatch = path.match(/^\/api\/admin\/products\/([a-f0-9]{16})$/);
    if (productMatch && method === "DELETE") {
      for (const id of Object.keys(db.products)) db.products[id] = db.products[id].filter(p => p.id !== productMatch[1]);
      write(db);
      return result({ ok:true });
    }
    if (path === "/api/admin/portfolio" && method === "GET") return result({ ok:true, projects:db.projects.map(projectDto) });
    if (path === "/api/admin/portfolio" && method === "POST") {
      const project = { id:rid(8), title_ar:String(body.title_ar || ""), title_en:String(body.title_en || ""), project_type_ar:String(body.project_type_ar || ""), project_type_en:String(body.project_type_en || ""), description_ar:String(body.description_ar || ""), description_en:String(body.description_en || ""), project_url:String(body.project_url || ""), instagram_url:String(body.instagram_url || ""), desktop_image:String(body.desktop_image || ""), mobile_image:String(body.mobile_image || ""), tags:Array.isArray(body.tags) ? body.tags : String(body.tags || "").split(",").map(v => v.trim()).filter(Boolean), active:body.active !== false, sort_order:Number(body.sort_order || 0), created_at:Date.now() };
      db.projects.push(project);
      write(db);
      return result({ ok:true, project });
    }
    const portfolioMatch = path.match(/^\/api\/admin\/portfolio\/([a-f0-9]{16})$/);
    if (portfolioMatch && method === "PATCH") {
      const project = db.projects.find(x => x.id === portfolioMatch[1]);
      if (!project) return result({ ok:false }, 404);
      Object.assign(project, body);
      if (body.tags !== undefined) project.tags = Array.isArray(body.tags) ? body.tags : String(body.tags || "").split(",").map(v => v.trim()).filter(Boolean);
      write(db);
      return result({ ok:true, project });
    }
    if (portfolioMatch && method === "DELETE") {
      db.projects = db.projects.filter(x => x.id !== portfolioMatch[1]);
      write(db);
      return result({ ok:true });
    }
    return result({ ok:false, error:{ ar:"مش موجود", en:"Not found" } }, 404);
  }

  window.SIRB_LOCAL_API = { handle, isLocal: () => location.protocol === "file:" || location.hostname.endsWith("github.io") };
})();
