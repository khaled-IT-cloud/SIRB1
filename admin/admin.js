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
  let allPortfolio = [];
  let editingPortfolioId = null;
  let editingStoreId = null;

  const TAB_TITLES = {
    overview: "نظرة عامة",
    requests: "طلبات المشاريع",
    portfolio: "معرض الأعمال",
    stores: "المتاجر والمنتجات",
    finance: "المالية والحصص",
    docs: "الفواتير وعروض الأسعار",
    crm: "العملاء المحتملين (CRM)",
    activity: "سجل النشاطات",
    rules: "القوانين والسياسات"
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

  async function applyRoleAccess(user) {
    try {
      const { data } = await db
        .from("user_roles")
        .select("role, is_active")
        .eq("user_id", user.id)
        .maybeSingle();

      const role = data?.role || "admin";
      const isStaff = role === "staff";

      document.querySelectorAll(".admin-only").forEach(el => {
        el.style.display = isStaff ? "none" : "";
      });
    } catch (e) {
      console.warn("Role check skipped:", e);
    }
  }

  function showApp(user) {
    loginView.hidden = true;
    appView.hidden = false;
    userEmail.textContent = user.email || "";
    applyRoleAccess(user);
    loadAllData();
  }

  function esc(str) {
    return String(str ?? "").replace(/[&<>"']/g, m => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));
  }

  // ===== سجل النشاطات (Activity Log) =====
  async function logActivity(action, entityType, entityName, details = "") {
    try {
      const { data: { session } } = await db.auth.getSession();
      await db.from("activity_log").insert([{
        user_email: session?.user?.email || "unknown",
        action,
        entity_type: entityType,
        entity_name: entityName || "",
        details
      }]);
      loadActivity();
    } catch (e) {
      console.warn("logActivity error:", e);
    }
  }

  async function loadActivity() {
    const wrap = document.getElementById("activityTable");
    if (!wrap) return;
    const { data, error } = await db
      .from("activity_log")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);
    if (error || !data?.length) {
      wrap.innerHTML = `<p class="muted">لا توجد نشاطات مسجلة بعد.</p>`;
      return;
    }
    const actionMap = { create: "إضافة", update: "تعديل", delete: "حذف" };
    wrap.innerHTML = `<table>
      <thead><tr><th>الوقت</th><th>المستخدم</th><th>العملية</th><th>القسم</th><th>التفاصيل</th></tr></thead>
      <tbody>
        ${data.map(a => `<tr>
          <td class="muted">${new Date(a.created_at).toLocaleString("ar-JO")}</td>
          <td>${esc(a.user_email)}</td>
          <td><span class="pill ${a.action === "delete" ? "pill-out" : "pill-in"}">${actionMap[a.action] || esc(a.action)}</span></td>
          <td>${esc(a.entity_type)} — <strong>${esc(a.entity_name)}</strong></td>
          <td class="muted">${esc(a.details || "—")}</td>
        </tr>`).join("")}
      </tbody>
    </table>`;
  }

  // ===== رفع الصور إلى Supabase Storage =====
  async function uploadImageToStorage(file, folder) {
    if (!file) return null;
    const ext = file.name.split(".").pop();
    const fileName = `${folder}/${Date.now()}-${Math.random().toString(36).slice(2, 8)}.${ext}`;
    const { error } = await db.storage.from("sirb-media").upload(fileName, file, {
      cacheControl: "3600",
      upsert: false
    });
    if (error) {
      alert("فشل رفع الصورة: " + error.message);
      return null;
    }
    const { data } = db.storage.from("sirb-media").getPublicUrl(fileName);
    return data.publicUrl;
  }

  // ===== تصدير CSV يدعم العربية في Excel =====
  function downloadCSV(filename, headers, rows) {
    const csvRows = [
      headers.join(","),
      ...rows.map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(","))
    ];
    const blob = new Blob(["\uFEFF" + csvRows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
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
      document.getElementById("tab-" + tab)?.classList.add("active");
      pageTitle.textContent = TAB_TITLES[tab] || "لوحة التحكم";
    });
  });

  refreshBtn.addEventListener("click", loadAllData);
  reqFilter.addEventListener("change", renderRequests);

  async function loadAllData() {
    await Promise.all([
      loadRequests(),
      loadPortfolio(),
      loadStores(),
      loadFinance(),
      loadDocs(),
      loadCRM(),
      loadActivity()
    ]);
  }

  // ===== 1. الطلبات + الملاحظات الداخلية =====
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
          <th>التفاصيل والملاحظات الداخلية</th>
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
            <td class="details-cell">
              ${esc(r.details || "—")}
              <div style="margin-top:8px;">
                <textarea class="req-note" data-id="${r.id}" rows="2" placeholder="ملاحظة داخلية للفريق..." style="width:100%;font-size:0.8rem;">${esc(r.internal_notes || "")}</textarea>
                <button class="btn btn-ghost btn-sm save-note" data-id="${r.id}" style="margin-top:4px;">حفظ الملاحظة</button>
              </div>
            </td>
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
    const wrap = document.getElementById("recentRequests");
    wrap.innerHTML = buildRequestsTable(allRequests.slice(0, 5));
    bindRequestActions(wrap);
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
        await logActivity("update", "request", sel.dataset.id, `تغيير الحالة إلى ${STATUS_LABELS[sel.value] || sel.value}`);
        loadRequests();
      });
    });
    container.querySelectorAll(".save-note").forEach(btn => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.id;
        const note = container.querySelector(`.req-note[data-id="${id}"]`)?.value || "";
        const { error } = await db.from("project_requests").update({ internal_notes: note }).eq("id", id);
        if (error) return alert("خطأ: " + error.message);
        await logActivity("update", "request", id, "تحديث الملاحظات الداخلية");
        btn.textContent = "تم الحفظ ✓";
        setTimeout(() => btn.textContent = "حفظ الملاحظة", 1500);
      });
    });
    container.querySelectorAll(".del-req").forEach(btn => {
      btn.addEventListener("click", async () => {
        if (!confirm("متأكد بدك تحذف هاد الطلب؟")) return;
        await db.from("project_requests").delete().eq("id", btn.dataset.id);
        await logActivity("delete", "request", btn.dataset.id, "حذف طلب مشروع");
        loadRequests();
      });
    });
  }

  // ===== 2. معرض الأعمال + التعديل =====
  async function loadPortfolio() {
    const { data, error } = await db
      .from("portfolio_items")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) return console.error(error);
    allPortfolio = data || [];
    document.getElementById("statPortfolio").textContent = allPortfolio.length;

    const wrap = document.getElementById("portfolioList");
    if (!allPortfolio.length) {
      wrap.innerHTML = `<p class="muted">لا توجد أعمال مضافة بعد.</p>`;
      return;
    }
    wrap.innerHTML = allPortfolio.map(item => `
      <div class="item-card">
        ${item.image_url ? `<img src="${esc(item.image_url)}" alt="${esc(item.title)}">` : ""}
        <span class="item-meta">${esc(item.category)}${item.is_featured ? " · مميز ★" : ""}</span>
        <strong>${esc(item.title)}</strong>
        <p class="muted">${esc(item.description || "")}</p>
        <div class="actions-cell">
          ${item.project_url ? `<a class="btn btn-ghost btn-sm" target="_blank" href="${esc(item.project_url)}">زيارة</a>` : ""}
          <button class="btn btn-ghost btn-sm edit-port" data-id="${item.id}">تعديل</button>
          <button class="btn btn-danger btn-sm del-port" data-id="${item.id}">حذف</button>
        </div>
      </div>
    `).join("");

    wrap.querySelectorAll(".edit-port").forEach(btn => {
      btn.addEventListener("click", () => {
        const item = allPortfolio.find(p => p.id === btn.dataset.id);
        if (!item) return;
        const form = document.getElementById("portfolioForm");
        editingPortfolioId = item.id;
        form.title.value = item.title || "";
        form.category.value = item.category || "web";
        form.project_url.value = item.project_url || "";
        form.image_url.value = item.image_url || "";
        form.description.value = item.description || "";
        form.is_featured.checked = !!item.is_featured;
        form.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });

    wrap.querySelectorAll(".del-port").forEach(btn => {
      btn.addEventListener("click", async () => {
        if (!confirm("حذف هاد العمل؟")) return;
        const item = allPortfolio.find(p => p.id === btn.dataset.id);
        await db.from("portfolio_items").delete().eq("id", btn.dataset.id);
        await logActivity("delete", "portfolio", item?.title || btn.dataset.id, "حذف عمل من البورتفوليو");
        loadPortfolio();
      });
    });
  }

  document.getElementById("portfolioForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const imgFile = document.getElementById("portfolioImgFile")?.files[0];
    let finalImageUrl = String(f.get("image_url") || "").trim() || null;
    if (imgFile) {
      finalImageUrl = await uploadImageToStorage(imgFile, "portfolio");
    }

    const payload = {
      title: String(f.get("title") || "").trim(),
      category: String(f.get("category") || "web"),
      project_url: String(f.get("project_url") || "").trim() || null,
      image_url: finalImageUrl,
      description: String(f.get("description") || "").trim() || null,
      is_featured: f.get("is_featured") === "on"
    };

    const { error } = editingPortfolioId
      ? await db.from("portfolio_items").update(payload).eq("id", editingPortfolioId)
      : await db.from("portfolio_items").insert([payload]);

    if (error) return alert("حدث خطأ: " + error.message);
    await logActivity(editingPortfolioId ? "update" : "create", "portfolio", payload.title);
    editingPortfolioId = null;
    e.target.reset();
    loadPortfolio();
  });

  // ===== 3. المتاجر والمنتجات + التعديل =====
  async function loadStores() {
    const [{ data: stores }, { data: products }] = await Promise.all([
      db.from("stores").select("*").order("created_at", { ascending: false }),
      db.from("products").select("*").order("created_at", { ascending: false })
    ]);
    allStores = stores || [];
    const allProducts = products || [];
    document.getElementById("statStores").textContent = allStores.length;

    const sel = document.getElementById("productStoreSelect");
    if (sel) {
      sel.innerHTML = `<option value="">اختر المتجر...</option>` +
        allStores.map(s => `<option value="${s.id}">${esc(s.name)}</option>`).join("");
    }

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
        <div class="actions-cell">
          <button class="btn btn-ghost btn-sm edit-store" data-id="${s.id}">تعديل</button>
          <button class="btn btn-danger btn-sm del-store" data-id="${s.id}">حذف المتجر</button>
        </div>
      </div>`;
    }).join("");

    wrap.querySelectorAll(".edit-store").forEach(btn => {
      btn.addEventListener("click", () => {
        const s = allStores.find(x => x.id === btn.dataset.id);
        if (!s) return;
        const form = document.getElementById("storeForm");
        editingStoreId = s.id;
        form.name.value = s.name || "";
        form.slug.value = s.slug || "";
        form.category.value = s.category || "watches";
        form.whatsapp.value = s.whatsapp || "962789608250";
        form.description.value = s.description || "";
        form.scrollIntoView({ behavior: "smooth", block: "center" });
      });
    });

    wrap.querySelectorAll(".del-store").forEach(btn => {
      btn.addEventListener("click", async () => {
        if (!confirm("حذف المتجر وكل منتجاته؟")) return;
        const s = allStores.find(x => x.id === btn.dataset.id);
        await db.from("stores").delete().eq("id", btn.dataset.id);
        await logActivity("delete", "store", s?.name || btn.dataset.id, "حذف متجر");
        loadStores();
      });
    });
  }

  document.getElementById("storeForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const payload = {
      name: String(f.get("name") || "").trim(),
      slug: String(f.get("slug") || "").trim().toLowerCase(),
      category: String(f.get("category") || "watches"),
      whatsapp: String(f.get("whatsapp") || "962789608250").trim(),
      description: String(f.get("description") || "").trim() || null
    };
    const { error } = editingStoreId
      ? await db.from("stores").update(payload).eq("id", editingStoreId)
      : await db.from("stores").insert([payload]);

    if (error) return alert("حدث خطأ: " + error.message);
    await logActivity(editingStoreId ? "update" : "create", "store", payload.name);
    editingStoreId = null;
    e.target.reset();
    loadStores();
  });

  document.getElementById("productForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const imgFile = document.getElementById("productImgFile")?.files[0];
    let finalImageUrl = String(f.get("image_url") || "").trim() || null;
    if (imgFile) {
      finalImageUrl = await uploadImageToStorage(imgFile, "products");
    }

    const name = String(f.get("name") || "").trim();
    const { error } = await db.from("products").insert([{
      store_id: String(f.get("store_id")),
      name,
      price: Number(f.get("price") || 0),
      image_url: finalImageUrl,
      description: String(f.get("description") || "").trim() || null
    }]);
    if (error) return alert("حدث خطأ: " + error.message);
    await logActivity("create", "product", name, `السعر: ${f.get("price")} د.أ`);
    e.target.reset();
    loadStores();
  });

  // ===== 4. المالية والحصص =====
  async function loadFinance() {
    const finInEl = document.getElementById("finIn");
    if (!finInEl) return;

    const [{ data: ledger }, { data: equity }] = await Promise.all([
      db.from("ledger_entries").select("*").order("entry_date", { ascending: false }).order("created_at", { ascending: false }),
      db.from("partners_equity").select("*").order("partner_name")
    ]);

    const entries = ledger || [];
    const totalIn = entries.filter(e => e.direction === "in").reduce((s, e) => s + Number(e.amount || 0), 0);
    const totalOut = entries.filter(e => e.direction === "out").reduce((s, e) => s + Number(e.amount || 0), 0);

    finInEl.textContent = totalIn.toFixed(2);
    document.getElementById("finOut").textContent = totalOut.toFixed(2);
    document.getElementById("finNet").textContent = (totalIn - totalOut).toFixed(2);

    const lWrap = document.getElementById("ledgerTable");
    if (!entries.length) {
      lWrap.innerHTML = `<p class="muted">لا توجد حركات مسجلة بعد.</p>`;
    } else {
      lWrap.innerHTML = `<table>
        <thead><tr><th>التاريخ</th><th>النوع</th><th>التصنيف</th><th>الطرف</th><th>المبلغ</th><th>إجراء</th></tr></thead>
        <tbody>
          ${entries.map(e => `<tr>
            <td>${esc(e.entry_date)}</td>
            <td><span class="pill ${e.direction === "in" ? "pill-in" : "pill-out"}">${e.direction === "in" ? "داخل" : "طالع"}</span></td>
            <td>${esc(e.category)}</td>
            <td>${esc(e.party_name || "—")}</td>
            <td><strong>${Number(e.amount).toFixed(2)} د.أ</strong></td>
            <td><button class="btn btn-danger btn-sm del-ledger" data-id="${e.id}">حذف</button></td>
          </tr>`).join("")}
        </tbody>
      </table>`;
      lWrap.querySelectorAll(".del-ledger").forEach(btn => {
        btn.addEventListener("click", async () => {
          if (!confirm("حذف هاي الحركة؟")) return;
          await db.from("ledger_entries").delete().eq("id", btn.dataset.id);
          await logActivity("delete", "ledger", btn.dataset.id, "حذف حركة مالية");
          loadFinance();
        });
      });
    }

    const eq = equity || [];
    const totalCap = eq.reduce((s, p) => s + Number(p.capital_contribution || 0), 0);
    const totalEffort = eq.reduce((s, p) => s + Number(p.effort_share_percent || 0), 0);
    const eWrap = document.getElementById("equityTable");
    if (!eq.length) {
      eWrap.innerHTML = `<p class="muted">أضف بيانات خالد وخليل من النموذج أعلاه.</p>`;
    } else {
      eWrap.innerHTML = `<table>
        <thead><tr><th>الشريك</th><th>رأس المال</th><th>نسبة رأس المال</th><th>حصة الجهد</th><th>الحصة النهائية</th></tr></thead>
        <tbody>
          ${eq.map(p => {
            const capRatio = totalCap > 0 ? (Number(p.capital_contribution) / totalCap) : 0;
            const eff = Number(p.effort_share_percent || 0);
            const finalShare = capRatio * (100 - totalEffort) + eff;
            return `<tr>
              <td><strong>${esc(p.partner_name)}</strong><br><span class="muted">${esc(p.role_description || "")}</span></td>
              <td>${Number(p.capital_contribution).toFixed(2)} د.أ</td>
              <td>${(capRatio * 100).toFixed(2)}%</td>
              <td>${eff.toFixed(2)}%</td>
              <td><strong style="color:var(--mint)">${finalShare.toFixed(2)}%</strong></td>
            </tr>`;
          }).join("")}
        </tbody>
      </table>`;
    }
  }

  document.getElementById("ledgerForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const category = String(f.get("category") || "").trim();
    const amount = Number(f.get("amount") || 0);
    const { error } = await db.from("ledger_entries").insert([{
      entry_date: f.get("entry_date"),
      direction: f.get("direction"),
      category,
      amount,
      party_name: String(f.get("party_name") || "").trim() || null,
      payment_method: f.get("payment_method"),
      notes: String(f.get("notes") || "").trim() || null
    }]);
    if (error) return alert("خطأ: " + error.message);
    await logActivity("create", "ledger", category, `${f.get("direction") === "in" ? "داخل" : "طالع"}: ${amount} د.أ`);
    e.target.reset();
    loadFinance();
  });

  document.getElementById("equityForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const partner = f.get("partner_name");
    const { error } = await db.from("partners_equity").upsert([{
      partner_name: partner,
      capital_contribution: Number(f.get("capital_contribution") || 0),
      effort_share_percent: Number(f.get("effort_share_percent") || 0),
      role_description: String(f.get("role_description") || "").trim() || null,
      updated_at: new Date().toISOString()
    }], { onConflict: "partner_name" });
    if (error) return alert("خطأ: " + error.message);
    await logActivity("update", "equity", partner, "تحديث حصة الشريك");
    loadFinance();
  });

  // ===== 5. الفواتير وعروض الأسعار + طباعة PDF =====
  function printDoc(type, d) {
    const isQuote = type === "quote";
    const num = isQuote ? d.quote_number : d.invoice_number;
    const w = window.open("", "_blank");
    w.document.write(`<!doctype html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><title>${esc(num)}</title>
    <style>
      body{font-family:Arial,sans-serif;padding:40px;color:#0f172a;max-width:780px;margin:auto}
      .top{display:flex;justify-content:space-between;align-items:center;border-bottom:3px solid #0f766e;padding-bottom:16px;margin-bottom:24px}
      h1{margin:0;color:#0f766e}table{width:100%;border-collapse:collapse;margin:20px 0}
      th,td{border:1px solid #cbd5e1;padding:10px;text-align:right}th{background:#f1f5f9}
      .tot{font-size:1.15rem;font-weight:bold;color:#0f766e}
    </style></head><body>
    <div class="top"><div><h1>سِرب · SIRB Digital</h1><p>Code. Content. Growth. · عمّان، الأردن</p></div>
    <div><strong>${isQuote ? "عرض سعر / Quotation" : "فاتورة / Invoice"}</strong><br>الرقم: ${esc(num)}<br>التاريخ: ${new Date(d.created_at).toLocaleDateString("ar-JO")}</div></div>
    <p><strong>العميل:</strong> ${esc(d.client_name)} &nbsp; | &nbsp; <strong>الهاتف:</strong> ${esc(d.client_phone || "—")}</p>
    <table><thead><tr><th>الخدمة</th><th>الوصف</th><th>المبلغ (د.أ)</th></tr></thead>
    <tbody>${(d.items || []).map(i => `<tr><td>${esc(i.service)}</td><td>${esc(i.desc || "")}</td><td>${Number(i.total || 0).toFixed(2)}</td></tr>`).join("")}</tbody></table>
    <p>المجموع الفرعي: ${Number(d.subtotal || 0).toFixed(2)} د.أ | الخصم: ${Number(d.discount || 0).toFixed(2)} د.أ</p>
    <p class="tot">المجموع الكلي: ${Number(d.total || 0).toFixed(2)} د.أ</p>
    <p>${isQuote ? "الدفعة المقدمة" : "المدفوع"}: ${Number(isQuote ? d.deposit_amount : d.paid_amount || 0).toFixed(2)} د.أ | المتبقي: ${(Number(d.total || 0) - Number(isQuote ? d.deposit_amount : d.paid_amount || 0)).toFixed(2)} د.أ</p>
    <script>window.print();</script></body></html>`);
    w.document.close();
  }

  async function loadDocs() {
    const qWrap = document.getElementById("quotesTable");
    const iWrap = document.getElementById("invoicesTable");
    if (!qWrap || !iWrap) return;

    const [{ data: quotes }, { data: invoices }] = await Promise.all([
      db.from("quotes").select("*").order("created_at", { ascending: false }),
      db.from("invoices").select("*").order("created_at", { ascending: false })
    ]);
    const qs = quotes || [];
    const invs = invoices || [];

    qWrap.innerHTML = qs.length ? `<table><thead><tr><th>الرقم</th><th>العميل</th><th>الإجمالي</th><th>إجراء</th></tr></thead><tbody>${qs.map(q => `<tr><td>${esc(q.quote_number)}</td><td>${esc(q.client_name)}</td><td>${Number(q.total).toFixed(2)} د.أ</td><td><button class="btn btn-ghost btn-sm print-q" data-id="${q.id}">طباعة / PDF</button></td></tr>`).join("")}</tbody></table>` : `<p class="muted">لا توجد عروض أسعار.</p>`;
    iWrap.innerHTML = invs.length ? `<table><thead><tr><th>الرقم</th><th>العميل</th><th>الإجمالي</th><th>إجراء</th></tr></thead><tbody>${invs.map(i => `<tr><td>${esc(i.invoice_number)}</td><td>${esc(i.client_name)}</td><td>${Number(i.total).toFixed(2)} د.أ</td><td><button class="btn btn-ghost btn-sm print-i" data-id="${i.id}">طباعة / PDF</button></td></tr>`).join("")}</tbody></table>` : `<p class="muted">لا توجد فواتير.</p>`;

    qWrap.querySelectorAll(".print-q").forEach(b => b.addEventListener("click", () => printDoc("quote", qs.find(x => x.id === b.dataset.id))));
    iWrap.querySelectorAll(".print-i").forEach(b => b.addEventListener("click", () => printDoc("invoice", invs.find(x => x.id === b.dataset.id))));
  }

  document.getElementById("docForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const type = f.get("doc_type");
    const subtotal = Number(f.get("amount") || 0);
    const discount = Number(f.get("discount") || 0);
    const total = Math.max(0, subtotal - discount);
    const depOrPaid = Number(f.get("deposit_or_paid") || 0);
    const num = (type === "quote" ? "Q-" : "INV-") + Date.now().toString().slice(-6);
    const items = [{ service: String(f.get("service_name") || ""), desc: String(f.get("service_desc") || ""), qty: 1, unit_price: subtotal, total: subtotal }];

    const payload = type === "quote"
      ? { quote_number: num, client_name: f.get("client_name"), client_phone: f.get("client_phone"), items, subtotal, discount, total, deposit_amount: depOrPaid, valid_until: f.get("due_date") || null }
      : { invoice_number: num, client_name: f.get("client_name"), client_phone: f.get("client_phone"), items, subtotal, discount, total, paid_amount: depOrPaid, due_date: f.get("due_date") || null };

    const { error } = await db.from(type === "quote" ? "quotes" : "invoices").insert([payload]);
    if (error) return alert("خطأ: " + error.message);
    await logActivity("create", "doc", num, `${type === "quote" ? "عرض سعر" : "فاتورة"} بقيمة ${total} د.أ`);
    e.target.reset();
    loadDocs();
  });

  // ===== 6. الـ CRM =====
  async function loadCRM() {
    const wrap = document.getElementById("crmTable");
    if (!wrap) return;

    const { data } = await db.from("crm_prospects").select("*").order("created_at", { ascending: false });
    const rows = data || [];
    if (!rows.length) {
      wrap.innerHTML = `<p class="muted">لا يوجد عملاء محتملون مسجلون بعد.</p>`;
      return;
    }
    wrap.innerHTML = `<table>
      <thead><tr><th>المحل</th><th>التصنيف والمنطقة</th><th>الحالة</th><th>إجراءات</th></tr></thead>
      <tbody>${rows.map(r => {
        const p = String(r.phone || "").replace(/\D/g, "");
        const wa = p.startsWith("0") ? "962" + p.slice(1) : p;
        return `<tr>
          <td><strong>${esc(r.business_name)}</strong><br><span class="muted">${esc(r.phone || "")}</span></td>
          <td>${esc(r.category || "—")} · ${esc(r.location || "—")}</td>
          <td><select class="crm-status" data-id="${r.id}">
            ${[["new","جديد"],["contacted","تم التواصل"],["replied","رد"],["meeting","اجتماع"],["quoted","عرض سعر"],["won","زبون"],["rejected","رفض"]].map(([k,v]) => `<option value="${k}" ${r.status===k?"selected":""}>${v}</option>`).join("")}
          </select></td>
          <td class="actions-cell">
            ${wa ? `<a class="btn btn-primary btn-sm" target="_blank" href="https://wa.me/${wa}">واتساب</a>` : ""}
            <button class="btn btn-danger btn-sm del-crm" data-id="${r.id}">حذف</button>
          </td>
        </tr>`;
      }).join("")}</tbody>
    </table>`;
    wrap.querySelectorAll(".crm-status").forEach(s => s.addEventListener("change", async () => {
      await db.from("crm_prospects").update({ status: s.value }).eq("id", s.dataset.id);
      await logActivity("update", "crm", s.dataset.id, `تغيير حالة العميل إلى ${s.value}`);
    }));
    wrap.querySelectorAll(".del-crm").forEach(b => b.addEventListener("click", async () => {
      if (!confirm("حذف المحل؟")) return;
      await db.from("crm_prospects").delete().eq("id", b.dataset.id);
      await logActivity("delete", "crm", b.dataset.id, "حذف عميل محتمل");
      loadCRM();
    }));
  }

  document.getElementById("crmForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const name = String(f.get("business_name") || "").trim();
    const { error } = await db.from("crm_prospects").insert([{
      business_name: name,
      category: String(f.get("category") || "").trim() || null,
      phone: String(f.get("phone") || "").trim() || null,
      location: String(f.get("location") || "").trim() || null,
      weakness: String(f.get("weakness") || "").trim() || null,
      proposed_offer: String(f.get("proposed_offer") || "").trim() || null,
      next_followup_date: f.get("next_followup_date") || null,
      status: f.get("status") || "new"
    }]);
    if (error) return alert("خطأ: " + error.message);
    await logActivity("create", "crm", name, "إضافة عميل محتمل");
    e.target.reset();
    loadCRM();
  });

  // ===== 7. أزرار تصدير Excel (CSV) =====
  document.getElementById("exportLedgerBtn")?.addEventListener("click", async () => {
    const { data, error } = await db
      .from("ledger_entries")
      .select("*")
      .order("entry_date", { ascending: false });
    if (error || !data?.length) return alert("لا توجد بيانات للتصدير.");
    downloadCSV(
      `sirb-ledger-${new Date().toISOString().slice(0, 10)}.csv`,
      ["التاريخ", "النوع", "التصنيف", "الطرف", "المبلغ (د.أ)", "طريقة الدفع", "ملاحظات"],
      data.map(e => [
        e.entry_date,
        e.direction === "in" ? "داخل" : "طالع",
        e.category,
        e.party_name || "",
        e.amount,
        e.payment_method || "",
        e.notes || ""
      ])
    );
  });

  document.getElementById("exportCrmBtn")?.addEventListener("click", async () => {
    const { data, error } = await db
      .from("crm_prospects")
      .select("*")
      .order("created_at", { ascending: false });
    if (error || !data?.length) return alert("لا توجد بيانات للتصدير.");
    downloadCSV(
      `sirb-crm-${new Date().toISOString().slice(0, 10)}.csv`,
      ["اسم المحل", "التصنيف", "المنطقة", "الهاتف", "نقطة الضعف", "العرض المقترح", "الحالة", "موعد المتابعة"],
      data.map(r => [
        r.business_name,
        r.category || "",
        r.location || "",
        r.phone || "",
        r.weakness || "",
        r.proposed_offer || "",
        r.status,
        r.next_followup_date || ""
      ])
    );
  });

  init();
})();
// إظهار / إخفاء كلمة المرور
  const togglePassBtn = document.getElementById("togglePassBtn");
  const loginPassInput = document.getElementById("loginPass");
  const eyeOpen = document.getElementById("eyeOpen");
  const eyeClosed = document.getElementById("eyeClosed");

  togglePassBtn?.addEventListener("click", () => {
    const isPassword = loginPassInput.type === "password";
    loginPassInput.type = isPassword ? "text" : "password";
    eyeOpen.hidden = isPassword;
    eyeClosed.hidden = !isPassword;
  });
