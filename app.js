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
      "[data-school-principal]": settings.principal,
      "[data-school-contact]": settings.contact
    };

    Object.entries(textMap).forEach(([selector, value]) => {
      document.querySelectorAll(selector).forEach(el => {
        if (value !== undefined && value !== null) {
          el.textContent = value;
        }
      });
    });

    document.querySelectorAll("[data-school-logo]").forEach(el => {
      if (settings.logoUrl) {
        el.src = settings.logoUrl;
        el.hidden = false;
      }
    });

    document.title = SCHOOL_NAME;

    if (settings.primaryColor) {
      document.documentElement.style.setProperty(
        "--school-primary",
        settings.primaryColor
      );
    }
  }

  // Mobile menu
  document.getElementById("menuButton")?.addEventListener("click", () => {
    document.getElementById("mobileNav")?.classList.toggle("open");
  });

  // ==========================================
  // 2. SUPABASE CONNECTION
  // ==========================================

  const config = window.SUPABASE_CONFIG;

  if (!window.supabase || !config?.url || !config?.anonKey) {
    alert("Supabase connection nahi mila. config.js check karein.");
    return;
  }

  const db = window.supabase.createClient(
    config.url.replace(/\/+$/, ""),
    config.anonKey,
    {
      auth: {
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true
      }
    }
  );

  window.schoolSupabase = db;

  // ==========================================
  // 3. LOAD PUBLIC SCHOOL SETTINGS
  // ==========================================

  async function loadPublicSchoolSettings() {
    const { data, error } = await db
      .from("school_settings")
      .select("*")
      .eq("id", 1)
      .maybeSingle();

    if (error) {
      console.warn("School settings load nahi hui:", error.message);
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
        academicSession: data.academic_session || "2026-2027",
        tagline: data.tagline || "",
        eyebrow: data.eyebrow || "",
        headline: data.headline || "",
        description: data.description || "",
        logoUrl: data.logo_url || "",
        primaryColor: data.primary_color || "#a94e70"
      };
    }

    applySchoolSettings();
  }

  // ==========================================
  // 4. COMMON VARIABLES
  // ==========================================

  const classOptions = [
    "Nursery", "LKG", "UKG",
    "1", "2", "3", "4", "5",
    "6", "7", "8", "9", "10"
  ];

  let currentProfile = null;
  let dashboard = null;
  let studentRows = [];
  let editingStudentId = null;

  function roleName(role) {
    role = normalizeRole(role);

    if (role === "super_admin") return "Super Admin";
    if (["principal", "admin", "principal_admin"].includes(role)) {
      return "Principal / Admin";
    }
    if (role === "teacher") return "Teacher";
    if (role === "parent") return "Parent";

    return "User";
  }

  function normalizeRole(role) {
    return String(role || "")
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, "_");
  }

  function isSuperAdmin() {
    return normalizeRole(currentProfile?.role) === "super_admin";
  }

  function isSchoolAdmin() {
    return isSuperAdmin() ||
      ["principal", "admin", "principal_admin"].includes(
        normalizeRole(currentProfile?.role)
      );
  }

  function canManageStudents() {
    return isSchoolAdmin();
  }

  function normalizePhone(phone) {
    const digits = String(phone || "").replace(/\D/g, "");

    if (digits.length === 10) return "+91" + digits;

    if (digits.length === 12 && digits.startsWith("91")) {
      return "+" + digits;
    }

    return null;
  }

  function today() {
    const d = new Date();
    const offset = d.getTimezoneOffset();

    return new Date(d.getTime() - offset * 60000)
      .toISOString().slice(0, 10);
  }

  function escapeHTML(value) {
    return String(value ?? "").replace(/[&<>"']/g, char => ({
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;"
    })[char]);
  }

  function makeField(label, id, type = "text", required = true) {
    return `
      <div class="sd-field">
        <label for="${id}">${escapeHTML(label)}</label>
        <input id="${id}" type="${type}" ${required ? "required" : ""}>
      </div>
    `;
  }

  function showNotice(message) {
    const el = document.getElementById("notice");

    if (!el) {
      alert(message);
      return;
    }

    el.textContent = message;
    el.classList.add("show");

    setTimeout(() => el.classList.remove("show"), 4000);
  }

  function setWork(html) {
    const area = dashboard?.querySelector("#sdWorkArea");

    if (area) area.innerHTML = html;

    return area;
  }

  function statusMessage(id, message, error = false) {
    const el = dashboard?.querySelector("#" + id);

    if (!el) return;

    el.hidden = false;
    el.textContent = message;
    el.style.background = error ? "#ffe9e9" : "#f8edf2";
  }

  function addTableRow(body, values) {
    const row = body.insertRow();

    values.forEach(value => {
      row.insertCell().textContent = value ?? "—";
    });

    return row;
  }

  // ==========================================
  // 5. DASHBOARD CSS
  // ==========================================

  const style = document.createElement("style");

  style.textContent = `
    :root {
      --school-primary: #a94e70;
    }

    .school-modal-overlay {
      position:fixed; inset:0; z-index:99999;
      background:rgba(30,25,35,.68);
      display:flex; align-items:center; justify-content:center;
      padding:16px; overflow-y:auto;
    }

    .school-modal-box {
      position:relative; width:100%; max-width:420px;
      background:#fffaf7; color:#342b35;
      padding:28px 23px; border-radius:19px;
      box-shadow:0 15px 50px #0003;
      font-family:Arial,sans-serif;
    }

    .school-modal-box h2 { text-align:center; margin:0 0 8px; }
    .school-modal-box p { text-align:center; color:#716674; }

    .school-modal-box label {
      display:block; margin:15px 0 7px; font-weight:bold;
    }

    .school-modal-box input,
    .school-modal-box select {
      width:100%; box-sizing:border-box; padding:13px;
      border:1px solid #ddc9d1; border-radius:9px;
      font-size:16px; background:white;
    }

    .school-modal-box button.primary {
      width:100%; padding:14px; margin-top:20px;
      border:0; border-radius:10px;
      background:var(--school-primary);
      color:white; font-size:16px; font-weight:bold; cursor:pointer;
    }

    .school-close {
      position:absolute; right:14px; top:8px;
      border:0; background:none; font-size:28px; cursor:pointer;
    }

    .school-message {
      min-height:20px; font-size:13px;
      overflow-wrap:anywhere; text-align:center;
    }

    #schoolLoginModal[hidden] { display:none; }

    #schoolDashboard {
      position:fixed; inset:0; z-index:100000;
      background:#f6f2f5; color:#342b35;
      font-family:Arial,sans-serif; overflow-y:auto;
    }

    .sd-top {
      background:white; padding:15px 22px;
      display:flex; justify-content:space-between;
      align-items:center; gap:12px; flex-wrap:wrap;
      box-shadow:0 2px 12px #0000000d;
    }

    .sd-brand {
      font-size:20px; font-weight:bold;
      color:var(--school-primary);
    }

    .sd-content { max-width:1200px; margin:auto; padding:25px 18px; }
    .sd-content h1 { font-size:26px; }
    .sd-muted { color:#766b75; }

    .sd-grid {
      display:grid; grid-template-columns:repeat(4,minmax(0,1fr));
      gap:14px; margin:22px 0;
    }

    .sd-card {
      background:white; border-radius:13px; padding:18px;
      box-shadow:0 3px 14px #00000008; min-width:0;
      margin-bottom:16px;
    }

    .sd-card strong {
      display:block; color:var(--school-primary);
      font-size:24px; margin-top:8px;
    }

    .sd-actions {
      display:grid; grid-template-columns:repeat(3,minmax(0,1fr));
      gap:13px; margin:18px 0;
    }

    .sd-actions button, .sd-btn {
      border:0; border-radius:9px; padding:13px 15px;
      background:var(--school-primary);
      color:white; font-weight:bold; cursor:pointer;
    }

    .sd-actions button { text-align:left; min-height:72px; }

    .sd-actions small {
      display:block; font-weight:normal;
      margin-top:6px; opacity:.85;
    }

    .sd-form-grid {
      display:grid; grid-template-columns:repeat(2,minmax(0,1fr));
      gap:12px;
    }

    .sd-field label {
      display:block; margin-bottom:6px;
      font-weight:bold; font-size:14px;
    }

    .sd-field input, .sd-field select, .sd-field textarea {
      width:100%; box-sizing:border-box; padding:12px;
      border:1px solid #dfd0d8; border-radius:8px;
      font-size:15px; background:white;
    }

    .sd-field textarea { min-height:90px; resize:vertical; }
    .sd-full { grid-column:1/-1; }
    .sd-table-wrap { overflow-x:auto; }
    .sd-table { width:100%; border-collapse:collapse; min-width:650px; }

    .sd-table th, .sd-table td {
      text-align:left; padding:11px;
      border-bottom:1px solid #eee5ea; font-size:14px;
    }

    .sd-table th { background:#fbf5f8; color:#70455b; }

    .sd-status {
      padding:12px; background:#f8edf2;
      border-radius:8px; margin:12px 0; overflow-wrap:anywhere;
    }

    .sd-btn.secondary { background:#776b75; }
    .sd-btn.danger { background:#b33c4b; }
    .sd-btn.small { padding:8px 10px; font-size:12px; margin:2px; }

    @media(max-width:800px) {
      .sd-grid { grid-template-columns:repeat(2,minmax(0,1fr)); }
      .sd-actions { grid-template-columns:repeat(2,minmax(0,1fr)); }
    }

    @media(max-width:480px) {
      .sd-content { padding:17px 12px; }
      .sd-actions { grid-template-columns:1fr; }
      .sd-form-grid { grid-template-columns:1fr; }
      .sd-full { grid-column:auto; }
      .sd-top { padding:13px; }
    }
  `;

  document.head.appendChild(style);

  // ==========================================
  // 6. LOGIN MODAL
  // ==========================================

  const modal = document.createElement("div");
  modal.id = "schoolLoginModal";

  modal.innerHTML = `
    <div class="school-modal-overlay">
      <div class="school-modal-box">
        <button type="button" class="school-close" id="loginClose">×</button>

        <h2 id="loginTitle">Login</h2>
        <p id="loginDescription">Enter your login details.</p>

        <form id="schoolLoginForm">
          <div id="loginRoleWrap" style="display:none">
            <label for="loginRole">Login Type</label>
            <select id="loginRole">
              <option value="super_admin">Super Admin</option>
              <option value="principal">Principal / Admin</option>
            </select>
          </div>

          <label id="identityLabel" for="loginIdentity">Mobile Number</label>
          <input id="loginIdentity" required autocomplete="username">

          <label id="passwordLabel" for="loginPassword">Password</label>
          <input id="loginPassword" type="password" required
            autocomplete="current-password">

          <button class="primary" id="loginSubmit" type="submit">Login Now</button>
          <div class="school-message" id="loginMessage"></div>
        </form>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  modal.hidden = true;

  const loginForm = modal.querySelector("#schoolLoginForm");
  const loginTitle = modal.querySelector("#loginTitle");
  const loginDescription = modal.querySelector("#loginDescription");
  const loginRoleWrap = modal.querySelector("#loginRoleWrap");
  const loginRole = modal.querySelector("#loginRole");
  const identityInput = modal.querySelector("#loginIdentity");
  const passwordInput = modal.querySelector("#loginPassword");
  const identityLabel = modal.querySelector("#identityLabel");
  const loginMessage = modal.querySelector("#loginMessage");
  const loginSubmit = modal.querySelector("#loginSubmit");

  let loginMode = "admin";

  function configureLogin(mode) {
    loginMode = mode;
    loginMessage.textContent = "";
    loginForm.reset();

    loginRoleWrap.style.display = mode === "admin" ? "block" : "none";

    if (mode === "admin") {
      loginTitle.textContent = "Admin Login";
      loginDescription.textContent = "Super Admin ya Principal/Admin login karein.";
      identityLabel.textContent = "Email / Mobile Number";
      identityInput.placeholder = "Enter email or mobile";
    }

    if (mode === "teacher") {
      loginTitle.textContent = "Teacher Login";
      loginDescription.textContent = "Mobile number aur password dalein.";
      identityLabel.textContent = "Mobile Number";
      identityInput.placeholder = "Enter mobile number";
    }

    if (mode === "parent") {
      loginTitle.textContent = "Parent Login";
      loginDescription.textContent = "Mobile number aur PIN dalein.";
      identityLabel.textContent = "Mobile Number";
      identityInput.placeholder = "Enter mobile number";
    }

    modal.hidden = false;
    identityInput.focus();
  }

  function closeLogin() {
    modal.hidden = true;
    loginForm.reset();
    loginMessage.textContent = "";
  }

  modal.querySelector("#loginClose").addEventListener("click", closeLogin);

  modal.querySelector(".school-modal-overlay").addEventListener("click", e => {
    if (e.target === e.currentTarget) closeLogin();
  });

  document.addEventListener("keydown", e => {
    if (e.key === "Escape" && !modal.hidden) closeLogin();
  });

  // ==========================================
  // 7. LOGIN BUTTONS
  // ==========================================

  document.querySelectorAll(".login-card").forEach(card => {
    const type = card.dataset.login;

    if (!["admin", "teacher", "parents"].includes(type)) {
      card.remove();
      return;
    }

    card.addEventListener("click", event => {
      event.preventDefault();

      if (type === "admin") configureLogin("admin");
      if (type === "teacher") configureLogin("teacher");
      if (type === "parents") configureLogin("parent");
    });
  });

  // ==========================================
  // 8. AUTH FUNCTIONS
  // ==========================================

  async function getMyProfile() {
    const { data: authData, error: authError } = await db.auth.getUser();

    if (authError || !authData?.user) {
      throw new Error("Login session verify nahi hua.");
    }

    const { data: profile, error } = await db
      .from("profiles")
      .select("id, full_name, role, phone")
      .eq("id", authData.user.id)
      .maybeSingle();

    if (error) throw new Error(error.message);
    if (!profile) throw new Error("User profile nahi mili.");

    return profile;
  }

  async function mobileLogin(phone, password) {
    const cleanPhone = normalizePhone(phone);

    if (!cleanPhone) {
      throw new Error("Sahi 10-digit mobile number dalein.");
    }

    const { data, error } = await db.functions.invoke("mobile-login", {
      body: { phone: cleanPhone, password }
    });

    if (error || !data?.access_token || !data?.refresh_token) {
      throw new Error(data?.error || error?.message || "Login failed.");
    }

    const { error: sessionError } = await db.auth.setSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token
    });

    if (sessionError) throw new Error(sessionError.message);

    return getMyProfile();
  }

  // ==========================================
  // 9. LOGIN SUBMIT
  // ==========================================

  loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    const identity = identityInput.value.trim();
    const password = passwordInput.value;

    loginSubmit.disabled = true;
    loginSubmit.textContent = "Please wait...";
    loginMessage.textContent = "Login check ho raha hai...";

    try {
      let profile;

      if (
        loginMode === "admin" &&
        loginRole.value === "super_admin"
      ) {
        const { error } = await db.auth.signInWithPassword({
          email: identity,
          password
        });

        if (error) throw new Error(error.message);

        profile = await getMyProfile();

        if (normalizeRole(profile.role) !== "super_admin") {
          throw new Error("Ye Super Admin account nahi hai.");
        }

      } else {
        profile = await mobileLogin(identity, password);

        const role = normalizeRole(profile.role);

        if (loginMode === "teacher" && role !== "teacher") {
          throw new Error("Ye Teacher account nahi hai.");
        }

        if (loginMode === "parent" && role !== "parent") {
          throw new Error("Ye Parent account nahi hai.");
        }

        if (
          loginMode === "admin" &&
          !["principal", "admin", "principal_admin"].includes(role)
        ) {
          throw new Error("Ye Principal/Admin account nahi hai.");
        }
      }

      closeLogin();
      await renderDashboard(profile);

    } catch (error) {
      console.error(error);
      loginMessage.textContent = error.message || "Login failed.";
      await db.auth.signOut();

    } finally {
      loginSubmit.disabled = false;
      loginSubmit.textContent = "Login Now";
    }
  });

  // ==========================================
  // 10. DASHBOARD
  // ==========================================

  async function getCount(table, column, value) {
    let query = db.from(table).select("*", {
      count: "exact",
      head: true
    });

    if (column && value) query = query.eq(column, value);

    const { count, error } = await query;

    if (error) {
      console.warn(table, error.message);
      return "—";
    }

    return count ?? 0;
  }

  async function renderDashboard(profile) {
    currentProfile = profile;
    dashboard?.remove();

    const role = normalizeRole(profile.role);

    const isSA = role === "super_admin";
    const isAdmin = ["principal", "admin", "principal_admin"].includes(role);
    const isTeacher = role === "teacher";
    const isParent = role === "parent";

    if (!isSA && !isAdmin && !isTeacher && !isParent) {
      await db.auth.signOut();
      throw new Error("Is account ka role allowed nahi hai.");
    }

    dashboard = document.createElement("div");
    dashboard.id = "schoolDashboard";

    dashboard.innerHTML = `
      <header class="sd-top">
        <div class="sd-brand" id="sdSchoolName"></div>
        <button class="sd-btn" id="sdLogout">Logout</button>
      </header>

      <main class="sd-content">
        <h1>${roleName(role)} Dashboard</h1>
        <p class="sd-muted" id="sdWelcome"></p>

        <section id="sdStats" class="sd-grid"></section>
        <section id="sdMenu" class="sd-actions"></section>
        <section id="sdWorkArea"></section>

        <p class="sd-muted" style="text-align:center;margin-top:35px">
          School Management System
        </p>
      </main>
    `;

    document.body.appendChild(dashboard);

    dashboard.querySelector("#sdSchoolName").textContent = SCHOOL_NAME;
    dashboard.querySelector("#sdWelcome").textContent =
      "Welcome, " + (profile.full_name || roleName(role));

    const stats = dashboard.querySelector("#sdStats");
    const menu = dashboard.querySelector("#sdMenu");

    function addStat(label, value) {
      const card = document.createElement("div");
      card.className = "sd-card";

      const name = document.createElement("span");
      name.textContent = label;

      const number = document.createElement("strong");
      number.textContent = value;

      card.append(name, number);
      stats.appendChild(card);
    }

    function addMenu(label, description, callback) {
      const button = document.createElement("button");

      button.innerHTML =
        `${escapeHTML(label)}<small>${escapeHTML(description)}</small>`;

      button.addEventListener("click", callback);
      menu.appendChild(button);
    }

    if (isSA) {
      const [students, teachers, parents, pending] = await Promise.all([
        getCount("students"),
        getCount("profiles", "role", "teacher"),
        getCount("profiles", "role", "parent"),
        getCount("admissions", "status", "pending")
      ]);

      addStat("Total Students", String(students));
      addStat("Total Teachers", String(teachers));
      addStat("Total Parents", String(parents));
      addStat("Pending Admissions", String(pending));

      addMenu("Create User Account", "Teacher, Parent, Principal/Admin", showCreateAccount);
      addMenu("Website Customization", "School name, logo, colour aur homepage badlein", showWebsiteCustomization);
      addMenu("Students", "Add, edit and manage students", showStudents);
      addMenu("Attendance", "Mark and view attendance", showAttendance);
      addMenu("Fees", "Fee records and payments", showFees);
      addMenu("Results", "Enter and view marks", showResults);
      addMenu("Notices", "Publish school notices", showNotices);
      addMenu("Teacher Assignment", "Assign classes to teachers", showTeacherAssignments);
      addMenu("Parent Linking", "Link parent with student", showParentLinking);
      addMenu("Admissions", "View admission applications", showAdmissions);

    } else if (isAdmin) {
      addStat("Total Students", String(await getCount("students")));
      addStat("Your Role", "Principal / Admin");

      addMenu("Students", "Add, edit and manage students", showStudents);
      addMenu("Attendance", "Mark and view attendance", showAttendance);
      addMenu("Fees", "Fee records and payments", showFees);
      addMenu("Results", "Enter and view marks", showResults);
      addMenu("Notices", "Publish school notices", showNotices);
      addMenu("Teacher Assignment", "Assign classes to teachers", showTeacherAssignments);
      addMenu("Parent Linking", "Link parent with student", showParentLinking);
      addMenu("Admissions", "View admission applications", showAdmissions);

    } else if (isTeacher) {
      addStat("Your Role", "Teacher");

      addMenu("My Students", "View assigned class students", showTeacherStudents);
      addMenu("Attendance", "Mark attendance", showAttendance);
      addMenu("Results", "Enter student marks", showResults);
      addMenu("Notices", "View school notices", showNotices);

    } else if (isParent) {
      addStat("Your Role", "Parent");

      addMenu("My Children", "View linked student details", showParentChildren);
      addMenu("Fees", "View children's fee records", showFees);
      addMenu("Results", "View children's results", showResults);
      addMenu("Notices", "View school notices", showNotices);
    }

    dashboard.querySelector("#sdLogout").addEventListener("click", async () => {
      const { error } = await db.auth.signOut();

      if (error) {
        showNotice(error.message);
        return;
      }

      dashboard?.remove();
      dashboard = null;
      currentProfile = null;
      showNotice("Logout successful.");
    });
  }

  // ==========================================
  // 11. WEBSITE CUSTOMIZATION
  // ==========================================

  async function showWebsiteCustomization() {
    if (!isSuperAdmin()) {
      showNotice("Sirf Super Admin website customize kar sakta hai.");
      return;
    }

    await loadPublicSchoolSettings();

    const area = setWork(`
      <div class="sd-card">
        <h2>Website Customization</h2>
        <p class="sd-muted">
          Yahan se school ki public website ka naam, logo aur homepage details badal sakte hain.
        </p>

        <form id="schoolSettingsForm">
          <div class="sd-form-grid">

            ${makeField("School Name", "customSchoolName")}

            ${makeField("Principal Name", "customPrincipal")}

            ${makeField("Contact Number", "customContact", "tel")}

            ${makeField("Academic Session", "customSession")}

            ${makeField("Logo Image URL", "customLogo", "url", false)}

            ${makeField("Tagline", "customTagline", "text", false)}

            ${makeField("Small Heading / Eyebrow", "customEyebrow", "text", false)}

            <div class="sd-field">
              <label for="customColor">Website Primary Colour</label>
              <input id="customColor" type="color" value="#a94e70">
            </div>

            <div class="sd-field sd-full">
              <label for="customAddress">School Address</label>
              <textarea id="customAddress" required></textarea>
            </div>

            <div class="sd-field sd-full">
              <label for="customHeadline">Homepage Main Heading</label>
              <textarea id="customHeadline" required></textarea>
            </div>

            <div class="sd-field sd-full">
              <label for="customDescription">Homepage Description</label>
              <textarea id="customDescription" required></textarea>
            </div>

          </div>

          <button class="sd-btn" id="saveSchoolSettings" type="submit">
            Save Website Settings
          </button>

          <div class="sd-status" id="schoolSettingsStatus" hidden></div>
        </form>
      </div>
    `);

    area.querySelector("#customSchoolName").value = settings.name || "";
    area.querySelector("#customPrincipal").value = settings.principal || "";
    area.querySelector("#customContact").value = settings.contact || "";
    area.querySelector("#customSession").value =
      settings.academicSession || "2026-2027";
    area.querySelector("#customLogo").value = settings.logoUrl || "";
    area.querySelector("#customTagline").value = settings.tagline || "";
    area.querySelector("#customEyebrow").value = settings.eyebrow || "";
    area.querySelector("#customColor").value =
      settings.primaryColor || "#a94e70";
    area.querySelector("#customAddress").value = settings.address || "";
    area.querySelector("#customHeadline").value = settings.headline || "";
    area.querySelector("#customDescription").value = settings.description || "";

    area.querySelector("#schoolSettingsForm").addEventListener("submit", async e => {
      e.preventDefault();

      if (!isSuperAdmin()) {
        statusMessage(
          "schoolSettingsStatus",
          "Sirf Super Admin website settings badal sakta hai.",
          true
        );
        return;
      }

      const schoolName = area.querySelector("#customSchoolName").value.trim();
      const principal = area.querySelector("#customPrincipal").value.trim();
      const contact = area.querySelector("#customContact").value.trim();
      const academicSession = area.querySelector("#customSession").value.trim();
      const logoUrl = area.querySelector("#customLogo").value.trim();
      const tagline = area.querySelector("#customTagline").value.trim();
      const eyebrow = area.querySelector("#customEyebrow").value.trim();
      const primaryColor = area.querySelector("#customColor").value;
      const address = area.querySelector("#customAddress").value.trim();
      const headline = area.querySelector("#customHeadline").value.trim();
      const description = area.querySelector("#customDescription").value.trim();

      if (
        !schoolName ||
        !principal ||
        !contact ||
        !academicSession ||
        !address ||
        !headline ||
        !description
      ) {
        statusMessage(
          "schoolSettingsStatus",
          "Zaroori details poori bhariye.",
          true
        );
        return;
      }

      if (!/^(?:\+91)?[6-9]\d{9}$/.test(contact.replace(/[\s-]/g, ""))) {
        statusMessage(
          "schoolSettingsStatus",
          "Sahi Indian mobile number dalein.",
          true
        );
        return;
      }

      const button = area.querySelector("#saveSchoolSettings");
      button.disabled = true;
      button.textContent = "Saving...";

      try {
        const updateData = {
          school_name: schoolName,
          principal,
          contact,
          academic_session: academicSession,
          logo_url: logoUrl || null,
          tagline,
          eyebrow,
          primary_color: primaryColor,
          address,
          headline,
          description
        };

        const { data, error } = await db
          .from("school_settings")
          .update(updateData)
          .eq("id", 1)
          .select("id")
          .maybeSingle();

        if (error) throw error;

        if (!data) {
          throw new Error(
            "Settings save nahi hui. Supabase mein school_settings ki UPDATE policy check karein."
          );
        }

        await loadPublicSchoolSettings();

        dashboard.querySelector("#sdSchoolName").textContent = SCHOOL_NAME;

        statusMessage(
          "schoolSettingsStatus",
          "Website settings successfully save ho gayi. Public website refresh karne par naye changes dikhne chahiye."
        );

        showNotice("Website settings save ho gayi.");

      } catch (error) {
        console.error(error);
        statusMessage("schoolSettingsStatus", error.message, true);

      } finally {
        button.disabled = false;
        button.textContent = "Save Website Settings";
      }
    });
  }

  // ==========================================
  // 12. CREATE USER ACCOUNTS
  // ==========================================

  function showCreateAccount() {
    if (!isSuperAdmin()) {
      showNotice("Sirf Super Admin account bana sakta hai.");
      return;
    }

    const area = setWork(`
      <div class="sd-card">
        <h2>Create New Account</h2>

        <form id="createAccountForm">
          <div class="sd-form-grid">
            ${makeField("Full Name", "newFullName")}
            ${makeField("Mobile Number", "newPhone", "tel")}

            <div class="sd-field">
              <label>Account Type</label>
              <select id="newRole">
                <option value="principal">Principal / Admin</option>
                <option value="teacher">Teacher</option>
                <option value="parent">Parent</option>
              </select>
            </div>

            ${makeField("Password / PIN", "newPassword", "password")}
          </div>

          <p class="sd-muted" id="newAccountHint">
            Password kam se kam 6 characters ka hona chahiye.
          </p>

          <button class="sd-btn" id="createAccountButton">Create Account</button>
          <div class="sd-status" id="createAccountStatus" hidden></div>
        </form>
      </div>
    `);

    const roleSelect = area.querySelector("#newRole");
    const passwordInput = area.querySelector("#newPassword");

    roleSelect.addEventListener("change", () => {
      passwordInput.value = "";

      area.querySelector("#newAccountHint").textContent =
        roleSelect.value === "parent"
          ? "Parent PIN kam se kam 6 digits ka hona chahiye."
          : "Password kam se kam 6 characters ka hona chahiye.";
    });

    area.querySelector("#createAccountForm").addEventListener("submit", async e => {
      e.preventDefault();

      const full_name = area.querySelector("#newFullName").value.trim();
      const phone = area.querySelector("#newPhone").value.trim();
      const role = roleSelect.value;
      const password = passwordInput.value;
      const button = area.querySelector("#createAccountButton");

      if (!normalizePhone(phone)) {
        statusMessage("createAccountStatus", "Sahi mobile number dalein.", true);
        return;
      }

      if (
        password.length < 6 ||
        (role === "parent" && !/^\d{6,}$/.test(password))
      ) {
        statusMessage("createAccountStatus", "Password/PIN sahi format mein dalein.", true);
        return;
      }

      button.disabled = true;
      button.textContent = "Creating...";

      try {
        const { data, error } = await db.functions.invoke("manage-school-user", {
          body: { full_name, phone, role, password }
        });

        if (error || !data?.success) {
          throw new Error(data?.error || error?.message || "Account create nahi hua.");
        }

        statusMessage("createAccountStatus", "Account successfully create ho gaya.");
        area.querySelector("#createAccountForm").reset();
        showNotice("Account successfully created.");

      } catch (error) {
        statusMessage("createAccountStatus", error.message, true);

      } finally {
        button.disabled = false;
        button.textContent = "Create Account";
      }
    });
  }

  // ==========================================
  // 13. STUDENT MANAGEMENT
  // ==========================================

  function showStudents() {
    if (!canManageStudents()) {
      showNotice("Permission nahi hai.");
      return;
    }

    const area = setWork(`
      <div class="sd-card">
        <h2>Student Management</h2>

        <form id="studentForm">
          <div class="sd-form-grid">
            ${makeField("Admission Number", "studentAdmission")}
            ${makeField("Student Full Name", "studentName")}

            <div class="sd-field">
              <label>Class</label>
              <select id="studentClass" required>
                <option value="">Select Class</option>
                ${classOptions.map(c => `<option>${escapeHTML(c)}</option>`).join("")}
              </select>
            </div>

            ${makeField("Section", "studentSection")}
            ${makeField("Academic Session", "studentSession")}
            ${makeField("Date of Birth", "studentDob", "date", false)}
          </div>

          <button class="sd-btn" type="submit" id="studentSave">Save Student</button>
          <button class="sd-btn secondary" type="button" id="studentCancel">Clear</button>
          <div class="sd-status" id="studentStatus" hidden></div>
        </form>
      </div>

      <div class="sd-card">
        <h2>Student Records</h2>

        <input id="studentSearch" placeholder="Search student..."
          style="width:100%;box-sizing:border-box;padding:12px;border:1px solid #ddd;border-radius:8px">

        <div class="sd-status" id="studentListStatus">Loading students...</div>

        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead>
              <tr>
                <th>Admission No.</th>
                <th>Name</th>
                <th>Class</th>
                <th>Section</th>
                <th>Session</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody id="studentTableBody"></tbody>
          </table>
        </div>
      </div>
    `);

    editingStudentId = null;

    area.querySelector("#studentSession").value =
      settings.academicSession || "2026-2027";

    area.querySelector("#studentCancel").addEventListener("click", () => {
      area.querySelector("#studentForm").reset();
      editingStudentId = null;
      area.querySelector("#studentSession").value =
        settings.academicSession || "2026-2027";
      area.querySelector("#studentSave").textContent = "Save Student";
    });

    area.querySelector("#studentSearch").addEventListener("input", renderStudents);
    area.querySelector("#studentForm").addEventListener("submit", saveStudent);

    loadStudents();
  }

  async function loadStudents() {
    const status = dashboard?.querySelector("#studentListStatus");
    if (!status) return;

    status.textContent = "Loading students...";

    const { data, error } = await db.from("students")
      .select("id, admission_number, full_name, class_name, section, academic_session, date_of_birth")
      .order("full_name");

    if (error) {
      status.textContent = "Students load nahi hue: " + error.message;
      return;
    }

    studentRows = data || [];
    status.textContent = "Total students: " + studentRows.length;

    renderStudents();
  }

  function renderStudents() {
    const body = dashboard?.querySelector("#studentTableBody");
    if (!body) return;

    body.replaceChildren();

    const search = dashboard.querySelector("#studentSearch").value
      .trim().toLowerCase();

    const filtered = studentRows.filter(s =>
      [s.full_name, s.admission_number, s.class_name]
        .some(v => String(v || "").toLowerCase().includes(search))
    );

    if (!filtered.length) {
      const row = addTableRow(body, ["Koi student record nahi mila."]);
      row.cells[0].colSpan = 6;
      return;
    }

    filtered.forEach(student => {
      const row = body.insertRow();

      [
        student.admission_number,
        student.full_name,
        student.class_name,
        student.section,
        student.academic_session
      ].forEach(v => row.insertCell().textContent = v || "—");

      const actions = row.insertCell();

      const edit = document.createElement("button");
      edit.className = "sd-btn small";
      edit.textContent = "Edit";
      edit.onclick = () => editStudent(student);

      const del = document.createElement("button");
      del.className = "sd-btn danger small";
      del.textContent = "Delete";
      del.onclick = () => deleteStudent(student);

      actions.append(edit, del);
    });
  }

  async function saveStudent(event) {
    event.preventDefault();

    const area = dashboard.querySelector("#sdWorkArea");
    const button = area.querySelector("#studentSave");

    const student = {
      admission_number: area.querySelector("#studentAdmission").value.trim(),
      full_name: area.querySelector("#studentName").value.trim(),
      class_name: area.querySelector("#studentClass").value,
      section: area.querySelector("#studentSection").value.trim(),
      academic_session: area.querySelector("#studentSession").value.trim(),
      date_of_birth: area.querySelector("#studentDob").value || null
    };

    if (
      !student.admission_number ||
      !student.full_name ||
      !student.class_name ||
      !student.section ||
      !student.academic_session
    ) {
      statusMessage("studentStatus", "Zaroori details bhariye.", true);
      return;
    }

    button.disabled = true;
    button.textContent = "Saving...";

    try {
      const result = editingStudentId
        ? await db.from("students").update(student).eq("id", editingStudentId)
        : await db.from("students").insert(student);

      if (result.error) throw result.error;

      editingStudentId = null;
      area.querySelector("#studentForm").reset();

      await loadStudents();
      showNotice("Student record save ho gaya.");

    } catch (error) {
      statusMessage("studentStatus", error.message, true);

    } finally {
      button.disabled = false;
      button.textContent = "Save Student";
    }
  }

  function editStudent(student) {
    const area = dashboard.querySelector("#sdWorkArea");

    editingStudentId = student.id;

    area.querySelector("#studentAdmission").value = student.admission_number || "";
    area.querySelector("#studentName").value = student.full_name || "";
    area.querySelector("#studentClass").value = student.class_name || "";
    area.querySelector("#studentSection").value = student.section || "";
    area.querySelector("#studentSession").value = student.academic_session || "";
    area.querySelector("#studentDob").value = student.date_of_birth || "";

    area.querySelector("#studentSave").textContent = "Update Student";
    area.querySelector("#studentForm").scrollIntoView({ behavior: "smooth" });
  }

  async function deleteStudent(student) {
    if (!confirm("Kya " + student.full_name + " ka record delete karna hai?")) return;

    const { error } = await db.from("students")
      .delete()
      .eq("id", student.id);

    if (error) {
      showNotice(error.message);
      return;
    }

    showNotice("Student delete ho gaya.");
    await loadStudents();
  }

  // ==========================================
  // 14. ATTENDANCE
  // ==========================================

  async function showAttendance() {
    const role = normalizeRole(currentProfile.role);
    const canMark = isSchoolAdmin() || role === "teacher";

    const area = setWork(`
      <div class="sd-card">
        <h2>Attendance Management</h2>

        ${canMark ? `
          <form id="attendanceFilterForm">
            <div class="sd-form-grid">
              <div class="sd-field">
                <label>Class</label>
                <select id="attendanceClass" required>
                  <option value="">Select Class</option>
                  ${classOptions.map(c => `<option>${escapeHTML(c)}</option>`).join("")}
                </select>
              </div>
              ${makeField("Section", "attendanceSection", "text", false)}
              ${makeField("Date", "attendanceDate", "date")}
            </div>
            <button class="sd-btn">Load Students</button>
          </form>
        ` : ""}

        <div class="sd-status" id="attendanceStatus">Select details to continue.</div>

        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead>
              <tr><th>Student</th><th>Class</th><th>Date</th><th>Status</th></tr>
            </thead>
            <tbody id="attendanceBody"></tbody>
          </table>
        </div>

        ${canMark ? `<button class="sd-btn" id="saveAttendance" hidden>Save Attendance</button>` : ""}
      </div>
    `);

    if (canMark) {
      area.querySelector("#attendanceDate").value = today();

      area.querySelector("#attendanceFilterForm").addEventListener("submit", async e => {
        e.preventDefault();
        await loadAttendanceClass();
      });

      area.querySelector("#saveAttendance").addEventListener("click", saveAttendance);

    } else {
      statusMessage(
        "attendanceStatus",
        "Attendance dekhne ke liye Parent account mein linked student details zaroori hain."
      );
    }
  }

  async function loadAttendanceClass() {
    const area = dashboard.querySelector("#sdWorkArea");
    const className = area.querySelector("#attendanceClass").value;
    const section = area.querySelector("#attendanceSection").value.trim();
    const date = area.querySelector("#attendanceDate").value;

    if (!className || !date) {
      statusMessage("attendanceStatus", "Class aur date select karein.", true);
      return;
    }

    let query = db.from("students")
      .select("id, full_name, class_name, section")
      .eq("class_name", className);

    if (section) query = query.eq("section", section);

    const { data: students, error } = await query.order("full_name");

    if (error) {
      statusMessage("attendanceStatus", error.message, true);
      return;
    }

    const { data: existing, error: attendanceError } = await db
      .from("attendance")
      .select("student_id, status")
      .eq("attendance_date", date);

    if (attendanceError) {
      statusMessage("attendanceStatus", attendanceError.message, true);
      return;
    }

    const body = area.querySelector("#attendanceBody");
    body.replaceChildren();

    (students || []).forEach(student => {
      const row = body.insertRow();

      row.insertCell().textContent = student.full_name;
      row.insertCell().textContent =
        student.class_name + " - " + (student.section || "");

      row.insertCell().textContent = date;

      const cell = row.insertCell();
      const select = document.createElement("select");
      select.dataset.studentId = student.id;

      ["present", "absent", "late", "leave"].forEach(status => {
        select.add(new Option(status, status));
      });

      const saved = (existing || []).find(a => a.student_id === student.id);
      if (saved) select.value = saved.status;

      cell.appendChild(select);
    });

    statusMessage("attendanceStatus", "Students loaded: " + (students || []).length);
    area.querySelector("#saveAttendance").hidden = false;
  }

  async function saveAttendance() {
    const area = dashboard.querySelector("#sdWorkArea");
    const date = area.querySelector("#attendanceDate").value;

    const selects = [...area.querySelectorAll("#attendanceBody select")];

    if (!selects.length) {
      showNotice("Pehle students load karein.");
      return;
    }

    const records = selects.map(select => ({
      student_id: select.dataset.studentId,
      attendance_date: date,
      status: select.value,
      marked_by: currentProfile.id
    }));

    const { error } = await db.from("attendance").upsert(records, {
      onConflict: "student_id,attendance_date"
    });

    if (error) {
      statusMessage("attendanceStatus", error.message, true);
      return;
    }

    statusMessage("attendanceStatus", "Attendance save ho gayi.");
  }

  // ==========================================
  // 15. FEES
  // ==========================================

  async function showFees() {
    const canRecord = isSchoolAdmin();

    const area = setWork(`
      ${canRecord ? `
        <div class="sd-card">
          <h2>Record Fee Payment</h2>

          <form id="feeForm">
            <div class="sd-form-grid">
              ${makeField("Student Admission Number", "feeAdmission")}
              ${makeField("Amount", "feeAmount", "number")}
              ${makeField("Payment Date", "feeDate", "date")}

              <div class="sd-field">
                <label>Fee Type</label>
                <select id="feeType">
                  <option>Tuition Fee</option>
                  <option>Admission Fee</option>
                  <option>Transport Fee</option>
                  <option>Other</option>
                </select>
              </div>

              <div class="sd-field">
                <label>Payment Mode</label>
                <select id="feeMode">
                  <option>Cash</option>
                  <option>UPI</option>
                  <option>Bank Transfer</option>
                  <option>Cheque</option>
                </select>
              </div>

              ${makeField("Receipt Number", "feeReceipt", "text", false)}

              <div class="sd-field sd-full">
                <label>Notes</label>
                <textarea id="feeNotes"></textarea>
              </div>
            </div>

            <button class="sd-btn">Save Payment</button>
            <div class="sd-status" id="feeStatus" hidden></div>
          </form>
        </div>
      ` : ""}

      <div class="sd-card">
        <h2>Fee Records</h2>
        <div class="sd-status" id="feeListStatus">Loading...</div>
        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead>
              <tr>
                <th>Student ID</th><th>Amount</th><th>Date</th>
                <th>Fee Type</th><th>Mode</th><th>Receipt</th>
              </tr>
            </thead>
            <tbody id="feeBody"></tbody>
          </table>
        </div>
      </div>
    `);

    if (canRecord) {
      area.querySelector("#feeDate").value = today();

      area.querySelector("#feeForm").addEventListener("submit", async e => {
        e.preventDefault();

        const admission = area.querySelector("#feeAdmission").value.trim();
        const amount = Number(area.querySelector("#feeAmount").value);

        if (!amount || amount <= 0) {
          statusMessage("feeStatus", "Valid amount dalein.", true);
          return;
        }

        const { data: student, error: studentError } = await db.from("students")
          .select("id, academic_session")
          .eq("admission_number", admission)
          .maybeSingle();

        if (studentError || !student) {
          statusMessage("feeStatus", studentError?.message || "Student nahi mila.", true);
          return;
        }

        const record = {
          student_id: student.id,
          amount,
          payment_date: area.querySelector("#feeDate").value,
          fee_type: area.querySelector("#feeType").value,
          payment_mode: area.querySelector("#feeMode").value,
          receipt_number: area.querySelector("#feeReceipt").value.trim() || null,
          notes: area.querySelector("#feeNotes").value.trim() || null,
          description: area.querySelector("#feeNotes").value.trim() || null,
          academic_session: student.academic_session,
          recorded_by: currentProfile.id
        };

        const { error } = await db.from("fee_payments").insert(record);

        if (error) {
          statusMessage("feeStatus", error.message, true);
          return;
        }

        statusMessage("feeStatus", "Payment save ho gaya.");
        area.querySelector("#feeForm").reset();
        area.querySelector("#feeDate").value = today();

        await loadFeeRecords();
      });
    }

    await loadFeeRecords();
  }

  async function loadFeeRecords() {
    const area = dashboard.querySelector("#sdWorkArea");
    const status = area.querySelector("#feeListStatus");
    const body = area.querySelector("#feeBody");

    const role = normalizeRole(currentProfile.role);
    let ids = null;

    if (role === "parent") {
      const { data, error } = await db.from("parent_students")
        .select("student_id")
        .eq("parent_id", currentProfile.id);

      if (error) {
        status.textContent = error.message;
        return;
      }

      ids = (data || []).map(x => x.student_id);
    }

    let query = db.from("fee_payments")
      .select("student_id, amount, payment_date, fee_type, payment_mode, receipt_number")
      .order("payment_date", { ascending: false })
      .limit(200);

    if (ids) query = query.in("student_id", ids);

    const { data, error } = await query;

    if (error) {
      status.textContent = error.message;
      return;
    }

    body.replaceChildren();

    (data || []).forEach(fee => {
      addTableRow(body, [
        fee.student_id,
        fee.amount,
        fee.payment_date,
        fee.fee_type,
        fee.payment_mode,
        fee.receipt_number
      ]);
    });

    status.textContent = "Fee records: " + (data || []).length;
  }

  // ==========================================
  // 16. RESULTS
  // ==========================================

  async function showResults() {
    const canEnter = isSchoolAdmin() ||
      normalizeRole(currentProfile.role) === "teacher";

    const area = setWork(`
      ${canEnter ? `
        <div class="sd-card">
          <h2>Enter Student Result</h2>

          <form id="resultForm">
            <div class="sd-form-grid">
              ${makeField("Student Admission Number", "resultAdmission")}
              ${makeField("Exam Name", "resultExam")}
              ${makeField("Subject", "resultSubject")}
              ${makeField("Marks Obtained", "resultMarks", "number")}
              ${makeField("Total Marks", "resultTotal", "number")}
              ${makeField("Academic Session", "resultSession")}
            </div>

            <button class="sd-btn">Save Result</button>
            <div class="sd-status" id="resultStatus" hidden></div>
          </form>
        </div>
      ` : ""}

      <div class="sd-card">
        <h2>Student Results</h2>
        <div class="sd-status" id="resultListStatus">Loading...</div>

        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead>
              <tr>
                <th>Student ID</th><th>Exam</th><th>Subject</th>
                <th>Marks</th><th>Total</th><th>Session</th>
              </tr>
            </thead>
            <tbody id="resultBody"></tbody>
          </table>
        </div>
      </div>
    `);

    if (canEnter) {
      area.querySelector("#resultSession").value =
        settings.academicSession || "2026-2027";

      area.querySelector("#resultForm").addEventListener("submit", async e => {
        e.preventDefault();

        const admission = area.querySelector("#resultAdmission").value.trim();
        const marks = Number(area.querySelector("#resultMarks").value);
        const total = Number(area.querySelector("#resultTotal").value);

        if (!Number.isFinite(marks) || !Number.isFinite(total) ||
            total <= 0 || marks < 0 || marks > total) {
          statusMessage("resultStatus", "Marks check karein.", true);
          return;
        }

        const { data: student, error: studentError } = await db.from("students")
          .select("id")
          .eq("admission_number", admission)
          .maybeSingle();

        if (studentError || !student) {
          statusMessage("resultStatus", studentError?.message || "Student nahi mila.", true);
          return;
        }

        const record = {
          student_id: student.id,
          exam_name: area.querySelector("#resultExam").value.trim(),
          subject: area.querySelector("#resultSubject").value.trim(),
          marks_obtained: marks,
          total_marks: total,
          academic_session: area.querySelector("#resultSession").value.trim(),
          recorded_by: currentProfile.id
        };

        const { error } = await db.from("results").insert(record);

        if (error) {
          statusMessage("resultStatus", error.message, true);
          return;
        }

        statusMessage("resultStatus", "Result save ho gaya.");
        area.querySelector("#resultForm").reset();
        area.querySelector("#resultSession").value =
          settings.academicSession || "2026-2027";

        await loadResults();
      });
    }

    await loadResults();
  }

  async function loadResults() {
    const area = dashboard.querySelector("#sdWorkArea");
    const status = area.querySelector("#resultListStatus");
    const body = area.querySelector("#resultBody");

    const { data, error } = await db.from("results")
      .select("student_id, exam_name, subject, marks_obtained, total_marks, academic_session")
      .limit(300);

    if (error) {
      status.textContent = error.message;
      return;
    }

    body.replaceChildren();

    (data || []).forEach(r => {
      addTableRow(body, [
        r.student_id,
        r.exam_name,
        r.subject,
        r.marks_obtained,
        r.total_marks,
        r.academic_session
      ]);
    });

    status.textContent = "Results: " + (data || []).length;
  }

  // ==========================================
  // 17. NOTICES
  // ==========================================

  async function showNotices() {
    const canPublish = isSchoolAdmin();

    const area = setWork(`
      ${canPublish ? `
        <div class="sd-card">
          <h2>Publish School Notice</h2>

          <form id="noticeForm">
            <div class="sd-form-grid">
              ${makeField("Notice Title", "noticeTitle")}

              <div class="sd-field">
                <label>Audience</label>
                <select id="noticeAudience">
                  <option value="all">Everyone</option>
                  <option value="parents">Parents</option>
                  <option value="teachers">Teachers</option>
                </select>
              </div>

              <div class="sd-field sd-full">
                <label>Notice Message</label>
                <textarea id="noticeMessage" required></textarea>
              </div>
            </div>

            <button class="sd-btn">Publish Notice</button>
            <div class="sd-status" id="noticeStatus" hidden></div>
          </form>
        </div>
      ` : ""}

      <div class="sd-card">
        <h2>School Notices</h2>
        <div class="sd-status" id="noticeListStatus">Loading...</div>
        <div id="noticeList"></div>
      </div>
    `);

    if (canPublish) {
      area.querySelector("#noticeForm").addEventListener("submit", async e => {
        e.preventDefault();

        const record = {
          title: area.querySelector("#noticeTitle").value.trim(),
          message: area.querySelector("#noticeMessage").value.trim(),
          audience: area.querySelector("#noticeAudience").value,
          created_by: currentProfile.id
        };

        const { error } = await db.from("notices").insert(record);

        if (error) {
          statusMessage("noticeStatus", error.message, true);
          return;
        }

        statusMessage("noticeStatus", "Notice publish ho gaya.");
        area.querySelector("#noticeForm").reset();

        await loadNotices();
      });
    }

    await loadNotices();
  }

  async function loadNotices() {
    const area = dashboard.querySelector("#sdWorkArea");
    const status = area.querySelector("#noticeListStatus");
    const list = area.querySelector("#noticeList");

    const role = normalizeRole(currentProfile.role);

    const { data, error } = await db.from("notices")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      status.textContent = error.message;
      return;
    }

    list.replaceChildren();

    const allowed = (data || []).filter(n =>
      !n.audience ||
      n.audience === "all" ||
      (role === "parent" && n.audience === "parents") ||
      (role === "teacher" && n.audience === "teachers") ||
      isSchoolAdmin()
    );

    allowed.forEach(n => {
      const card = document.createElement("div");
      card.className = "sd-card";

      const title = document.createElement("h3");
      title.textContent = n.title || "School Notice";

      const message = document.createElement("p");
      message.textContent = n.message || "";

      const date = document.createElement("small");
      date.textContent = n.created_at
        ? new Date(n.created_at).toLocaleString("en-IN")
        : "";

      card.append(title, message, date);
      list.appendChild(card);
    });

    status.textContent = "Notices: " + allowed.length;
  }

  // ==========================================
  // 18. TEACHER ASSIGNMENTS
  // ==========================================

  async function showTeacherAssignments() {
    if (!isSchoolAdmin()) {
      showNotice("Permission nahi hai.");
      return;
    }

    const area = setWork(`
      <div class="sd-card">
        <h2>Assign Teacher to Class</h2>

        <form id="assignmentForm">
          <div class="sd-form-grid">
            <div class="sd-field">
              <label>Teacher</label>
              <select id="assignmentTeacher" required>
                <option value="">Loading...</option>
              </select>
            </div>

            <div class="sd-field">
              <label>Class</label>
              <select id="assignmentClass" required>
                <option value="">Select Class</option>
                ${classOptions.map(c => `<option>${escapeHTML(c)}</option>`).join("")}
              </select>
            </div>

            ${makeField("Section (optional)", "assignmentSection", "text", false)}
          </div>

          <button class="sd-btn">Assign Teacher</button>
          <div class="sd-status" id="assignmentStatus" hidden></div>
        </form>
      </div>

      <div class="sd-card">
        <h2>Current Assignments</h2>
        <div class="sd-status" id="assignmentListStatus">Loading...</div>
        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead><tr><th>Teacher</th><th>Class</th><th>Section</th></tr></thead>
            <tbody id="assignmentBody"></tbody>
          </table>
        </div>
      </div>
    `);

    const { data: teachers, error } = await db.from("profiles")
      .select("id, full_name, phone")
      .eq("role", "teacher")
      .order("full_name");

    if (error) {
      statusMessage("assignmentStatus", error.message, true);
      return;
    }

    const select = area.querySelector("#assignmentTeacher");
    select.replaceChildren();
    select.add(new Option("Select Teacher", ""));

    (teachers || []).forEach(t => {
      select.add(new Option(
        `${t.full_name || "Teacher"} (${t.phone || ""})`,
        t.id
      ));
    });

    area.querySelector("#assignmentForm").addEventListener("submit", async e => {
      e.preventDefault();

      const record = {
        teacher_id: select.value,
        class_name: area.querySelector("#assignmentClass").value,
        section: area.querySelector("#assignmentSection").value.trim() || null
      };

      const { error } = await db.from("teacher_class_assignments").insert(record);

      if (error) {
        statusMessage("assignmentStatus", error.message, true);
        return;
      }

      statusMessage("assignmentStatus", "Teacher assign ho gaya.");
      await loadAssignments();
    });

    await loadAssignments();
  }

  async function loadAssignments() {
    const area = dashboard.querySelector("#sdWorkArea");
    const status = area.querySelector("#assignmentListStatus");
    const body = area.querySelector("#assignmentBody");

    const { data, error } = await db.from("teacher_class_assignments")
      .select("teacher_id, class_name, section")
      .order("class_name");

    if (error) {
      status.textContent = error.message;
      return;
    }

    const ids = [...new Set((data || []).map(x => x.teacher_id))];
    let profiles = [];

    if (ids.length) {
      const result = await db.from("profiles")
        .select("id, full_name")
        .in("id", ids);

      if (!result.error) profiles = result.data || [];
    }

    body.replaceChildren();

    (data || []).forEach(a => {
      const teacher = profiles.find(p => p.id === a.teacher_id);

      addTableRow(body, [
        teacher?.full_name || a.teacher_id,
        a.class_name,
        a.section || "All"
      ]);
    });

    status.textContent = "Assignments: " + (data || []).length;
  }

  // ==========================================
  // 19. PARENT LINKING
  // ==========================================

  async function showParentLinking() {
    if (!isSchoolAdmin()) {
      showNotice("Permission nahi hai.");
      return;
    }

    const area = setWork(`
      <div class="sd-card">
        <h2>Link Parent with Student</h2>

        <form id="parentLinkForm">
          <div class="sd-form-grid">
            ${makeField("Parent Mobile Number", "linkParentPhone", "tel")}
            ${makeField("Student Admission Number", "linkStudentAdmission")}
          </div>

          <button class="sd-btn">Link Parent and Student</button>
          <div class="sd-status" id="parentLinkStatus" hidden></div>
        </form>
      </div>
    `);

    area.querySelector("#parentLinkForm").addEventListener("submit", async e => {
      e.preventDefault();

      const phone = normalizePhone(
        area.querySelector("#linkParentPhone").value
      );

      const admission = area.querySelector("#linkStudentAdmission").value.trim();

      if (!phone) {
        statusMessage("parentLinkStatus", "Mobile number check karein.", true);
        return;
      }

      const { data: parent, error: parentError } = await db.from("profiles")
        .select("id, role")
        .eq("phone", phone)
        .maybeSingle();

      if (parentError || !parent ||
          normalizeRole(parent.role) !== "parent") {
        statusMessage("parentLinkStatus", "Parent account nahi mila.", true);
        return;
      }

      const { data: student, error: studentError } = await db.from("students")
        .select("id, full_name")
        .eq("admission_number", admission)
        .maybeSingle();

      if (studentError || !student) {
        statusMessage("parentLinkStatus", "Student nahi mila.", true);
        return;
      }

      const { error } = await db.from("parent_students").upsert({
        parent_id: parent.id,
        student_id: student.id
      }, {
        onConflict: "parent_id,student_id",
        ignoreDuplicates: true
      });

      if (error) {
        statusMessage("parentLinkStatus", error.message, true);
        return;
      }

      statusMessage(
        "parentLinkStatus",
        "Parent " + student.full_name + " se link ho gaya."
      );
    });
  }

  // ==========================================
  // 20. TEACHER STUDENTS
  // ==========================================

  async function showTeacherStudents() {
    const area = setWork(`
      <div class="sd-card">
        <h2>My Assigned Students</h2>
        <div class="sd-status" id="teacherStudentStatus">Loading...</div>

        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead><tr><th>Name</th><th>Class</th><th>Section</th></tr></thead>
            <tbody id="teacherStudentBody"></tbody>
          </table>
        </div>
      </div>
    `);

    const status = area.querySelector("#teacherStudentStatus");
    const body = area.querySelector("#teacherStudentBody");

    const { data: assignments, error } = await db
      .from("teacher_class_assignments")
      .select("class_name, section")
      .eq("teacher_id", currentProfile.id);

    if (error) {
      status.textContent = error.message;
      return;
    }

    if (!assignments?.length) {
      status.textContent = "Abhi koi class assign nahi hai.";
      return;
    }

    const { data: students, error: studentError } = await db.from("students")
      .select("full_name, class_name, section")
      .order("full_name");

    if (studentError) {
      status.textContent = studentError.message;
      return;
    }

    const allowed = (students || []).filter(student =>
      assignments.some(a =>
        a.class_name === student.class_name &&
        (!a.section || a.section === student.section)
      )
    );

    allowed.forEach(s => {
      addTableRow(body, [s.full_name, s.class_name, s.section]);
    });

    status.textContent = "Assigned students: " + allowed.length;
  }

  // ==========================================
  // 21. PARENT CHILDREN
  // ==========================================

  async function showParentChildren() {
    const area = setWork(`
      <div class="sd-card">
        <h2>My Children</h2>
        <div class="sd-status" id="parentChildStatus">Loading...</div>

        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead>
              <tr>
                <th>Admission No.</th><th>Name</th><th>Class</th><th>Section</th>
              </tr>
            </thead>
            <tbody id="parentChildBody"></tbody>
          </table>
        </div>
      </div>
    `);

    const status = area.querySelector("#parentChildStatus");
    const body = area.querySelector("#parentChildBody");

    const { data: links, error } = await db.from("parent_students")
      .select("student_id")
      .eq("parent_id", currentProfile.id);

    if (error) {
      status.textContent = error.message;
      return;
    }

    if (!links?.length) {
      status.textContent = "Abhi koi student link nahi hai.";
      return;
    }

    const ids = links.map(x => x.student_id);

    const { data: students, error: studentError } = await db.from("students")
      .select("admission_number, full_name, class_name, section")
      .in("id", ids);

    if (studentError) {
      status.textContent = studentError.message;
      return;
    }

    (students || []).forEach(s => {
      addTableRow(body, [
        s.admission_number,
        s.full_name,
        s.class_name,
        s.section
      ]);
    });

    status.textContent = "Linked children: " + (students || []).length;
  }

  // ==========================================
  // 22. ADMISSIONS
  // ==========================================

  async function showAdmissions() {
    if (!isSchoolAdmin()) {
      showNotice("Permission nahi hai.");
      return;
    }

    const area = setWork(`
      <div class="sd-card">
        <h2>Admission Applications</h2>
        <div class="sd-status" id="admissionStatus">Loading...</div>

        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead>
              <tr>
                <th>Student</th><th>Parent</th><th>Phone</th>
                <th>Class</th><th>Status</th><th>Update</th>
              </tr>
            </thead>
            <tbody id="admissionBody"></tbody>
          </table>
        </div>
      </div>
    `);

    const status = area.querySelector("#admissionStatus");
    const body = area.querySelector("#admissionBody");

    const { data, error } = await db.from("admissions")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(200);

    if (error) {
      status.textContent = error.message;
      return;
    }

    (data || []).forEach(admission => {
      const row = body.insertRow();

      [
        admission.student_name,
        admission.parent_name,
        admission.phone,
        admission.class_applied,
        admission.status
      ].forEach(v => row.insertCell().textContent = v || "—");

      const cell = row.insertCell();
      const select = document.createElement("select");

      ["pending", "approved", "rejected"].forEach(s => {
        select.add(new Option(s, s));
      });

      select.value = admission.status || "pending";

      const button = document.createElement("button");
      button.className = "sd-btn small";
      button.textContent = "Save";

      button.onclick = async () => {
        const { error: updateError } = await db.from("admissions")
          .update({ status: select.value })
          .eq("id", admission.id);

        if (updateError) {
          showNotice(updateError.message);
        } else {
          showNotice("Admission status update ho gaya.");
        }
      };

      cell.append(select, button);
    });

    status.textContent = "Applications: " + (data || []).length;
  }

  // ==========================================
  // 23. SESSION RESTORE
  // ==========================================

  db.auth.onAuthStateChange(event => {
    if (event === "SIGNED_OUT" && dashboard) {
      dashboard.remove();
      dashboard = null;
      currentProfile = null;
    }
  });

  async function restoreSession() {
    const { data, error } = await db.auth.getSession();

    if (error || !data?.session) return;

    try {
      const profile = await getMyProfile();
      await renderDashboard(profile);
    } catch (error) {
      console.warn("Session restore failed:", error.message);
      await db.auth.signOut();
    }
  }

  // Pehle school settings load hongi, phir login session restore hoga.
  loadPublicSchoolSettings().then(() => {
    restoreSession();
  });

  console.log("School website initialized. Student login is disabled.");

})();
