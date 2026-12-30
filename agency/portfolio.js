(function () {
  const grid = document.getElementById("portfolioGrid");
  if (!grid) return;

  const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;"
  }[c]));
  const safeHref = s => {
    const v = String(s || "").trim();
    return /^https?:\/\//i.test(v) ? v : "";
  };

  const CATEGORY_LABELS = {
    web: "موقع / تطبيق ويب",
    store: "متجر إلكتروني",
    social: "سوشال ميديا وريلز",
    branding: "هوية بصرية"
  };

  function render(projects) {
    if (!projects.length) {
      grid.innerHTML = '<p class="empty">أعمالنا قريباً.</p>';
      return;
    }
    grid.innerHTML = projects.map((p, index) => {
      const desktop = p.desktop_image || "";
      const mobile = p.mobile_image || "";
      const media = desktop
        ? `<div class="media media-dm tilt-soft">
             <figure class="browser"><div class="bar"><i></i><i></i><i></i></div><img src="${esc(desktop)}" alt="${esc(p.title_ar)}" loading="lazy" decoding="async"></figure>
             ${mobile ? `<figure class="phone"><img src="${esc(mobile)}" alt="${esc(p.title_ar)} على الموبايل" loading="lazy" decoding="async"></figure>` : ""}
           </div>`
        : mobile
          ? `<div class="media media-pp tilt-soft"><figure class="phone"><img src="${esc(mobile)}" alt="${esc(p.title_ar)}" loading="lazy" decoding="async"></figure></div>`
          : '<div class="media media-dm tilt-soft"></div>';
      const projectUrl = safeHref(p.project_url);
      const instagramUrl = safeHref(p.instagram_url);
      const links = [
        projectUrl ? `<a class="btn btn-solid magnetic" href="${esc(projectUrl)}" target="_blank" rel="noopener">زيارة الموقع <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></a>` : "",
        instagramUrl ? `<a class="btn btn-ghost magnetic" href="${esc(instagramUrl)}" target="_blank" rel="noopener">إنستغرام <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5"/></svg></a>` : ""
      ].join("");
      const tags = Array.isArray(p.tags) ? p.tags.map(t => `<li>${esc(t)}</li>`).join("") : "";
      return `<article class="project reveal in">
        <div class="project-media">${media}</div>
        <div class="project-body">
          <span class="pnum">${String(index + 1).padStart(2, "0")}</span>
          <h3>${esc(p.title_ar)}</h3>
          <p class="ptype">${esc(p.project_type_ar)}</p>
          <p>${esc(p.description_ar)}</p>
          ${tags ? `<ul class="tags">${tags}</ul>` : ""}
          ${links ? `<div class="plinks">${links}</div>` : ""}
        </div>
      </article>`;
    }).join("");
  }

  async function loadPortfolio() {
    if (!window.sirbDB) return;
    try {
      const { data, error } = await window.sirbDB
        .from("portfolio_items")
        .select("*")
        .order("is_featured", { ascending: false })
        .order("created_at", { ascending: false });

      if (error || !Array.isArray(data)) return;

      const mapped = data.map(item => ({
        title_ar: item.title || "",
        project_type_ar: CATEGORY_LABELS[item.category] || item.category || "",
        description_ar: item.description || "",
        desktop_image: item.image_url || "",
        mobile_image: "",
        project_url: item.project_url || "",
        instagram_url: "",
        tags: item.is_featured ? ["مميز"] : []
      }));

      render(mapped);
    } catch (err) {
      console.error("Portfolio load error:", err);
    }
  }

  loadPortfolio();
})();