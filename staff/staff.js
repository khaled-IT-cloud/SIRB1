(function () {
  const db = window.sirbDB;
  if (!db) {
    alert("تعذر الاتصال بـ Supabase.");
    return;
  }

  const loginView = document.getElementById("staffLoginView");
  const appView = document.getElementById("staffAppView");
  const loginForm = document.getElementById("staffLoginForm");
  const loginMsg = document.getElementById("sLoginMsg");
  const userEmailEl = document.getElementById("staffUserEmail");
  const logoutBtn = document.getElementById("staffLogoutBtn");
  const refreshBtn = document.getElementById("staffRefreshBtn");
  const deptFilter = document.getElementById("deptFilter");
  const pageTitle = document.getElementById("staffPageTitle");

  let allTasks = [];
  let currentUser = null;

  const DEPT_LABELS = {
    social: "السوشيال ميديا",
    stores: "متاجر سرب",
    video: "تصوير الفيديوهات",
    general: "عام"
  };

  const STATUS_LABELS = {
    pending: "قيد الانتظار",
    in_progress: "قيد التنفيذ",
    review: "للمراجعة",
    done: "مكتمل"
  };

  const PRIORITY_LABELS = {
    high: "عالية",
    normal: "عادية",
    low: "منخفضة"
  };

  function esc(str) {
    return String(str ?? "").replace(/[&<>"']/g, m => ({
      "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
    }[m]));
  }

  function showLogin() {
    loginView.hidden = false;
    appView.hidden = true;
  }

  function showApp(user) {
    currentUser = user;
    loginView.hidden = true;
    appView.hidden = false;
    userEmailEl.textContent = user.email || "";
    loadTasks();
  }

  async function init() {
    const { data: { session } } = await db.auth.getSession();
    if (session?.user) showApp(session.user);
    else showLogin();
  }

  db.auth.onAuthStateChange((_ev, session) => {
    if (session?.user) showApp(session.user);
    else showLogin();
  });

  loginForm.addEventListener("submit", async e => {
    e.preventDefault();
    loginMsg.hidden = true;
    const email = document.getElementById("sEmail").value.trim();
    const password = document.getElementById("sPass").value;
    const btn = document.getElementById("sLoginBtn");
    btn.disabled = true;
    btn.textContent = "جاري الدخول...";

    const { error } = await db.auth.signInWithPassword({ email, password });
    btn.disabled = false;
    btn.textContent = "دخول لبوابة الموظفين";
    if (error) {
      loginMsg.textContent = "بيانات الدخول غير صحيحة.";
      loginMsg.hidden = false;
    }
  });

  logoutBtn.addEventListener("click", () => db.auth.signOut());
  refreshBtn.addEventListener("click", loadTasks);
  deptFilter.addEventListener("change", renderTasks);

  document.querySelectorAll(".nav-item").forEach(btn => {
    btn.addEventListener("click", () => {
      const tab = btn.dataset.tab;
      document.querySelectorAll(".nav-item").forEach(b => b.classList.remove("active"));
      document.querySelectorAll(".tab-panel").forEach(p => p.classList.remove("active"));
      btn.classList.add("active");
      document.getElementById("tab-" + tab)?.classList.add("active");
      pageTitle.textContent = btn.textContent.replace(/\d+/g, "").trim();
    });
  });

  async function loadTasks() {
    const { data, error } = await db
      .from("staff_tasks")
      .select("*")
      .order("created_at", { ascending: false });
    if (error) return console.error(error);
    allTasks = data || [];

    const pending = allTasks.filter(t => t.status === "pending").length;
    document.getElementById("stPending").textContent = pending;
    document.getElementById("pendingBadge").textContent = pending;
    document.getElementById("stInProg").textContent = allTasks.filter(t => t.status === "in_progress").length;
    document.getElementById("stReview").textContent = allTasks.filter(t => t.status === "review").length;
    document.getElementById("stDone").textContent = allTasks.filter(t => t.status === "done").length;

    renderTasks();
  }

  function renderTasks() {
    const wrap = document.getElementById("staffTasksTable");
    const filter = deptFilter.value;
    const rows = filter === "all" ? allTasks : allTasks.filter(t => t.department === filter);

    if (!rows.length) {
      wrap.innerHTML = `<p class="muted">لا توجد مهام في هذا القسم حالياً.</p>`;
      return;
    }

    wrap.innerHTML = `<table>
      <thead>
        <tr>
          <th>المهمة والقسم</th>
          <th>التفاصيل والتسليم</th>
          <th>الأولوية والموعد</th>
          <th>الحالة</th>
        </tr>
      </thead>
      <tbody>
        ${rows.map(t => `<tr>
          <td>
            <strong>${esc(t.title)}</strong><br>
            <span class="pill pill-in">${DEPT_LABELS[t.department] || esc(t.department)}</span>
            ${t.client_or_store ? `<br><span class="muted">${esc(t.client_or_store)}</span>` : ""}
          </td>
          <td class="details-cell">
            ${esc(t.details || "—")}
            <div style="margin-top:8px;">
              <input class="task-url" data-id="${t.id}" placeholder="رابط التسليم (فيديو / تصميم / منشور)" value="${esc(t.submission_url || "")}" style="width:100%;font-size:0.8rem;margin-bottom:4px;">
              <textarea class="task-note" data-id="${t.id}" rows="2" placeholder="ملاحظة الموظف..." style="width:100%;font-size:0.8rem;">${esc(t.staff_notes || "")}</textarea>
              <button class="btn btn-ghost btn-sm save-task-btn" data-id="${t.id}" style="margin-top:4px;">حفظ التسليم</button>
            </div>
          </td>
          <td>
            <span>${PRIORITY_LABELS[t.priority] || "عادية"}</span><br>
            <span class="muted">${t.due_date ? esc(t.due_date) : "بدون موعد"}</span>
          </td>
          <td>
            <select class="task-status" data-id="${t.id}">
              ${Object.entries(STATUS_LABELS).map(([k, v]) =>
                `<option value="${k}" ${t.status === k ? "selected" : ""}>${v}</option>`
              ).join("")}
            </select>
          </td>
        </tr>`).join("")}
      </tbody>
    </table>`;

    wrap.querySelectorAll(".task-status").forEach(sel => {
      sel.addEventListener("change", async () => {
        await db.from("staff_tasks").update({ status: sel.value }).eq("id", sel.dataset.id);
        loadTasks();
      });
    });

    wrap.querySelectorAll(".save-task-btn").forEach(btn => {
      btn.addEventListener("click", async () => {
        const id = btn.dataset.id;
        const submission_url = wrap.querySelector(`.task-url[data-id="${id}"]`)?.value.trim() || null;
        const staff_notes = wrap.querySelector(`.task-note[data-id="${id}"]`)?.value.trim() || null;
        const { error } = await db.from("staff_tasks").update({ submission_url, staff_notes }).eq("id", id);
        if (error) return alert("خطأ: " + error.message);
        btn.textContent = "تم الحفظ ✓";
        setTimeout(() => btn.textContent = "حفظ التسليم", 1500);
      });
    });
  }

  document.getElementById("staffTaskForm")?.addEventListener("submit", async e => {
    e.preventDefault();
    const f = new FormData(e.target);
    const { error } = await db.from("staff_tasks").insert([{
      title: String(f.get("title") || "").trim(),
      department: f.get("department"),
      client_or_store: String(f.get("client_or_store") || "").trim() || null,
      assigned_to_email: String(f.get("assigned_to_email") || "").trim() || null,
      due_date: f.get("due_date") || null,
      priority: f.get("priority") || "normal",
      details: String(f.get("details") || "").trim() || null
    }]);
    if (error) return alert("خطأ: " + error.message);
    e.target.reset();
    alert("تمت إضافة المهمة بنجاح!");
    loadTasks();
  });

  init();
})();