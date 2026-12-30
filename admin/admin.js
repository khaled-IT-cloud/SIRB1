(function () {
  const db = window.sirbDB;
  if (!db) {
    alert("تعذر الاتصال بـ Supabase. تأكد من تحميل ملف supabase-client.js.");
    return;
  }

  const loginView = document.getElementById("loginView");
  const appView = document.getElementById("appView");
  const loginForm = document.getElementById("loginForm");
  const loginMsg = document.getElementById("loginMsg");
  const userEmail = document.getElementById("userEmail");
  const logoutBtn = document.getElementById("logoutBtn");
  const refreshBtn = document.getElementById("refreshBtn");
  const reqFilter = document.getElementById("reqFilter");
  const pageTitle = document.getElementById("pageTitle");

  let allRequests = [];
  let allStores = [];

  const TAB_TITLES = {
    overview: "نظرة عامة",
    requests: "طلبات المشاريع",
    portfolio: "معرض الأعمال",
    stores: "المتاجر والمنتجات"
  };

  const STATUS_LABELS = {
    new: "جديد",
    contacted: "تم التواصل",
    in_progress: "قيد التنفيذ",
    completed: "مكتمل"
  };

  function showLogin() {
    loginView.hidden = false;
    appView.hidden = true;
  }

  function showApp(user) {
    loginView.hidden = true;
    appView.hidden = false;
    userEmail.textContent = user.email || "";
    loadAllData();
  }

  function esc(str) {
    return String(str ?? "").replace(/[&<>"']/g, m => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));
  }

  // التحقق من الجلسة الحالية عند الفتح
  async function init() {
    const { data: { session } } = await db.auth.getSession();
    if (session && session.user) showApp(session.user);
    else showLogin();
  }

  db.auth.onAuthStateChange((_event, session) => {
    if (session && session.user) showApp(session.user);
    else showLogin();
  });

  // تسجيل الدخول
  loginForm.addEventListener("submit", async e => {
    e.preventDefault();
    loginMsg.hidden = true;
    const email = document.getElementById("loginEmail").value.trim();
    const password = document.getElementById("loginPass").value;
    const btn = document.getElementById("loginBtn");
    btn.disabled = true;
    btn.textContent = "جاري التحقق...";

    const { error } = await db.auth.signInWithPassword({ email, password });
    btn.disabled = false;
    btn.textContent = "دخول للوحة التحكم";

    if (error) {
      loginMsg.textContent = "بيانات الدخول غير صحيحة. تأكد من الإيميل وكلمة المرور.";
      loginMsg.hidden = false;
    }
  });

  // تسجيل الخروج
  logoutBtn.addEventListener("click", async () => {
    await db.auth.signOut();
  });

  // التنقل بين التبويبات
  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll(".nav-item").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("tab-" + tab).classList.add("active");
      pageTitle.textContent = TAB_TITLES[tab] || "لوحة التحكم";
    });
  });

  refreshBtn.addEventListener("click", loadAllData);
  reqFilter.addEventListener("change", renderRequests);

  async function loadAllData() {
    await Promise.all([loadRequests(), loadPortfolio(), loadStores()]);
  }

  // ===== 1. الطلبات =====
  async function loadRequests() {
    const { data, error } = await db
      .from("project_requests")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) return console.error(error);
    allRequests = data || [];

    const newCount = allRequests.filter(r => r.status === "new").length;
    document.getElementById("statNew").textContent = newCount;
    document.getElementById("statTotalReq").textContent = allRequests.length;
    document.getElementById("newBadge").textContent = newCount;

    renderRequests();
    renderRecentRequests();
  }

  function buildRequestsTable(rows) {
    if (!rows.length) return `<p class="muted">لا توجد طلبات حالياً.</p>`;
    return `<table>
      <thead>
        <tr>
          <th>العميل</th>
          <th>الخدمة والميزانية</th>
          <th>التفاصيل</th>
          <th>الحالة</th>
          <th>إجراءات</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map(r => {
          const cleanPhone = String(r.phone || "").replace(/\D/g, "");
          const waPhone = cleanPhone.startsWith("0") ? "962" + cleanPhone.slice(1) : cleanPhone;
          const date = new Date(r.created_at).toLocaleDateString("ar-JO");
          return `<tr>
            <td>
              <strong>${esc(r.client_name)}</strong><br>
              <span class="muted">${esc(r.phone)}</span><br>
              <span class="muted">${date}</span>
            </td>
            <td>
              ${esc(r.service_type)}<br>
              <span class="muted">${esc(r.budget || "غير محددة")}</span>
            </td>
            <td class="details-cell">${esc(r.details || "—")}</td>
            <td>
              <select class="status-sel" data-id="${r.id}">
                ${Object.entries(STATUS_LABELS).map(([k, v]) =>
                  `<option value="${k}" ${r.status === k ? "selected" : ""}>${v}</option>`
                ).join("")}
              </select>
            </td>
            <td class="actions-cell">
              <a class="btn btn-primary btn-sm" target="_blank" href="https://wa.me/${waPhone}">واتساب</a>
              <button class="btn btn-danger btn-sm del-req" data-id="${r.id}">حذف</button>
            </td>
          </tr>`;
        }).join("")}
      </tbody>
    </table>`;
  }

  function renderRecentRequests() {
    document.getElementById("recentRequests").innerHTML = buildRequestsTable(allRequests.slice(0, 5));
    bindRequestActions(document.getElementById("recentRequests"));
  }

  function renderRequests() {
    const filter = reqFilter.value;
    const rows = filter === "all" ? allRequests : allRequests.filter(r => r.status === filter);
    const wrap = document.getElementById("requestsTable");
    wrap.innerHTML = buildRequestsTable(rows);
    bindRequestActions(wrap);
  }

  function bindRequestActions(container) {
    container.querySelectorAll(".status-sel").forEach(sel => {
      sel.addEventListener("change", async () => {
        await db.from("project_requests").update({ status: sel.value }).eq("id", sel.dataset.id);
        loadRequests();
      });
    });
    container.querySelectorAll(".del-req").forEach(btn => {
      btn.addEventListener("click", async () => {
        if (!confirm("متأكد بدك تحذف هاد الطلب؟")) return;
        await db.from("project_requests").delete().eq("id", btn.dataset.id);
        loadRequests();
      });
    });
  }

  // ===== 2. معرض الأعمال =====
  async function loadPortfolio() {
    const { data, error } = await db
      .from("portfolio_items")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) return console.error(error);
    const items = data || [];
    document.getElementById("statPortfolio").textContent = items.length;

    const wrap = document.getElementById("portfolioList");
    if (!items.length) {
      wrap.innerHTML = `<p class="muted">لا توجد أعمال مضافة بعد.</p>`;
      return;
    }
    wrap.innerHTML = items.map(item => `
      <div class="item-card">
        ${item.image_url ? `<img src="${esc(item.image_url)}" alt="${esc(item.title)}">` : ""}
        <span class="item-meta">${esc(item.category)}${item.is_featured ? " · مميز ★" : ""}</span>
        <strong>${esc(item.title)}</strong>
        <p class="muted">${esc(item.description || "")}</p>
        <div class="actions-cell">
          ${item.project_url ? `<a class="btn btn-ghost btn-sm" target="_blank" href="${esc(item.project_url)}">زيارة</a>` : ""}
          <button class="btn btn-danger btn-sm del-port" data-id="${item.id}">حذف</button>
        </div>
      </div>
    `).join("");

    wrap.querySelectorAll(".del-port").forEach(btn => {
      btn.addEventListener("click", async () => {
        if (!confirm("حذف هاد العمل؟")) return;
        await db.from("portfolio_items").delete().eq("id", btn.dataset.id);
        loadPortfolio();
      });
    });
  }

  document.getElementById("portfolioForm").addEventListener("submit", async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const { error } = await db.from("portfolio_items").insert([{
      title: String(f.get("title") || "").trim(),
      category: String(f.get("category") || "web"),
      project_url: String(f.get("project_url") || "").trim() || null,
      image_url: String(f.get("image_url") || "").trim() || null,
      description: String(f.get("description") || "").trim() || null,
      is_featured: f.get("is_featured") === "on"
    }]);
    if (error) return alert("حدث خطأ: " + error.message);
    e.target.reset();
    loadPortfolio();
  });

  // ===== 3. المتاجر والمنتجات =====
  async function loadStores() {
    const [{ data: stores }, { data: products }] = await Promise.all([
      db.from("stores").select("*").order("created_at", { ascending: false }),
      db.from("products").select("*").order("created_at", { ascending: false })
    ]);
    allStores = stores || [];
    const allProducts = products || [];
    document.getElementById("statStores").textContent = allStores.length;

    // تعبئة قائمة المتاجر في نموذج إضافة منتج
    const sel = document.getElementById("productStoreSelect");
    sel.innerHTML = `<option value="">اختر المتجر...</option>` +
      allStores.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join("");

    const wrap = document.getElementById("storesList");
    if (!allStores.length) {
      wrap.innerHTML = `<p class="muted">لا توجد متاجر مضافة بعد.</p>`;
      return;
    }

    wrap.innerHTML = allStores.map(s => {
      const storeProds = allProducts.filter(p => p.store_id === s.id);
      return `<div class="item-card">
        <span class="item-meta">${esc(s.category)} · /${esc(s.slug)}</span>
        <strong>${esc(s.name)}</strong>
        <p class="muted">${esc(s.description || "")}</p>
        <p class="muted">عدد المنتجات: ${storeProds.length}</p>
        <button class="btn btn-danger btn-sm del-store" data-id="${s.id}">حذف المتجر</button>
      </div>`;
    }).join("");

    wrap.querySelectorAll(".del-store").forEach(btn => {
      btn.addEventListener("click", async () => {
        if (!confirm("حذف المتجر وكل منتجاته؟")) return;
        await db.from("stores").delete().eq("id", btn.dataset.id);
        loadStores();
      });
    });
  }

  document.getElementById("storeForm").addEventListener("submit", async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const { error } = await db.from("stores").insert([{
      name: String(f.get("name") || "").trim(),
      slug: String(f.get("slug") || "").trim().toLowerCase(),
      category: String(f.get("category") || "watches"),
      whatsapp: String(f.get("whatsapp") || "962789608250").trim(),
      description: String(f.get("description") || "").trim() || null
    }]);
    if (error) return alert("حدث خطأ: " + error.message);
    e.target.reset();
    loadStores();
  });

  document.getElementById("productForm").addEventListener("submit", async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const { error } = await db.from("products").insert([{
      store_id: String(f.get("store_id")),
      name: String(f.get("name") || "").trim(),
      price: Number(f.get("price") || 0),
      image_url: String(f.get("image_url") || "").trim() || null,
      description: String(f.get("description") || "").trim() || null
    }]);
    if (error) return alert("حدث خطأ: " + error.message);
    e.target.reset();
    loadStores();
  });

  init();
})();