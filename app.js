(() => {
  const settings = window.SCHOOL_SETTINGS || {};
  document.querySelectorAll("[data-school-name]").forEach(el => el.textContent = settings.name || "Your School Name");
  const map = {
    "[data-tagline]": settings.tagline,
    "[data-eyebrow]": settings.eyebrow,
    "[data-headline]": settings.headline,
    "[data-description]": settings.description
  };
  Object.entries(map).forEach(([selector, value]) => {
    const el = document.querySelector(selector);
    if (el && value) el.textContent = value;
  });

  const notice = document.getElementById("notice");
  const menu = document.getElementById("mobileNav");
  document.getElementById("menuButton")?.addEventListener("click", () => {
    menu.classList.toggle("open");
  });

  document.querySelectorAll(".login-card").forEach(card => {
    card.addEventListener("click", event => {
      event.preventDefault();
      const role = card.dataset.login;
      notice.textContent = `${role[0].toUpperCase() + role.slice(1)} portal will be connected after secure Supabase login setup.`;
      notice.classList.add("show");
      window.setTimeout(() => notice.classList.remove("show"), 3200);
    });
  });

  const contact = document.querySelector(".contact-pill");
  if (contact && settings.phone) contact.href = `tel:${settings.phone}`;
})();

// Connect website to Supabase
(() => {
  const config = window.SUPABASE_CONFIG;

  if (!window.supabase || !config?.url || !config?.anonKey) {
    console.error("Supabase configuration missing.");
    return;
  }

  window.schoolSupabase = window.supabase.createClient(
    config.url,
    config.anonKey
  );

  console.log("Supabase connected successfully!");
})();

