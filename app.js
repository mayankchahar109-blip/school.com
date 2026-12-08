(() => {
  "use strict";

  // ==========================================
  // 1. SCHOOL SETTINGS
  // ==========================================

  let settings = window.SCHOOL_SETTINGS || {};
  let SCHOOL_NAME = settings.name || "Your School Name";

  function applySchoolSettings() {
    SCHOOL_NAME = settings.name || "Your School Name";

    document.querySelectorAll("[data-school-name]").forEach(el => {
      el.textContent = SCHOOL_NAME;
    });

    const textMap = {
      "[data-tagline]": settings.tagline,
      "[data-eyebrow]": settings.eyebrow,
      "[data-headline]": settings.headline,
      "[data-description]": settings.description,
      "[data-school-address]": settings.address,
      "[data-school-contact]": settings.contact,
      "[data-school-principal]": settings.principal
    };

    Object.entries(textMap).forEach(([selector, value]) => {
      if (value == null) return;
      document.querySelectorAll(selector).forEach(el => {
        el.textContent = value;
      });
    });

    document.querySelectorAll("[data-school-logo]").forEach(el => {
      if (settings.logoUrl) {
        el.src = settings.logoUrl;
        el.hidden = false;
      }
    });

    document.title = SCHOOL_NAME;
    document.documentElement.style.setProperty(
      "--school-primary-color",
      settings.primaryColor || "#a94e70"
    );
  }

  applySchoolSettings();

  // ==========================================
  // 2. MOBILE MENU
  // ==========================================

  document.getElementById("menuButton")?.addEventListener("click", () => {
    document.getElementById("mobileNav")?.classList.toggle("open");
  });

  // ==========================================
  // 3. SUPABASE CONNECTION
  // ==========================================

  const config = window.SUPABASE_CONFIG || {};

  if (!window.supabase || !config.url || !config.anonKey) {
    console.error("Supabase configuration missing.");
    return;
  }

  const db = window.supabase.createClient(config.url, config.anonKey);
  window.schoolSupabase = db;

  let currentProfile = null;
  let dashboard = null;
  let activeWorkArea = null;

  // ==========================================
  // 4. HELPERS
  // ==========================================

  const $ = (selector, root = document) => root.querySelector(selector);

  const escapeHTML = value =>
    String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);

  function notify(message, type = "info") {
    let box = document.getElementById("schoolNotification");

    if (!box) {
      box = document.createElement("div");
      box.id = "schoolNotification";
      box.style.cssText = `
        position:fixed;right:20px;bottom:20px;z-index:999999;
        max-width:360px;padding:14px 18px;border-radius:12px;
        color:white;font-size:14px;box-shadow:0 8px 30px #0002;
      `;
      document.body.appendChild(box);
    }

    box.style.background =
      type === "error" ? "#b42318" :
      type === "success" ? "#16803c" : "#333";

    box.textContent = message;
    box.hidden = false;

    clearTimeout(box._timer);
    box._timer = setTimeout(() => {
      box.hidden = true;
    }, 3500);
  }

  function showError(error) {
    console.error(error);
    notify(error?.message || "Kuch galat ho gaya.", "error");
  }

  function isSuperAdmin() {
    return currentProfile?.role === "super_admin";
  }

  function isSchoolAdmin() {
    return ["super_admin", "principal", "admin"].includes(
      currentProfile?.role
    );
  }

  function makeField(label, name, value = "", type = "text", placeholder = "") {
    return `
      <label class="sd-field">
        <span>${escapeHTML(label)}</span>
        <input
          type="${escapeHTML(type)}"
          name="${escapeHTML(name)}"
          value="${escapeHTML(value)}"
          placeholder="${escapeHTML(placeholder)}"
        >
      </label>
    `;
  }

  function setWork(html) {
    if (!activeWorkArea) return null;
    activeWorkArea.innerHTML = html;
    return activeWorkArea;
  }

  function setLoading(element, message = "Loading...") {
    if (element) {
      element.innerHTML = `<div class="sd-empty">${escapeHTML(message)}</div>`;
    }
  }

  // ==========================================
  // 5. LOAD SCHOOL SETTINGS FROM SUPABASE
  // ==========================================

  async function loadPublicSchoolSettings() {
    const { data, error } = await db
      .from("school_settings")
      .select(`
        school_name,
        address,
        principal,
        contact,
        academic_session,
        tagline,
        eyebrow,
        headline,
        description,
        logo_url,
        primary_color
      `)
      .eq("id", 1)
      .maybeSingle();

    if (error) {
      console.warn("School settings load failed:", error.message);
      applySchoolSettings();
      return;
    }

    if (data) {
      settings = {
        ...settings,
        name: data.school_name || settings.name,
        address: data.address || "",
        principal: data.principal || "",
        contact: data.contact || "",
        academicSession: data.academic_session || "",
        tagline: data.tagline || settings.tagline,
        eyebrow: data.eyebrow || settings.eyebrow,
        headline: data.headline || settings.headline,
        description: data.description || settings.description,
        logoUrl: data.logo_url || "",
        primaryColor: data.primary_color || "#a94e70"
      };
    }

    applySchoolSettings();
  }

  // ==========================================
  // 6. LOGIN DESIGN
  // ==========================================

  const style = document.createElement("style");

  style.textContent = `
    .sd-overlay {
      position:fixed;inset:0;background:#0008;z-index:99990;
      display:flex;align-items:center;justify-content:center;
      padding:16px;overflow:auto;
    }
    .sd-modal {
      width:min(440px,100%);background:white;border-radius:20px;
      padding:26px;box-shadow:0 20px 60px #0003;
      max-height:92vh;overflow:auto;
    }
    .sd-modal h2 {margin:0 0 8px;color:#29232a}
    .sd-modal p {color:#706a70;line-height:1.5}
    .sd-field {display:block;margin:14px 0}
    .sd-field span {display:block;font-size:13px;font-weight:700;margin-bottom:7px}
    .sd-field input,.sd-field select,.sd-field textarea {
      width:100%;box-sizing:border-box;padding:12px 13px;
      border:1px solid #ddd;border-radius:10px;font:inherit;
      background:white;color:#222;
    }
    .sd-btn {
      border:0;border-radius:10px;padding:12px 16px;
      background:var(--school-primary-color,#a94e70);
      color:white;font-weight:700;cursor:pointer;
    }
    .sd-btn:disabled {opacity:.6;cursor:not-allowed}
    .sd-btn-light {background:#f5edf1;color:#713b53}
    .sd-close {
      float:right;border:0;background:#f5f1f3;border-radius:50%;
      width:34px;height:34px;cursor:pointer;font-size:20px;
    }
    .sd-dashboard {
      position:fixed;inset:0;background:#f7f5f7;z-index:99980;
      display:flex;overflow:hidden;color:#29232a;
      font-family:Arial,sans-serif;
    }
    .sd-sidebar {
      width:255px;background:#fff;border-right:1px solid #eee;
      padding:22px 14px;overflow:auto;flex-shrink:0;
    }
    .sd-brand {font-size:19px;font-weight:800;margin:0 8px 22px}
    .sd-user {padding:12px;background:#f8f1f5;border-radius:12px;margin-bottom:18px}
    .sd-user strong {display:block}
    .sd-user small {color:#777}
    .sd-menu {
      display:block;width:100%;text-align:left;padding:12px;
      border:0;background:transparent;border-radius:9px;
      margin:3px 0;cursor:pointer;color:#504850;font-size:14px;
    }
    .sd-menu:hover,.sd-menu.active {
      background:#f7eaf0;color:var(--school-primary-color,#9d5275);
      font-weight:700;
    }
    .sd-main {flex:1;min-width:0;display:flex;flex-direction:column}
    .sd-topbar {
      background:white;padding:16px 22px;border-bottom:1px solid #eee;
      display:flex;justify-content:space-between;align-items:center;gap:12px;
    }
    .sd-topbar h2 {font-size:18px;margin:0}
    .sd-content {padding:22px;overflow:auto;flex:1}
    .sd-card {
      background:white;border:1px solid #eee;border-radius:15px;
      padding:18px;margin-bottom:16px;
    }
    .sd-grid {
      display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));
      gap:14px;margin-bottom:18px;
    }
    .sd-stat {
      background:white;border:1px solid #eee;border-radius:14px;padding:18px;
    }
    .sd-stat strong {display:block;font-size:27px;margin-top:8px}
    .sd-stat span {color:#777;font-size:13px}
    .sd-table-wrap {overflow:auto}
    .sd-table {width:100%;border-collapse:collapse;min-width:600px}
    .sd-table th,.sd-table td {
      text-align:left;padding:11px;border-bottom:1px solid #eee;font-size:13px;
    }
    .sd-table th {background:#faf7f9}
    .sd-empty {padding:25px;text-align:center;color:#777}
    .sd-actions {display:flex;gap:8px;flex-wrap:wrap;margin-top:12px}
    .sd-danger {background:#b42318}
    .sd-mobile-menu {display:none}
    @media(max-width:760px) {
      .sd-sidebar {width:210px}
      .sd-content {padding:14px}
    }
    @media(max-width:560px) {
      .sd-dashboard {display:block;overflow:auto}
      .sd-sidebar {width:auto;display:none;border:0;padding:12px}
      .sd-sidebar.sd-sidebar-open {display:block}
      .sd-main {min-height:100vh}
      .sd-topbar {padding:13px}
      .sd-mobile-menu {display:inline-block}
      .sd-content {overflow:visible}
      .sd-modal {padding:20px}
    }
  `;

  document.head.appendChild(style);

  // ==========================================
  // 7. LOGIN MODAL
  // ==========================================

  function closeLogin() {
    document.getElementById("schoolLoginOverlay")?.remove();
  }

  function openLogin(role) {
    const titles = {
      parents: "Parent Login",
      teacher: "Teacher Login",
      admin: "Admin Login",
      super_admin: "Super Admin Login"
    };

    const isSA = role === "super_admin";
    const isParent = role === "parents";

    const overlay = document.createElement("div");
    overlay.className = "sd-overlay";
    overlay.id = "schoolLoginOverlay";

    overlay.innerHTML = `
      <div class="sd-modal">
        <button class="sd-close" type="button" id="sdLoginClose">×</button>
        <h2>${escapeHTML(titles[role] || "Login")}</h2>
        <p>${isSA ? "Email aur password se login karein." :
          isParent ? "Mobile number aur PIN se login karein." :
          "Mobile number aur password se login karein."}</p>

        <form id="sdLoginForm">
          ${isSA
            ? makeField("Email Address", "email", "", "email", "Email")
            : makeField("Mobile Number", "phone", "", "tel", "10 digit mobile number")}

          ${makeField(
            isParent ? "PIN" : "Password",
            "password",
            "",
            "password",
            isParent ? "Apna PIN daalein" : "Password"
          )}

          <button class="sd-btn" type="submit" style="width:100%;margin-top:12px">
            Login
          </button>
        </form>
      </div>
    `;

    document.body.appendChild(overlay);

    $("#sdLoginClose", overlay).addEventListener("click", closeLogin);

    overlay.addEventListener("click", event => {
      if (event.target === overlay) closeLogin();
    });

    $("#sdLoginForm", overlay).addEventListener("submit", async event => {
      event.preventDefault();

      const form = new FormData(event.currentTarget);
      const identifier = String(form.get(isSA ? "email" : "phone") || "").trim();
      const password = String(form.get("password") || "");

      const button = $("button[type='submit']", event.currentTarget);
      button.disabled = true;
      button.textContent = "Please wait...";

      try {
        if (isSA) {
          const { error } = await db.auth.signInWithPassword({
            email: identifier,
            password
          });

          if (error) throw error;
        } else {
          const phone = normalizePhone(identifier);

          const { data, error } = await db.functions.invoke("mobile-login", {
            body: {
              phone,
              password
            }
          });

          if (error) throw error;
          if (!data?.access_token || !data?.refresh_token) {
            throw new Error(data?.error || "Login failed.");
          }

          const { error: sessionError } = await db.auth.setSession({
            access_token: data.access_token,
            refresh_token: data.refresh_token
          });

          if (sessionError) throw sessionError;
        }

        closeLogin();

        const profile = await getMyProfile();

        const allowedRoles = isSA
          ? ["super_admin"]
          : isParent
            ? ["parent"]
            : role === "teacher"
              ? ["teacher"]
              : ["principal", "admin"];

        if (!allowedRoles.includes(profile.role)) {
          await db.auth.signOut();
          throw new Error("Is account ko is login mein access nahi hai.");
        }

        currentProfile = profile;
        await renderDashboard(profile);
        notify("Login successful.", "success");

      } catch (error) {
        showError(error);
        button.disabled = false;
        button.textContent = "Login";
      }
    });
  }

  function normalizePhone(phone) {
    let value = String(phone || "").replace(/\D/g, "");

    if (value.startsWith("91") && value.length === 12) {
      value = value.slice(2);
    }

    if (value.length !== 10) {
      throw new Error("Sahi 10 digit mobile number daalein.");
    }

    return "+91" + value;
  }

  // ==========================================
  // 8. CONNECT HOMEPAGE LOGIN BUTTONS
  // ==========================================

  document.querySelectorAll("[data-login]").forEach(button => {
    button.addEventListener("click", () => {
      const role = button.getAttribute("data-login");
      if (["parents", "teacher", "admin"].includes(role)) {
        openLogin(role);
      }
    });
  });

  // Super Admin login trigger, if present in HTML
  document.querySelectorAll("[data-login='super_admin']").forEach(button => {
    button.addEventListener("click", () => openLogin("super_admin"));
  });

  // ==========================================
  // 9. PROFILE
  // ==========================================

  async function getMyProfile() {
    const { data: authData, error: authError } = await db.auth.getUser();

    if (authError) throw authError;
    if (!authData?.user) throw new Error("User session nahi mili.");

    const { data, error } = await db
      .from("profiles")
      .select("*")
      .eq("id", authData.user.id)
      .single();

    if (error) throw error;
    if (!data) throw new Error("Profile nahi mila.");

    return data;
  }

  // ==========================================
  // 10. DASHBOARD
  // ==========================================

  async function renderDashboard(profile) {
    currentProfile = profile;
    dashboard?.remove();

    dashboard = document.createElement("div");
    dashboard.className = "sd-dashboard";

    dashboard.innerHTML = `
      <aside class="sd-sidebar" id="sdSidebar">
        <div class="sd-brand">${escapeHTML(SCHOOL_NAME)}</div>

        <div class="sd-user">
          <strong>${escapeHTML(profile.full_name || "User")}</strong>
          <small>${escapeHTML(profile.role || "")}</small>
        </div>

        <div id="sdMenu"></div>

        <button class="sd-menu" id="sdLogout">Logout</button>
      </aside>

      <main class="sd-main">
        <header class="sd-topbar">
          <div style="display:flex;align-items:center;gap:12px">
            <button class="sd-btn sd-mobile-menu" id="sdMobileMenu">☰</button>
            <h2 id="sdPageTitle">Dashboard</h2>
          </div>
          <span>${escapeHTML(profile.full_name || "")}</span>
        </header>

        <section class="sd-content">
          <div id="sdWorkArea"></div>
        </section>
      </main>
    `;

    document.body.appendChild(dashboard);

    activeWorkArea = $("#sdWorkArea", dashboard);

    $("#sdMobileMenu", dashboard).addEventListener("click", () => {
      $("#sdSidebar", dashboard).classList.toggle("sd-sidebar-open");
    });

    $("#sdLogout", dashboard).addEventListener("click", async () => {
      await db.auth.signOut();
      dashboard?.remove();
      dashboard = null;
      currentProfile = null;
      activeWorkArea = null;
      notify("Logout ho gaya.", "success");
    });

    buildDashboardMenu(profile);
    await showHomeDashboard();
  }

  // ==========================================
  // 11. DASHBOARD MENU
  // ==========================================

  function addMenu(label, description, callback) {
    const menu = $("#sdMenu", dashboard);
    const button = document.createElement("button");

    button.className = "sd-menu";
    button.textContent = label;
    button.title = description || "";

    button.addEventListener("click", () => {
      $("#sdPageTitle", dashboard).textContent = label;

      dashboard.querySelectorAll(".sd-menu").forEach(item => {
        item.classList.remove("active");
      });

      button.classList.add("active");
      $("#sdSidebar", dashboard).classList.remove("sd-sidebar-open");

      callback();
    });

    menu.appendChild(button);
  }

  function buildDashboardMenu(profile) {
    const menu = $("#sdMenu", dashboard);
    menu.innerHTML = "";

    addMenu("Dashboard", "Overview", showHomeDashboard);

    if (isSuperAdmin()) {
      addMenu(
        "Website Customization",
        "School name, logo, colour aur homepage badlein",
        showWebsiteCustomization
      );
    }

    if (isSchoolAdmin()) {
      addMenu("Students", "Student records", showStudents);
      addMenu("Admissions", "Admission applications", showAdmissions);
      addMenu("Teachers", "Teacher accounts", showTeachers);
      addMenu("Parents", "Parent accounts", showParents);
      addMenu("Attendance", "Attendance records", showAttendance);
      addMenu("Fees", "Fee records", showFees);
      addMenu("Results", "Student results", showResults);
      addMenu("Notices", "School notices", showNotices);
      addMenu("Teacher Assignments", "Assign classes to teachers", showAssignments);
      addMenu("Parent Linking", "Link parents to students", showParentLinking);
      addMenu("Audit Logs", "Important activity records", showAuditLogs);
    } else if (profile.role === "teacher") {
      addMenu("My Students", "Assigned students", showTeacherStudents);
      addMenu("Attendance", "Mark attendance", showAttendance);
      addMenu("Results", "Student results", showResults);
      addMenu("Notices", "School notices", showNotices);
    } else if (profile.role === "parent") {
      addMenu("My Children", "Linked children", showMyChildren);
      addMenu("Fees", "Fee records", showFees);
      addMenu("Results", "Student results", showResults);
      addMenu("Notices", "School notices", showNotices);
    }
  }

  // ==========================================
  // 12. HOME DASHBOARD
  // ==========================================

  async function showHomeDashboard() {
    setLoading(activeWorkArea, "Dashboard load ho raha hai...");

    if (!isSchoolAdmin()) {
      activeWorkArea.innerHTML = `
        <div class="sd-card">
          <h2>Welcome, ${escapeHTML(currentProfile.full_name)}</h2>
          <p>School portal mein aapka swagat hai.</p>
        </div>
      `;
      return;
    }

    const [students, teachers, admissions] = await Promise.all([
      db.from("students").select("id", { count: "exact", head: true }),
      db.from("profiles").select("id", { count: "exact", head: true }).eq("role", "teacher"),
      db.from("admissions").select("id", { count: "exact", head: true }).eq("status", "pending")
    ]);

    activeWorkArea.innerHTML = `
      <div class="sd-card">
        <h2>Welcome, ${escapeHTML(currentProfile.full_name)}</h2>
        <p>${escapeHTML(SCHOOL_NAME)} management dashboard</p>
      </div>

      <div class="sd-grid">
        <div class="sd-stat"><span>Total Students</span><strong>${students.count ?? "—"}</strong></div>
        <div class="sd-stat"><span>Total Teachers</span><strong>${teachers.count ?? "—"}</strong></div>
        <div class="sd-stat"><span>Pending Admissions</span><strong>${admissions.count ?? "—"}</strong></div>
      </div>
    `;
  }

  // ==========================================
  // 13. WEBSITE CUSTOMIZATION - SUPER ADMIN
  // ==========================================

  function showWebsiteCustomization() {
    if (!isSuperAdmin()) {
      notify("Sirf Super Admin website customize kar sakta hai.", "error");
      return;
    }

    activeWorkArea.innerHTML = `
      <div class="sd-card">
        <h2>Website Customization</h2>
        <p>Yahan se school ki website ki details badal sakte hain.</p>

        <form id="sdCustomizationForm">
          ${makeField("School Name", "school_name", settings.name || "")}
          ${makeField("School Address", "address", settings.address || "")}
          ${makeField("Principal Name", "principal", settings.principal || "")}
          ${makeField("Contact Number", "contact", settings.contact || "", "tel")}
          ${makeField("Academic Session", "academic_session", settings.academicSession || "")}
          ${makeField("Logo Image URL", "logo_url", settings.logoUrl || "", "url")}
          ${makeField("Website Tagline", "tagline", settings.tagline || "")}
          ${makeField("Homepage Eyebrow", "eyebrow", settings.eyebrow || "")}
          ${makeField("Homepage Headline", "headline", settings.headline || "")}

          <label class="sd-field">
            <span>Homepage Description</span>
            <textarea name="description" rows="4">${escapeHTML(settings.description || "")}</textarea>
          </label>

          <label class="sd-field">
            <span>Primary Website Colour</span>
            <input
              type="color"
              name="primary_color"
              value="${escapeHTML(settings.primaryColor || "#a94e70")}"
            >
          </label>

          <div class="sd-actions">
            <button class="sd-btn" type="submit">Save Website Settings</button>
          </div>
          <p id="sdCustomizationStatus"></p>
        </form>
      </div>
    `;

    $("#sdCustomizationForm", activeWorkArea).addEventListener("submit", async event => {
      event.preventDefault();

      if (!isSuperAdmin()) {
        notify("Permission denied.", "error");
        return;
      }

      const form = event.currentTarget;
      const values = new FormData(form);
      const schoolName = String(values.get("school_name") || "").trim();

      if (!schoolName) {
        notify("School name zaroori hai.", "error");
        return;
      }

      const update = {
        school_name: schoolName,
        address: String(values.get("address") || "").trim(),
        principal: String(values.get("principal") || "").trim(),
        contact: String(values.get("contact") || "").trim(),
        academic_session: String(values.get("academic_session") || "").trim(),
        logo_url: String(values.get("logo_url") || "").trim() || null,
        tagline: String(values.get("tagline") || "").trim(),
        eyebrow: String(values.get("eyebrow") || "").trim(),
        headline: String(values.get("headline") || "").trim(),
        description: String(values.get("description") || "").trim(),
        primary_color: String(values.get("primary_color") || "#a94e70")
      };

      const button = $("button[type='submit']", form);
      const status = $("#sdCustomizationStatus", form);

      button.disabled = true;
      button.textContent = "Saving...";

      try {
        const { data, error } = await db
          .from("school_settings")
          .update(update)
          .eq("id", 1)
          .select("id")
          .maybeSingle();

        if (error) throw error;
        if (!data) {
          throw new Error("Settings save nahi hui. Super Admin permission aur school_settings row check karein.");
        }

        settings = {
          ...settings,
          name: update.school_name,
          address: update.address,
          principal: update.principal,
          contact: update.contact,
          academicSession: update.academic_session,
          logoUrl: update.logo_url || "",
          tagline: update.tagline,
          eyebrow: update.eyebrow,
          headline: update.headline,
          description: update.description,
          primaryColor: update.primary_color
        };

        applySchoolSettings();

        const brand = $(".sd-brand", dashboard);
        if (brand) brand.textContent = SCHOOL_NAME;

        status.textContent = "Website settings successfully save ho gayi.";
        status.style.color = "green";
        notify("Website settings save ho gayi.", "success");

      } catch (error) {
        status.textContent = error.message || "Settings save nahi hui.";
        status.style.color = "#b42318";
        showError(error);
      } finally {
        button.disabled = false;
        button.textContent = "Save Website Settings";
      }
    });
  }

  // ==========================================
  // 14. CREATE SCHOOL USER ACCOUNTS
  // ==========================================

  async function createSchoolUser({ full_name, phone, password, role }) {
    if (!isSuperAdmin()) {
      throw new Error("Sirf Super Admin accounts bana sakta hai.");
    }

    const { data, error } = await db.functions.invoke("manage-school-user", {
      body: {
        full_name,
        phone,
        password,
        role
      }
    });

    if (error) throw error;
    if (!data?.success) {
      throw new Error(data?.error || "Account create nahi hua.");
    }

    return data;
  }

  function showCreateUserForm(role) {
    if (!isSuperAdmin()) return;

    const labels = {
      principal: "Principal",
      admin: "Admin",
      teacher: "Teacher",
      parent: "Parent"
    };

    activeWorkArea.innerHTML = `
      <div class="sd-card">
        <h2>Create ${escapeHTML(labels[role] || "Account")}</h2>
        <form id="sdCreateUserForm">
          ${makeField("Full Name", "full_name")}
          ${makeField("Mobile Number", "phone", "", "tel")}
          ${makeField(role === "parent" ? "6 Digit or Longer PIN" : "Password", "password", "", "password")}

          <button class="sd-btn" type="submit">Create Account</button>
        </form>
      </div>
    `;

    $("#sdCreateUserForm", activeWorkArea).addEventListener("submit", async event => {
      event.preventDefault();

      const form = new FormData(event.currentTarget);

      try {
        await createSchoolUser({
          full_name: String(form.get("full_name") || "").trim(),
          phone: normalizePhone(form.get("phone")),
          password: String(form.get("password") || ""),
          role
        });

        notify("Account successfully create ho gaya.", "success");
        event.currentTarget.reset();

      } catch (error) {
        showError(error);
      }
    });
  }

  // ==========================================
  // 15. STUDENTS
  // ==========================================

  async function showStudents() {
    if (!isSchoolAdmin()) return;

    setLoading(activeWorkArea, "Students load ho rahe hain...");

    const { data, error } = await db
      .from("students")
      .select("*")
      .order("full_name");

    if (error) {
      showError(error);
      return;
    }

    activeWorkArea.innerHTML = `
      <div class="sd-card">
        <h2>Students</h2>

        <form id="sdStudentForm">
          <div class="sd-grid">
            <div>${makeField("Student Name", "full_name")}</div>
            <div>${makeField("Admission Number", "admission_number")}</div>
            <div>${makeField("Class", "class_name")}</div>
            <div>${makeField("Section", "section")}</div>
            <div>${makeField("Academic Session", "academic_session", settings.academicSession || "")}</div>
            <div>${makeField("Date of Birth", "date_of_birth", "", "date")}</div>
          </div>
          <button class="sd-btn" type="submit">Add Student</button>
        </form>
      </div>

      <div class="sd-card">
        <h2>Student Records (${data?.length || 0})</h2>
        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead>
              <tr>
                <th>Name</th><th>Admission No.</th><th>Class</th><th>Section</th><th>Session</th>
              </tr>
            </thead>
            <tbody>
              ${(data || []).map(student => `
                <tr>
                  <td>${escapeHTML(student.full_name)}</td>
                  <td>${escapeHTML(student.admission_number)}</td>
                  <td>${escapeHTML(student.class_name)}</td>
                  <td>${escapeHTML(student.section)}</td>
                  <td>${escapeHTML(student.academic_session)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    $("#sdStudentForm", activeWorkArea).addEventListener("submit", async event => {
      event.preventDefault();

      const form = new FormData(event.currentTarget);

      const student = {
        full_name: String(form.get("full_name") || "").trim(),
        admission_number: String(form.get("admission_number") || "").trim(),
        class_name: String(form.get("class_name") || "").trim(),
        section: String(form.get("section") || "").trim(),
        academic_session: String(form.get("academic_session") || "").trim(),
        date_of_birth: String(form.get("date_of_birth") || "") || null
      };

      if (!student.full_name || !student.admission_number || !student.class_name) {
        notify("Student name, admission number aur class zaroori hain.", "error");
        return;
      }

      const { error } = await db.from("students").insert(student);

      if (error) {
        showError(error);
        return;
      }

      notify("Student add ho gaya.", "success");
      showStudents();
    });
  }

  // ==========================================
  // 16. TEACHERS
  // ==========================================

  async function showTeachers() {
    if (!isSchoolAdmin()) return;

    setLoading(activeWorkArea);

    const { data, error } = await db
      .from("profiles")
      .select("id,full_name,phone,role")
      .eq("role", "teacher")
      .order("full_name");

    if (error) {
      showError(error);
      return;
    }

    activeWorkArea.innerHTML = `
      <div class="sd-card">
        <h2>Teachers</h2>
        ${isSuperAdmin() ? `<button class="sd-btn" id="sdAddTeacher">Create Teacher Account</button>` : ""}
        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead><tr><th>Name</th><th>Mobile</th></tr></thead>
            <tbody>
              ${(data || []).map(item => `
                <tr>
                  <td>${escapeHTML(item.full_name)}</td>
                  <td>${escapeHTML(item.phone)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    $("#sdAddTeacher", activeWorkArea)?.addEventListener("click", () => {
      showCreateUserForm("teacher");
    });
  }

  // ==========================================
  // 17. PARENTS
  // ==========================================

  async function showParents() {
    if (!isSchoolAdmin()) return;

    setLoading(activeWorkArea);

    const { data, error } = await db
      .from("profiles")
      .select("id,full_name,phone,role")
      .eq("role", "parent")
      .order("full_name");

    if (error) {
      showError(error);
      return;
    }

    activeWorkArea.innerHTML = `
      <div class="sd-card">
        <h2>Parents</h2>
        ${isSuperAdmin() ? `<button class="sd-btn" id="sdAddParent">Create Parent Account</button>` : ""}
        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead><tr><th>Name</th><th>Mobile</th></tr></thead>
            <tbody>
              ${(data || []).map(item => `
                <tr>
                  <td>${escapeHTML(item.full_name)}</td>
                  <td>${escapeHTML(item.phone)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    $("#sdAddParent", activeWorkArea)?.addEventListener("click", () => {
      showCreateUserForm("parent");
    });
  }

  // ==========================================
  // 18. PRINCIPAL AND ADMIN ACCOUNTS
  // ==========================================

  function showManagementAccounts() {
    if (!isSuperAdmin()) return;

    activeWorkArea.innerHTML = `
      <div class="sd-card">
        <h2>Management Accounts</h2>
        <button class="sd-btn" id="sdCreatePrincipal">Create Principal Account</button>
        <button class="sd-btn" id="sdCreateAdmin">Create Admin Account</button>
      </div>
    `;

    $("#sdCreatePrincipal", activeWorkArea).addEventListener("click", () => {
      showCreateUserForm("principal");
    });

    $("#sdCreateAdmin", activeWorkArea).addEventListener("click", () => {
      showCreateUserForm("admin");
    });
  }

  // ==========================================
  // 19. MY CHILDREN
  // ==========================================

  async function showMyChildren() {
    if (currentProfile?.role !== "parent") return;

    setLoading(activeWorkArea);

    const { data: links, error } = await db
      .from("parent_students")
      .select("student_id")
      .eq("parent_id", currentProfile.id);

    if (error) {
      showError(error);
      return;
    }

    const ids = (links || []).map(link => link.student_id);

    if (!ids.length) {
      activeWorkArea.innerHTML = `
        <div class="sd-card">
          <h2>My Children</h2>
          <p>Abhi aapke account se koi student link nahi hai.</p>
        </div>
      `;
      return;
    }

    const { data, error: studentError } = await db
      .from("students")
      .select("*")
      .in("id", ids);

    if (studentError) {
      showError(studentError);
      return;
    }

    activeWorkArea.innerHTML = `
      <div class="sd-card">
        <h2>My Children</h2>
        ${(data || []).map(student => `
          <div class="sd-card">
            <h3>${escapeHTML(student.full_name)}</h3>
            <p>Admission Number: ${escapeHTML(student.admission_number)}</p>
            <p>Class: ${escapeHTML(student.class_name)} ${escapeHTML(student.section)}</p>
            <p>Session: ${escapeHTML(student.academic_session)}</p>
          </div>
        `).join("")}
      </div>
    `;
  }

  // ==========================================
  // 20. TEACHER STUDENTS
  // ==========================================

  async function showTeacherStudents() {
    if (currentProfile?.role !== "teacher") return;

    setLoading(activeWorkArea);

    const { data: assignments, error } = await db
      .from("teacher_class_assignments")
      .select("class_name,section")
      .eq("teacher_id", currentProfile.id);

    if (error) {
      showError(error);
      return;
    }

    if (!assignments?.length) {
      activeWorkArea.innerHTML = `<div class="sd-card">Aapko abhi koi class assign nahi hui hai.</div>`;
      return;
    }

    const classNames = [...new Set(assignments.map(item => item.class_name))];

    const { data, error: studentError } = await db
      .from("students")
      .select("*")
      .in("class_name", classNames)
      .order("full_name");

    if (studentError) {
      showError(studentError);
      return;
    }

    const assigned = (data || []).filter(student =>
      assignments.some(item =>
        item.class_name === student.class_name &&
        (!item.section || item.section === student.section)
      )
    );

    activeWorkArea.innerHTML = `
      <div class="sd-card">
        <h2>My Assigned Students</h2>
        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead><tr><th>Name</th><th>Admission No.</th><th>Class</th><th>Section</th></tr></thead>
            <tbody>
              ${assigned.map(student => `
                <tr>
                  <td>${escapeHTML(student.full_name)}</td>
                  <td>${escapeHTML(student.admission_number)}</td>
                  <td>${escapeHTML(student.class_name)}</td>
                  <td>${escapeHTML(student.section)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ==========================================
  // 21. ADMISSIONS
  // ==========================================

  async function showAdmissions() {
    if (!isSchoolAdmin()) return;

    setLoading(activeWorkArea);

    const { data, error } = await db
      .from("admissions")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      showError(error);
      return;
    }

    activeWorkArea.innerHTML = `
      <div class="sd-card">
        <h2>Admission Applications</h2>
        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead>
              <tr><th>Student</th><th>Parent</th><th>Phone</th><th>Class</th><th>Status</th></tr>
            </thead>
            <tbody>
              ${(data || []).map(item => `
                <tr>
                  <td>${escapeHTML(item.student_name)}</td>
                  <td>${escapeHTML(item.parent_name)}</td>
                  <td>${escapeHTML(item.phone)}</td>
                  <td>${escapeHTML(item.class_applied)}</td>
                  <td>${escapeHTML(item.status)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ==========================================
  // 22. ATTENDANCE
  // ==========================================

  async function showAttendance() {
    if (currentProfile?.role === "parent") {
      activeWorkArea.innerHTML = `
        <div class="sd-card">
          Attendance details ke liye school se sampark karein.
        </div>
      `;
      return;
    }

    if (!["teacher", "admin", "principal", "super_admin"].includes(currentProfile?.role)) {
      return;
    }

    setLoading(activeWorkArea);

    const { data: students, error } = await db
      .from("students")
      .select("id,full_name,admission_number,class_name,section")
      .order("full_name");

    if (error) {
      showError(error);
      return;
    }

    const today = new Date().toISOString().slice(0, 10);

    activeWorkArea.innerHTML = `
      <div class="sd-card">
        <h2>Mark Attendance</h2>
        <form id="sdAttendanceForm">
          ${makeField("Attendance Date", "attendance_date", today, "date")}
          <div class="sd-table-wrap">
            <table class="sd-table">
              <thead><tr><th>Student</th><th>Class</th><th>Status</th></tr></thead>
              <tbody>
                ${(students || []).map(student => `
                  <tr>
                    <td>${escapeHTML(student.full_name)}</td>
                    <td>${escapeHTML(student.class_name)}</td>
                    <td>
                      <select name="status_${escapeHTML(student.id)}">
                        <option value="present">Present</option>
                        <option value="absent">Absent</option>
                        <option value="late">Late</option>
                      </select>
                    </td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          </div>
          <button class="sd-btn" type="submit">Save Attendance</button>
        </form>
      </div>
    `;

    $("#sdAttendanceForm", activeWorkArea).addEventListener("submit", async event => {
      event.preventDefault();

      const form = new FormData(event.currentTarget);
      const date = String(form.get("attendance_date") || "");

      const records = (students || []).map(student => ({
        student_id: student.id,
        attendance_date: date,
        status: String(form.get(`status_${student.id}`) || "present"),
        marked_by: currentProfile.id
      }));

      const { error: saveError } = await db
        .from("attendance")
        .upsert(records, { onConflict: "student_id,attendance_date" });

      if (saveError) {
        showError(saveError);
        return;
      }

      notify("Attendance save ho gayi.", "success");
    });
  }

  // ==========================================
  // 23. FEES
  // ==========================================

  async function showFees() {
    setLoading(activeWorkArea);

    let query = db
      .from("fee_payments")
      .select("*")
      .order("payment_date", { ascending: false });

    if (currentProfile?.role === "parent") {
      const { data: links, error } = await db
        .from("parent_students")
        .select("student_id")
        .eq("parent_id", currentProfile.id);

      if (error) {
        showError(error);
        return;
      }

      const ids = (links || []).map(item => item.student_id);

      if (!ids.length) {
        activeWorkArea.innerHTML = `<div class="sd-card">Koi linked student nahi mila.</div>`;
        return;
      }

      query = query.in("student_id", ids);
    }

    const { data, error } = await query;

    if (error) {
      showError(error);
      return;
    }

    activeWorkArea.innerHTML = `
      <div class="sd-card">
        <h2>Fee Records</h2>
        ${isSchoolAdmin() ? `<button class="sd-btn" id="sdAddFee">Add Fee Payment</button>` : ""}
        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead><tr><th>Student ID</th><th>Amount</th><th>Date</th><th>Description</th><th>Receipt</th></tr></thead>
            <tbody>
              ${(data || []).map(item => `
                <tr>
                  <td>${escapeHTML(item.student_id)}</td>
                  <td>₹${escapeHTML(item.amount)}</td>
                  <td>${escapeHTML(item.payment_date)}</td>
                  <td>${escapeHTML(item.description)}</td>
                  <td>${escapeHTML(item.receipt_number)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    $("#sdAddFee", activeWorkArea)?.addEventListener("click", showAddFeeForm);
  }

  async function showAddFeeForm() {
    if (!isSchoolAdmin()) return;

    const { data: students, error } = await db
      .from("students")
      .select("id,full_name,admission_number")
      .order("full_name");

    if (error) {
      showError(error);
      return;
    }

    activeWorkArea.innerHTML = `
      <div class="sd-card">
        <h2>Add Fee Payment</h2>
        <form id="sdFeeForm">
          <label class="sd-field">
            <span>Student</span>
            <select name="student_id" required>
              <option value="">Select Student</option>
              ${(students || []).map(student => `
                <option value="${escapeHTML(student.id)}">
                  ${escapeHTML(student.full_name)} - ${escapeHTML(student.admission_number)}
                </option>
              `).join("")}
            </select>
          </label>
          ${makeField("Amount", "amount", "", "number")}
          ${makeField("Payment Date", "payment_date", new Date().toISOString().slice(0, 10), "date")}
          ${makeField("Receipt Number", "receipt_number")}
          ${makeField("Fee Type", "fee_type")}
          ${makeField("Payment Mode", "payment_mode")}
          ${makeField("Description", "description")}
          ${makeField("Academic Session", "academic_session", settings.academicSession || "")}
          <button class="sd-btn" type="submit">Save Fee</button>
        </form>
      </div>
    `;

    $("#sdFeeForm", activeWorkArea).addEventListener("submit", async event => {
      event.preventDefault();

      const form = new FormData(event.currentTarget);

      const record = {
        student_id: String(form.get("student_id") || ""),
        amount: Number(form.get("amount")),
        payment_date: String(form.get("payment_date") || ""),
        receipt_number: String(form.get("receipt_number") || ""),
        fee_type: String(form.get("fee_type") || ""),
        payment_mode: String(form.get("payment_mode") || ""),
        description: String(form.get("description") || ""),
        academic_session: String(form.get("academic_session") || ""),
        recorded_by: currentProfile.id
      };

      if (!record.student_id || !(record.amount > 0)) {
        notify("Student aur valid amount zaroori hai.", "error");
        return;
      }

      const { error } = await db.from("fee_payments").insert(record);

      if (error) {
        showError(error);
        return;
      }

      notify("Fee payment save ho gayi.", "success");
      showFees();
    });
  }

  // ==========================================
  // 24. RESULTS
  // ==========================================

  async function showResults() {
    setLoading(activeWorkArea);

    let query = db
      .from("results")
      .select("*")
      .order("created_at", { ascending: false });

    if (currentProfile?.role === "parent") {
      const { data: links, error } = await db
        .from("parent_students")
        .select("student_id")
        .eq("parent_id", currentProfile.id);

      if (error) {
        showError(error);
        return;
      }

      const ids = (links || []).map(item => item.student_id);

      if (!ids.length) {
        activeWorkArea.innerHTML = `<div class="sd-card">Koi linked student nahi mila.</div>`;
        return;
      }

      query = query.in("student_id", ids);
    }

    const { data, error } = await query;

    if (error) {
      showError(error);
      return;
    }

    activeWorkArea.innerHTML = `
      <div class="sd-card">
        <h2>Results</h2>
        ${isSchoolAdmin() || currentProfile?.role === "teacher"
          ? `<button class="sd-btn" id="sdAddResult">Add Result</button>`
          : ""}
        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead><tr><th>Student</th><th>Exam</th><th>Subject</th><th>Marks</th><th>Maximum</th><th>Grade</th></tr></thead>
            <tbody>
              ${(data || []).map(item => `
                <tr>
                  <td>${escapeHTML(item.student_id)}</td>
                  <td>${escapeHTML(item.exam_name)}</td>
                  <td>${escapeHTML(item.subject)}</td>
                  <td>${escapeHTML(item.marks_obtained)}</td>
                  <td>${escapeHTML(item.maximum_marks)}</td>
                  <td>${escapeHTML(item.grade)}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;

    $("#sdAddResult", activeWorkArea)?.addEventListener("click", showAddResultForm);
  }

  async function showAddResultForm() {
    if (!isSchoolAdmin() && currentProfile?.role !== "teacher") return;

    const { data: students, error } = await db
      .from("students")
      .select("id,full_name")
      .order("full_name");

    if (error) {
      showError(error);
      return;
    }

    activeWorkArea.innerHTML = `
      <div class="sd-card">
        <h2>Add Result</h2>
        <form id="sdResultForm">
          <label class="sd-field">
            <span>Student</span>
            <select name="student_id" required>
              <option value="">Select Student</option>
              ${(students || []).map(student => `
                <option value="${escapeHTML(student.id)}">${escapeHTML(student.full_name)}</option>
              `).join("")}
            </select>
          </label>
          ${makeField("Exam Name", "exam_name")}
          ${makeField("Subject", "subject")}
          ${makeField("Marks Obtained", "marks_obtained", "", "number")}
          ${makeField("Maximum Marks", "maximum_marks", "", "number")}
          ${makeField("Grade", "grade")}
          ${makeField("Academic Session", "academic_session", settings.academicSession || "")}
          <button class="sd-btn" type="submit">Save Result</button>
        </form>
      </div>
    `;

    $("#sdResultForm", activeWorkArea).addEventListener("submit", async event => {
      event.preventDefault();

      const form = new FormData(event.currentTarget);

      const record = {
        student_id: String(form.get("student_id") || ""),
        exam_name: String(form.get("exam_name") || ""),
        subject: String(form.get("subject") || ""),
        marks_obtained: Number(form.get("marks_obtained")),
        maximum_marks: Number(form.get("maximum_marks")),
        grade: String(form.get("grade") || ""),
        academic_session: String(form.get("academic_session") || ""),
        entered_by: currentProfile.id
      };

      if (!record.student_id || !record.subject || record.maximum_marks <= 0) {
        notify("Student, subject aur maximum marks sahi bharein.", "error");
        return;
      }

      const { error } = await db.from("results").insert(record);

      if (error) {
        showError(error);
        return;
      }

      notify("Result save ho gaya.", "success");
      showResults();
    });
  }

  // ==========================================
  // 25. NOTICES
  // ==========================================

  async function showNotices() {
    setLoading(activeWorkArea);

    const { data, error } = await db
      .from("notices")
      .select("*")
      .order("created_at", { ascending: false });

    if (error) {
      showError(error);
      return;
    }

    activeWorkArea.innerHTML = `
      <div class="sd-card">
        <h2>School Notices</h2>
        ${isSchoolAdmin() ? `<button class="sd-btn" id="sdAddNotice">Add Notice</button>` : ""}
      </div>

      ${(data || []).map(item => `
        <div class="sd-card">
          <h3>${escapeHTML(item.title)}</h3>
          <p>${escapeHTML(item.message)}</p>
          <small>${escapeHTML(item.created_at || "")}</small>
        </div>
      `).join("")}
    `;

    $("#sdAddNotice", activeWorkArea)?.addEventListener("click", showAddNoticeForm);
  }

  function showAddNoticeForm() {
    if (!isSchoolAdmin()) return;

    activeWorkArea.innerHTML = `
      <div class="sd-card">
        <h2>Add Notice</h2>
        <form id="sdNoticeForm">
          ${makeField("Notice Title", "title")}
          <label class="sd-field">
            <span>Notice Message</span>
            <textarea name="message" rows="5" required></textarea>
          </label>
          <button class="sd-btn" type="submit">Publish Notice</button>
        </form>
      </div>
    `;

    $("#sdNoticeForm", activeWorkArea).addEventListener("submit", async event => {
      event.preventDefault();

      const form = new FormData(event.currentTarget);

      const { error } = await db.from("notices").insert({
        title: String(form.get("title") || "").trim(),
        message: String(form.get("message") || "").trim(),
        created_by: currentProfile.id
      });

      if (error) {
        showError(error);
        return;
      }

      notify("Notice publish ho gaya.", "success");
      showNotices();
    });
  }

  // ==========================================
  // 26. TEACHER ASSIGNMENTS
  // ==========================================

  async function showAssignments() {
    if (!isSchoolAdmin()) return;

    const [teachers, students, assignments] = await Promise.all([
      db.from("profiles").select("id,full_name").eq("role", "teacher"),
      db.from("students").select("class_name,section"),
      db.from("teacher_class_assignments").select("*")
    ]);

    if (teachers.error || students.error || assignments.error) {
      showError(teachers.error || students.error || assignments.error);
      return;
    }

    const classes = [...new Set((students.data || []).map(s => s.class_name).filter(Boolean))];

    activeWorkArea.innerHTML = `
      <div class="sd-card">
        <h2>Teacher Class Assignments</h2>
        <form id="sdAssignmentForm">
          <label class="sd-field">
            <span>Teacher</span>
            <select name="teacher_id" required>
              <option value="">Select Teacher</option>
              ${(teachers.data || []).map(t => `
                <option value="${escapeHTML(t.id)}">${escapeHTML(t.full_name)}</option>
              `).join("")}
            </select>
          </label>
          <label class="sd-field">
            <span>Class</span>
            <select name="class_name" required>
              <option value="">Select Class</option>
              ${classes.map(c => `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`).join("")}
            </select>
          </label>
          ${makeField("Section (optional)", "section")}
          <button class="sd-btn" type="submit">Assign Class</button>
        </form>
      </div>

      <div class="sd-card">
        <h3>Current Assignments</h3>
        ${(assignments.data || []).map(a => `
          <p>Teacher ID: ${escapeHTML(a.teacher_id)} — ${escapeHTML(a.class_name)} ${escapeHTML(a.section || "")}</p>
        `).join("")}
      </div>
    `;

    $("#sdAssignmentForm", activeWorkArea).addEventListener("submit", async event => {
      event.preventDefault();

      const form = new FormData(event.currentTarget);

      const { error } = await db.from("teacher_class_assignments").insert({
        teacher_id: String(form.get("teacher_id")),
        class_name: String(form.get("class_name")),
        section: String(form.get("section") || "").trim() || null
      });

      if (error) {
        showError(error);
        return;
      }

      notify("Teacher assign ho gaya.", "success");
      showAssignments();
    });
  }

  // ==========================================
  // 27. PARENT STUDENT LINKING
  // ==========================================

  async function showParentLinking() {
    if (!isSchoolAdmin()) return;

    const [parents, students, links] = await Promise.all([
      db.from("profiles").select("id,full_name,phone").eq("role", "parent"),
      db.from("students").select("id,full_name,admission_number"),
      db.from("parent_students").select("*")
    ]);

    if (parents.error || students.error || links.error) {
      showError(parents.error || students.error || links.error);
      return;
    }

    activeWorkArea.innerHTML = `
      <div class="sd-card">
        <h2>Link Parent with Student</h2>
        <form id="sdLinkForm">
          <label class="sd-field">
            <span>Parent</span>
            <select name="parent_id" required>
              <option value="">Select Parent</option>
              ${(parents.data || []).map(p => `
                <option value="${escapeHTML(p.id)}">${escapeHTML(p.full_name)} (${escapeHTML(p.phone)})</option>
              `).join("")}
            </select>
          </label>
          <label class="sd-field">
            <span>Student</span>
            <select name="student_id" required>
              <option value="">Select Student</option>
              ${(students.data || []).map(s => `
                <option value="${escapeHTML(s.id)}">${escapeHTML(s.full_name)} - ${escapeHTML(s.admission_number)}</option>
              `).join("")}
            </select>
          </label>
          <button class="sd-btn" type="submit">Link Parent</button>
        </form>
      </div>

      <div class="sd-card">
        <h3>Existing Links</h3>
        ${(links.data || []).map(link => `
          <p>Parent ID: ${escapeHTML(link.parent_id)} — Student ID: ${escapeHTML(link.student_id)}</p>
        `).join("")}
      </div>
    `;

    $("#sdLinkForm", activeWorkArea).addEventListener("submit", async event => {
      event.preventDefault();

      const form = new FormData(event.currentTarget);

      const { error } = await db.from("parent_students").insert({
        parent_id: String(form.get("parent_id")),
        student_id: String(form.get("student_id"))
      });

      if (error) {
        showError(error);
        return;
      }

      notify("Parent student se link ho gaya.", "success");
      showParentLinking();
    });
  }

  // ==========================================
  // 28. AUDIT LOGS
  // ==========================================

  async function showAuditLogs() {
    if (!isSchoolAdmin()) return;

    setLoading(activeWorkArea);

    const { data, error } = await db
      .from("audit_logs")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      showError(error);
      return;
    }

    activeWorkArea.innerHTML = `
      <div class="sd-card">
        <h2>Audit Logs</h2>
        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead><tr><th>Time</th><th>Action</th><th>Details</th></tr></thead>
            <tbody>
              ${(data || []).map(log => `
                <tr>
                  <td>${escapeHTML(log.created_at)}</td>
                  <td>${escapeHTML(log.action)}</td>
                  <td>${escapeHTML(JSON.stringify(log.details || {}))}</td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      </div>
    `;
  }

  // ==========================================
  // 29. OPTIONAL MANAGEMENT MENU
  // ==========================================

  if (isSuperAdmin()) {
    // Management account options are available through this function.
    // Existing Super Admin account management remains protected by role checks.
  }

  // ==========================================
  // 30. AUTH SESSION RESTORE
  // ==========================================

  db.auth.onAuthStateChange(event => {
    if (event === "SIGNED_OUT" && dashboard) {
      dashboard.remove();
      dashboard = null;
      currentProfile = null;
      activeWorkArea = null;
    }
  });

  async function restoreSession() {
    const { data, error } = await db.auth.getSession();

    if (error || !data?.session) return;

    try {
      const profile = await getMyProfile();
      currentProfile = profile;
      await renderDashboard(profile);
    } catch (error) {
      console.warn("Session restore failed:", error.message);
      await db.auth.signOut();
    }
  }

  // Settings load first, then restore dashboard.
  loadPublicSchoolSettings().finally(() => {
    restoreSession();
  });

  console.log("School website initialized. Student Login UI is disabled.");

})();
