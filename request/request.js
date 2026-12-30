(function () {
  const doc = document.documentElement;
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const fine = matchMedia("(hover:hover) and (pointer:fine)").matches;
  doc.classList.replace("no-js", "js");

  const topbar = document.querySelector(".topbar");
  const syncTopbar = () => topbar && topbar.classList.toggle("scrolled", scrollY > 10);
  syncTopbar();
  addEventListener("scroll", syncTopbar, { passive: true });

  const reveals = Array.from(document.querySelectorAll(".reveal"));
  if (reduce || !("IntersectionObserver" in window)) {
    reveals.forEach(el => el.classList.add("in"));
  } else {
    const io = new IntersectionObserver(entries => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        entry.target.classList.add("in");
        io.unobserve(entry.target);
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -8% 0px" });
    reveals.forEach(el => io.observe(el));
  }

  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener("click", e => {
      const target = document.querySelector(link.getAttribute("href"));
      if (!target) return;
      e.preventDefault();
      target.scrollIntoView({ behavior: reduce ? "auto" : "smooth", block: "start" });
      history.replaceState(null, "", link.getAttribute("href"));
    });
  });

  if (fine && !reduce) {
    document.querySelectorAll(".magnetic").forEach(button => {
      button.addEventListener("pointermove", e => {
        const rect = button.getBoundingClientRect();
        const x = (e.clientX - rect.left - rect.width / 2) * 0.16;
        const y = (e.clientY - rect.top - rect.height / 2) * 0.22;
        button.style.transform = `translate(${x}px, ${y}px)`;
      });
      button.addEventListener("pointerleave", () => { button.style.transform = ""; });
    });
  }

  const form = document.getElementById("projectForm");
  if (!form) return;
  const output = form.querySelector(".form-msg");
  const submit = form.querySelector('button[type="submit"]');
  const done = form.querySelector(".done");
  const waFollow = document.getElementById("waFollow");

  form.addEventListener("submit", async e => {
    e.preventDefault();
    if (submit.disabled) return;
    output.textContent = "";
    output.classList.remove("err");

    const data = new FormData(form);
    const name = String(data.get("name") || "").trim();
    const business = String(data.get("business") || "").trim();
    const phone = String(data.get("phone") || "").trim();
    const timeline = String(data.get("timeline") || "").trim();
    const services = data.getAll("services");
    const budget = String(data.get("budget") || "").trim();
    const rawDetails = String(data.get("details") || "").trim();
    const website = String(data.get("website") || "").trim();

    if (!name || !phone || !services.length) {
      output.textContent = "عبّي الاسم، رقم الهاتف، واختر خدمة واحدة على الأقل.";
      output.classList.add("err");
      return;
    }

    // دمج الحقول الإضافية في نص منسق داخل عمود details
    const extraParts = [];
    if (business) extraParts.push(`اسم المشروع/الشركة: ${business}`);
    if (timeline) extraParts.push(`الوقت المتوقع: ${timeline}`);
    if (website) extraParts.push(`الموقع الإلكتروني: ${website}`);
    if (rawDetails) extraParts.push(`التفاصيل:\n${rawDetails}`);
    const fullDetails = extraParts.join("\n");

    const row = {
      client_name: name,
      phone: phone,
      service_type: services.join("، "),
      budget: budget || null,
      details: fullDetails || null,
      status: "new"
    };

    submit.disabled = true;
    submit.classList.add("busy");
    output.textContent = "جاري إرسال الطلب...";

    try {
      if (!window.sirbDB) {
        throw new Error("Supabase client not initialized");
      }

      const { error } = await window.sirbDB
        .from("project_requests")
        .insert([row]);

      if (error) {
        console.error("Supabase Insert Error:", error);
        output.textContent = "ما قدرنا نبعت الطلب. جرّب مرة ثانية.";
        output.classList.add("err");
        return;
      }

      form.classList.add("sent");
      done.hidden = false;
      const text = encodeURIComponent(`هلا، أنا ${name}، قدمت طلب مشروع جديد (${row.service_type}).`);
      waFollow.href = "https://wa.me/962789608250?text=" + text;
      waFollow.hidden = false;
      done.scrollIntoView({ behavior: "smooth", block: "center" });
    } catch (err) {
      console.error(err);
      output.textContent = "صار خطأ بالاتصال. جرّب مرة ثانية.";
      output.classList.add("err");
    } finally {
      submit.disabled = false;
      submit.classList.remove("busy");
    }
  });
})();