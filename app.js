
(() => {
  "use strict";

  // =====================================
  // 1. SCHOOL SETTINGS
  // =====================================

  const settings = window.SCHOOL_SETTINGS || {};

  document.querySelectorAll("[data-school-name]").forEach(el => {
    el.textContent = settings.name || "Your School Name";
  });

  const textMap = {
    "[data-tagline]": settings.tagline,
    "[data-eyebrow]": settings.eyebrow,
    "[data-headline]": settings.headline,
    "[data-description]": settings.description
  };

  Object.entries(textMap).forEach(([selector, value]) => {
    const el = document.querySelector(selector);
    if (el && value) el.textContent = value;
  });

  const contact = document.querySelector(".contact-pill");
  if (contact && settings.phone) {
    contact.href = `tel:${settings.phone}`;
  }

  document.getElementById("menuButton")?.addEventListener("click", () => {
    document.getElementById("mobileNav")?.classList.toggle("open");
  });

  // =====================================
  // 2. SUPABASE
  // =====================================

  const config = window.SUPABASE_CONFIG;

  if (!window.supabase || !config?.url || !config?.anonKey) {
    alert("Supabase settings nahi mile. config.js check karein.");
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

  // =====================================
  // 3. COMMON HELPERS
  // =====================================

  const notice = document.getElementById("notice");

  function showNotice(message) {
    if (!notice) {
      alert(message);
      return;
    }

    notice.textContent = message;
    notice.classList.add("show");

    setTimeout(() => notice.classList.remove("show"), 4000);
  }

  function normalizeRole(role) {
    return String(role || "")
      .trim()
      .toLowerCase()
      .replace(/[\s-]+/g, "_");
  }

  function isPrincipalAdmin(role) {
    return ["principal", "admin", "principal_admin"].includes(
      normalizeRole(role)
    );
  }

  function canManageStudents(role) {
    return normalizeRole(role) === "super_admin" ||
      isPrincipalAdmin(role);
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

  function normalizePhone(phone) {
    const digits = String(phone || "").replace(/\D/g, "");

    if (digits.length === 10) return "+91" + digits;

    if (digits.length === 12 && digits.startsWith("91")) {
      return "+" + digits;
    }

    return null;
  }

  // =====================================
  // 4. DESIGN
  // =====================================

  const style = document.createElement("style");

  style.textContent = `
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
      border:0; border-radius:10px; background:#bd7895;
      color:white; font-size:16px; font-weight:bold; cursor:pointer;
    }

    .school-modal-box button:disabled { opacity:.6; }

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

    .sd-brand { font-size:20px; font-weight:bold; color:#9d5275; }
    .sd-content { max-width:1200px; margin:auto; padding:25px 18px; }
    .sd-content h1 { font-size:26px; }
    .sd-muted { color:#766b75; }

    .sd-grid {
      display:grid; grid-template-columns:repeat(3,minmax(0,1fr));
      gap:14px; margin:22px 0;
    }

    .sd-card {
      background:white; border-radius:13px; padding:18px;
      box-shadow:0 3px 14px #00000008; min-width:0;
      margin-bottom:16px;
    }

    .sd-card strong {
      display:block; color:#a94e70;
      font-size:24px; margin-top:8px;
    }

    .sd-actions {
      display:grid; grid-template-columns:repeat(3,minmax(0,1fr));
      gap:13px; margin:18px 0;
    }

    .sd-actions button, .sd-btn {
      border:0; border-radius:9px; padding:13px 15px;
      background:#a94e70; color:white; font-weight:bold;
      cursor:pointer;
    }

    .sd-actions button { text-align:left; min-height:72px; }
    .sd-actions small {
      display:block; font-weight:normal;
      margin-top:6px; opacity:.85;
    }

    .sd-btn.secondary { background:#776b75; }
    .sd-btn.danger { background:#b33c4b; }
    .sd-btn.small { padding:8px 10px; font-size:12px; margin:2px; }

    .sd-form-grid {
      display:grid; grid-template-columns:repeat(2,minmax(0,1fr));
      gap:12px;
    }

    .sd-field label {
      display:block; margin-bottom:6px;
      font-weight:bold; font-size:14px;
    }

    .sd-field input, .sd-field select {
      width:100%; box-sizing:border-box; padding:12px;
      border:1px solid #dfd0d8; border-radius:8px;
      font-size:15px; background:white;
    }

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

    .sd-hidden { display:none !important; }

    @media(max-width:700px) {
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

  // =====================================
  // 5. LOGIN MODAL
  // =====================================

  const modal = document.createElement("div");
  modal.id = "schoolLoginModal";

  modal.innerHTML = `
    <div class="school-modal-overlay">
      <div class="school-modal-box">

        <button type="button" class="school-close" id="loginClose">×</button>

        <h2 id="loginTitle">Login</h2>
        <p id="loginDescription">Enter your login details.</p>

        <form id="schoolLoginForm">

          <div id="loginRoleWrap" class="sd-hidden">
            <label for="loginRole">Login Type</label>
            <select id="loginRole">
              <option value="super_admin">Super Admin</option>
              <option value="principal">Principal / Admin</option>
            </select>
          </div>

          <label id="identityLabel" for="loginIdentity">Mobile Number</label>
          <input id="loginIdentity" required autocomplete="username"
            placeholder="Enter mobile number">

          <label id="passwordLabel" for="loginPassword">Password</label>
          <input id="loginPassword" type="password" required
            autocomplete="current-password" placeholder="Enter password">

          <button class="primary" id="loginSubmit" type="submit">Login Now</button>
          <div class="school-message" id="loginMessage" role="status"></div>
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
  const passwordLabel = modal.querySelector("#passwordLabel");
  const loginMessage = modal.querySelector("#loginMessage");
  const loginSubmit = modal.querySelector("#loginSubmit");

  let loginMode = "super_admin";

  function configureLogin(mode) {
    loginMode = mode;
    loginMessage.textContent = "";
    loginForm.reset();

    loginRoleWrap.classList.toggle("sd-hidden", mode !== "admin");

    if (mode === "super_admin" || mode === "admin") {
      loginTitle.textContent = "Admin Login";
      loginDescription.textContent = "Login using your account details.";
      identityLabel.textContent = "Email / Mobile Number";
      identityInput.placeholder = "Enter email or mobile number";
      identityInput.type = "text";
      passwordLabel.textContent = "Password";
    }

    if (mode === "teacher") {
      loginTitle.textContent = "Teacher Login";
      loginDescription.textContent = "Login using mobile number and password.";
      identityLabel.textContent = "Mobile Number";
      identityInput.placeholder = "Enter 10-digit mobile number";
      identityInput.type = "tel";
      passwordLabel.textContent = "Password";
    }

    if (mode === "parent") {
      loginTitle.textContent = "Parent Login";
      loginDescription.textContent = "Login using mobile number and PIN.";
      identityLabel.textContent = "Mobile Number";
      identityInput.placeholder = "Enter 10-digit mobile number";
      identityInput.type = "tel";
      passwordLabel.textContent = "6-digit PIN";
    }

    if (mode === "student") {
      loginTitle.textContent = "Student Login";
      loginDescription.textContent =
        "Login using your Student Login Number and 6-digit PIN.";
      identityLabel.textContent = "Student Login Number";
      identityInput.placeholder = "Enter Student Login Number";
      identityInput.type = "text";
      passwordLabel.textContent = "6-digit PIN";
    }

    modal.hidden = false;
    identityInput.focus();
  }

  function openLogin(mode) {
    configureLogin(mode);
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

  loginRole.addEventListener("change", () => {
    loginMessage.textContent = "";
    identityInput.value = "";
    passwordInput.value = "";

    if (loginRole.value === "super_admin") {
      identityLabel.textContent = "Email Address";
      identityInput.placeholder = "Enter Super Admin email";
    } else {
      identityLabel.textContent = "Mobile Number";
      identityInput.placeholder = "Enter mobile number";
    }
  });

  document.querySelectorAll(".login-card").forEach(card => {
    card.addEventListener("click", event => {
      event.preventDefault();

      const type = card.dataset.login;

      if (type === "admin") openLogin("admin");
      if (type === "teacher") openLogin("teacher");
      if (type === "parents") openLogin("parent");
      if (type === "student") openLogin("student");
    });
  });

  // Student Login Card automatically add hoga
  const loginGrid = document.querySelector(".login-grid");

  if (loginGrid && !document.querySelector('[data-login="student"]')) {
    const studentCard = document.createElement("a");

    studentCard.className = "login-card";
    studentCard.href = "#student";
    studentCard.dataset.login = "student";

    studentCard.innerHTML = `
      <div style="font-size:42px">🎓</div>
      <strong>Student Login</strong>
      <span class="login-button">Login Now <b>→</b></span>
    `;

    studentCard.addEventListener("click", event => {
      event.preventDefault();
      openLogin("student");
    });

    loginGrid.appendChild(studentCard);
  }

  // =====================================
  // 6. AUTHENTICATION
  // =====================================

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

    if (error) {
      throw new Error(data?.error || error.message || "Mobile login failed.");
    }

    if (!data?.access_token || !data?.refresh_token) {
      throw new Error(data?.error || "Login token nahi mila.");
    }

    const { error: sessionError } = await db.auth.setSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token
    });

    if (sessionError) throw new Error(sessionError.message);

    return await getMyProfile();
  }

  async function studentLogin(loginNumber, pin) {
    const cleanNumber = loginNumber.trim().toUpperCase();

    if (!/^[A-Z0-9_-]{3,30}$/.test(cleanNumber)) {
      throw new Error("Student Login Number sahi format mein dalein.");
    }

    if (!/^\d{6}$/.test(pin)) {
      throw new Error("Student PIN 6 digits ka hona chahiye.");
    }

    const { data, error } = await db.functions.invoke("student-login", {
      body: {
        login_number: cleanNumber,
        pin: pin
      }
    });

    if (error || !data?.access_token || !data?.refresh_token) {
      throw new Error(
        data?.error || error?.message || "Student login failed."
      );
    }

    const { error: sessionError } = await db.auth.setSession({
      access_token: data.access_token,
      refresh_token: data.refresh_token
    });

    if (sessionError) throw new Error(sessionError.message);

    const profile = await getMyProfile();

    if (normalizeRole(profile.role) !== "student") {
      throw new Error("Ye Student account nahi hai.");
    }

    return profile;
  }

  loginForm.addEventListener("submit", async event => {
    event.preventDefault();

    const identity = identityInput.value.trim();
    const password = passwordInput.value;

    if (!identity || !password) {
      loginMessage.textContent = "Dono details bharna zaroori hai.";
      return;
    }

    loginSubmit.disabled = true;
    loginSubmit.textContent = "Please wait...";
    loginMessage.textContent = "Login check ho raha hai...";

    try {
      let profile;

      // Student login
      if (loginMode === "student") {
        profile = await studentLogin(identity, password);

      // Super Admin login
      } else if (
        loginMode === "super_admin" ||
        (loginMode === "admin" && loginRole.value === "super_admin")
      ) {
        const { error } = await db.auth.signInWithPassword({
          email: identity,
          password
        });

        if (error) throw new Error(error.message);

        profile = await getMyProfile();

        if (normalizeRole(profile.role) !== "super_admin") {
          throw new Error("Ye account Super Admin nahi hai.");
        }

      // Principal, Admin, Teacher and Parent login
      } else {
        profile = await mobileLogin(identity, password);

        const role = normalizeRole(profile.role);

        if (loginMode === "teacher" && role !== "teacher") {
          throw new Error("Ye Teacher account nahi hai.");
        }

        if (loginMode === "parent" && role !== "parent") {
          throw new Error("Ye Parent account nahi hai.");
        }

        if (loginMode === "admin" && !isPrincipalAdmin(role)) {
          throw new Error("Ye Principal/Admin account nahi hai.");
        }
      }

      closeLogin();
      await renderDashboard(profile);

    } catch (error) {
      console.error("Login error:", error);
      loginMessage.textContent = error.message || "Login nahi ho paya.";

      await db.auth.signOut();

    } finally {
      loginSubmit.disabled = false;
      loginSubmit.textContent = "Login Now";
    }
  });

  // =====================================
  // 7. DASHBOARD COUNTS
  // =====================================

  async function getCount(table, column, value) {
    let query = db.from(table).select("*", {
      count: "exact",
      head: true
    });

    if (column && value) query = query.eq(column, value);

    const { count, error } = await query;

    if (error) {
      console.warn("Count unavailable:", table, error.message);
      return "—";
    }

    return count ?? 0;
  }

  // =====================================
  // 8. DASHBOARD
  // =====================================

  let dashboard = null;
  let studentRows = [];
  let editingStudentId = null;
  let currentProfile = null;

  const classOptions = [
    "Nursery", "LKG", "UKG",
    "1", "2", "3", "4", "5",
    "6", "7", "8", "9", "10"
  ];

  async function renderDashboard(profile) {
    document.getElementById("schoolDashboard")?.remove();

    const role = normalizeRole(profile.role);
    const isSA = role === "super_admin";
    const isAdmin = isPrincipalAdmin(role);
    const isTeacher = role === "teacher";
    const isParent = role === "parent";
    const isStudent = role === "student";

    dashboard = document.createElement("div");
    dashboard.id = "schoolDashboard";

    const roleName = isSA ? "Super Admin" :
      isAdmin ? "Principal / Admin" :
      isTeacher ? "Teacher" :
      isParent ? "Parent" : "Student";

    dashboard.innerHTML = `
      <header class="sd-top">
        <div class="sd-brand" id="sdSchoolName"></div>
        <button class="sd-btn" id="sdLogout">Logout</button>
      </header>

      <main class="sd-content">
        <h1>${roleName} Dashboard</h1>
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

    dashboard.querySelector("#sdSchoolName").textContent =
      settings.name || "School Management";

    dashboard.querySelector("#sdWelcome").textContent =
      "Welcome, " + (profile.full_name || roleName);

    const stats = dashboard.querySelector("#sdStats");
    const menu = dashboard.querySelector("#sdMenu");

    function addStat(label, value) {
      const card = document.createElement("div");
      card.className = "sd-card";

      const span = document.createElement("span");
      span.textContent = label;

      const strong = document.createElement("strong");
      strong.textContent = value;

      card.append(span, strong);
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
      const [students, teachers, parents, admissions] =
        await Promise.all([
          getCount("students"),
          getCount("profiles", "role", "teacher"),
          getCount("profiles", "role", "parent"),
          getCount("admissions", "status", "pending")
        ]);

      addStat("Total Students", String(students));
      addStat("Total Teachers", String(teachers));
      addStat("Total Parents", String(parents));
      addStat("Pending Admissions", String(admissions));

      addMenu(
        "Create User Account",
        "Teacher, Parent, Principal/Admin",
        showCreateAccount
      );

      addMenu(
        "Students",
        "Add, edit, delete and create student login",
        showStudents
      );

      addMenu(
        "Refresh Dashboard",
        "Update dashboard counts",
        () => renderDashboard(profile)
      );

    } else if (isAdmin) {
      const students = await getCount("students");

      addStat("Total Students", String(students));
      addStat("Your Role", "Principal / Admin");

      addMenu(
        "Students",
        "Add, edit, delete and create student login",
        showStudents
      );

      addMenu("Attendance", "Attendance module", () =>
        showWorkMessage("Attendance module abhi activate hona baaki hai."));

      addMenu("Fees", "Fee management module", () =>
        showWorkMessage("Fees module abhi activate hona baaki hai."));

      addMenu("Results", "Student results module", () =>
        showWorkMessage("Results module abhi activate hona baaki hai."));

      addMenu("Notices", "School notices module", () =>
        showWorkMessage("Notices module abhi activate hona baaki hai."));

    } else if (isTeacher) {
      addStat("Your Role", "Teacher");

      addMenu(
        "My Students",
        "Students in your assigned classes",
        showTeacherStudents
      );

      addMenu("Attendance", "Attendance module", () =>
        showWorkMessage("Attendance module abhi activate hona baaki hai."));

      addMenu("Results", "Results module", () =>
        showWorkMessage("Results module abhi activate hona baaki hai."));

    } else if (isParent) {
      addStat("Your Role", "Parent");

      addMenu(
        "My Child / Children",
        "View linked student records",
        showParentChildren
      );

    } else if (isStudent) {
      addStat("Your Role", "Student");

      addMenu(
        "My Profile",
        "View your own student details",
        showStudentProfile
      );

    } else {
      throw new Error("Is account ka role allowed nahi hai.");
    }

    dashboard.querySelector("#sdLogout").addEventListener("click", async () => {
      const { error } = await db.auth.signOut();

      if (error) {
        showNotice("Logout error: " + error.message);
        return;
      }

      dashboard.remove();
      dashboard = null;
      currentProfile = null;

      showNotice("Logout successful.");
    });
  }

  function showWorkMessage(message) {
    const area = dashboard.querySelector("#sdWorkArea");
    area.replaceChildren();

    const card = document.createElement("div");
    card.className = "sd-card";
    card.textContent = message;

    area.appendChild(card);
  }

  // =====================================
  // 9. CREATE USER ACCOUNTS
  // =====================================

  function showCreateAccount() {
    const area = dashboard.querySelector("#sdWorkArea");

    area.innerHTML = `
      <div class="sd-card">
        <h2>Create New Account</h2>
        <p class="sd-muted">
          Super Admin can create Principal/Admin, Teacher and Parent accounts.
        </p>

        <form id="createAccountForm">
          <div class="sd-form-grid">

            <div class="sd-field">
              <label for="newFullName">Full Name</label>
              <input id="newFullName" required maxlength="100">
            </div>

            <div class="sd-field">
              <label for="newPhone">Mobile Number</label>
              <input id="newPhone" type="tel" required
                inputmode="numeric" maxlength="13"
                placeholder="10-digit mobile number">
            </div>

            <div class="sd-field">
              <label for="newRole">Account Type</label>
              <select id="newRole" required>
                <option value="principal">Principal / Admin</option>
                <option value="teacher">Teacher</option>
                <option value="parent">Parent</option>
              </select>
            </div>

            <div class="sd-field">
              <label for="newPassword">Password / PIN</label>
              <input id="newPassword" type="password" required
                minlength="6" autocomplete="new-password">
            </div>

          </div>

          <p class="sd-muted" id="newAccountHint">
            Password kam se kam 6 characters ka hona chahiye.
          </p>

          <button class="sd-btn" id="createAccountButton" type="submit">
            Create Account
          </button>

          <div class="sd-status" id="createAccountStatus" hidden></div>
        </form>
      </div>
    `;

    const roleSelect = area.querySelector("#newRole");
    const passwordInput = area.querySelector("#newPassword");
    const hint = area.querySelector("#newAccountHint");

    roleSelect.addEventListener("change", () => {
      if (roleSelect.value === "parent") {
        passwordInput.inputMode = "numeric";
        passwordInput.placeholder = "At least 6 digit PIN";
        hint.textContent = "Parent PIN kam se kam 6 digits ka hona chahiye.";
      } else {
        passwordInput.inputMode = "text";
        passwordInput.placeholder = "At least 6 characters";
        hint.textContent = "Password kam se kam 6 characters ka hona chahiye.";
      }
    });

    area.querySelector("#createAccountForm").addEventListener(
      "submit",
      async event => {
        event.preventDefault();

        const full_name = area.querySelector("#newFullName").value.trim();
        const phone = area.querySelector("#newPhone").value.trim();
        const role = roleSelect.value;
        const password = passwordInput.value;
        const status = area.querySelector("#createAccountStatus");
        const button = area.querySelector("#createAccountButton");

        if (!normalizePhone(phone)) {
          status.hidden = false;
          status.textContent = "Sahi 10-digit mobile number dalein.";
          return;
        }

        if (password.length < 6) {
          status.hidden = false;
          status.textContent =
            "Password/PIN minimum 6 characters ka hona chahiye.";
          return;
        }

        if (role === "parent" && !/^\d{6,}$/.test(password)) {
          status.hidden = false;
          status.textContent =
            "Parent PIN mein kam se kam 6 digits hone chahiye.";
          return;
        }

        button.disabled = true;
        button.textContent = "Creating...";
        status.hidden = false;
        status.textContent = "Account create ho raha hai...";

        try {
          const { data, error } = await db.functions.invoke(
            "manage-school-user",
            {
              body: { full_name, phone, role, password }
            }
          );

          if (error) {
            throw new Error(data?.error || error.message);
          }

          if (!data?.success) {
            throw new Error(data?.error || "Account create nahi hua.");
          }

          status.textContent =
            "Account successfully create ho gaya. Mobile: " +
            data.user.phone + " | Role: " + data.user.role;

          area.querySelector("#createAccountForm").reset();
          showNotice("New account successfully created.");

        } catch (error) {
          console.error("Create account error:", error);
          status.textContent = "Error: " + error.message;

        } finally {
          button.disabled = false;
          button.textContent = "Create Account";
        }
      }
    );
  }

  // =====================================
  // 10. STUDENT MANAGEMENT
  // =====================================

  function showStudents() {
    if (!currentProfile || !canManageStudents(currentProfile.role)) {
      showNotice("Aapko student management ki permission nahi hai.");
      return;
    }

    const area = dashboard.querySelector("#sdWorkArea");

    area.innerHTML = `
      <div class="sd-card">
        <h2>Students Management</h2>

        <form id="studentForm">
          <div class="sd-form-grid">

            <div class="sd-field">
              <label>Admission Number</label>
              <input id="studentAdmission" required>
            </div>

            <div class="sd-field">
              <label>Student Full Name</label>
              <input id="studentName" required>
            </div>

            <div class="sd-field">
              <label>Class</label>
              <select id="studentClass" required>
                <option value="">Select Class</option>
                ${classOptions.map(c =>
                  `<option value="${escapeHTML(c)}">${escapeHTML(c)}</option>`
                ).join("")}
              </select>
            </div>

            <div class="sd-field">
              <label>Section</label>
              <input id="studentSection" required>
            </div>

            <div class="sd-field">
              <label>Academic Session</label>
              <input id="studentSession" required
                value="${escapeHTML(settings.academicSession || "2026-2027")}">
            </div>

            <div class="sd-field">
              <label>Date of Birth</label>
              <input id="studentDob" type="date">
            </div>

          </div>

          <button class="sd-btn" type="submit" id="studentSave">
            Save Student
          </button>

          <button class="sd-btn secondary" type="button" id="studentCancel">
            Clear
          </button>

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
    `;

    editingStudentId = null;

    area.querySelector("#studentCancel").addEventListener("click", () => {
      area.querySelector("#studentForm").reset();
      editingStudentId = null;

      area.querySelector("#studentSession").value =
        settings.academicSession || "2026-2027";

      area.querySelector("#studentSave").textContent = "Save Student";
      area.querySelector("#studentStatus").hidden = true;
    });

    area.querySelector("#studentSearch").addEventListener(
      "input",
      renderStudents
    );

    area.querySelector("#studentForm").addEventListener(
      "submit",
      saveStudent
    );

    loadStudents();
  }

  async function loadStudents() {
    if (!dashboard) return;

    const status = dashboard.querySelector("#studentListStatus");
    if (!status) return;

    status.textContent = "Loading students...";

    const { data, error } = await db
      .from("students")
      .select(
        "id, admission_number, full_name, class_name, section, academic_session, date_of_birth"
      )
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
    if (!dashboard) return;

    const body = dashboard.querySelector("#studentTableBody");
    if (!body) return;

    body.replaceChildren();

    const search = dashboard.querySelector("#studentSearch").value
      .trim().toLowerCase();

    const filtered = studentRows.filter(student =>
      [
        student.full_name,
        student.admission_number,
        student.class_name
      ].some(value =>
        String(value || "").toLowerCase().includes(search)
      )
    );

    if (!filtered.length) {
      const row = body.insertRow();
      const cell = row.insertCell();

      cell.colSpan = 6;
      cell.textContent = "Koi student record nahi mila.";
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
      ].forEach(value => {
        row.insertCell().textContent = value || "—";
      });

      const actions = row.insertCell();

      const edit = document.createElement("button");
      edit.className = "sd-btn small";
      edit.textContent = "Edit";
      edit.addEventListener("click", () => editStudent(student));

      const login = document.createElement("button");
      login.className = "sd-btn small";
      login.textContent = "Login Setup / Reset";
      login.addEventListener("click", () => showStudentLoginSetup(student));

      const del = document.createElement("button");
      del.className = "sd-btn danger small";
      del.textContent = "Delete";
      del.addEventListener("click", () => deleteStudent(student));

      actions.append(edit, login, del);
    });
  }

  // =====================================
  // 11. STUDENT LOGIN CREATE / RESET
  // =====================================

  function showStudentLoginSetup(student) {
    if (!currentProfile || !canManageStudents(currentProfile.role)) {
      showNotice("Aapko ye permission nahi hai.");
      return;
    }

    const area = dashboard.querySelector("#sdWorkArea");

    area.innerHTML = `
      <div class="sd-card">
        <h2>Student Login Setup / Reset</h2>

        <p class="sd-muted">
          Student: <strong>${escapeHTML(student.full_name)}</strong><br>
          Admission Number: ${escapeHTML(student.admission_number)}
        </p>

        <p class="sd-muted">
          Student Login Number, Admission Number se alag rakhein.
          Student ko ye Login Number aur 6-digit PIN diya jayega.
        </p>

        <form id="studentLoginSetupForm">
          <div class="sd-form-grid">

            <div class="sd-field">
              <label for="studentLoginNumber">Student Login Number</label>
              <input id="studentLoginNumber"
                required minlength="3" maxlength="30"
                pattern="[A-Za-z0-9_-]{3,30}"
                placeholder="Example: STU1001">
            </div>

            <div class="sd-field">
              <label for="studentLoginPin">6-digit PIN</label>
              <input id="studentLoginPin"
                type="password" required
                inputmode="numeric" maxlength="6"
                pattern="[0-9]{6}"
                placeholder="Enter 6-digit PIN">
            </div>

          </div>

          <button class="sd-btn" id="studentLoginSave" type="submit">
            Save Student Login
          </button>

          <button class="sd-btn secondary" id="studentLoginBack" type="button">
            Back to Students
          </button>

          <div class="sd-status" id="studentLoginStatus" hidden></div>
        </form>
      </div>
    `;

    area.querySelector("#studentLoginBack").addEventListener(
      "click",
      showStudents
    );

    area.querySelector("#studentLoginSetupForm").addEventListener(
      "submit",
      async event => {
        event.preventDefault();

        const login_number = area.querySelector("#studentLoginNumber")
          .value.trim().toUpperCase();

        const pin = area.querySelector("#studentLoginPin").value;

        const status = area.querySelector("#studentLoginStatus");
        const button = area.querySelector("#studentLoginSave");

        if (!/^[A-Z0-9_-]{3,30}$/.test(login_number)) {
          status.hidden = false;
          status.textContent =
            "Login Number 3 se 30 characters ka hona chahiye. Sirf letters, numbers, _ aur - use karein.";
          return;
        }

        if (!/^\d{6}$/.test(pin)) {
          status.hidden = false;
          status.textContent = "PIN bilkul 6 digits ka hona chahiye.";
          return;
        }

        button.disabled = true;
        button.textContent = "Saving...";
        status.hidden = false;
        status.textContent = "Student login create/update ho raha hai...";

        try {
          const { data, error } = await db.functions.invoke(
            "manage-student-login",
            {
              body: {
                student_id: student.id,
                login_number,
                pin
              }
            }
          );

          if (error) {
            throw new Error(data?.error || error.message);
          }

          if (!data?.success) {
            throw new Error(
              data?.error || "Student login create/update nahi hua."
            );
          }

          status.textContent =
            "Student login successfully save ho gaya. Login Number: " +
            login_number +
            ". PIN student ko surakshit tareeke se de dein.";

          area.querySelector("#studentLoginPin").value = "";

          showNotice("Student Login successfully save ho gaya.");

        } catch (error) {
          console.error("Student login setup error:", error);
          status.textContent = "Error: " + error.message;

        } finally {
          button.disabled = false;
          button.textContent = "Save Student Login";
        }
      }
    );
  }

  // =====================================
  // 12. SAVE / EDIT / DELETE STUDENT
  // =====================================

  async function saveStudent(event) {
    event.preventDefault();

    const area = dashboard.querySelector("#sdWorkArea");
    const status = area.querySelector("#studentStatus");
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
      status.hidden = false;
      status.textContent = "Sabhi zaroori details bhariye.";
      return;
    }

    button.disabled = true;
    button.textContent = "Saving...";

    try {
      let result;

      if (editingStudentId) {
        result = await db.from("students")
          .update(student)
          .eq("id", editingStudentId);
      } else {
        result = await db.from("students").insert(student);
      }

      if (result.error) throw result.error;

      editingStudentId = null;

      area.querySelector("#studentForm").reset();

      area.querySelector("#studentSession").value =
        settings.academicSession || "2026-2027";

      button.textContent = "Save Student";

      await loadStudents();
      showNotice("Student record save ho gaya.");

    } catch (error) {
      status.hidden = false;
      status.textContent = "Save nahi hua: " + error.message;

    } finally {
      button.disabled = false;

      if (dashboard) {
        button.textContent =
          editingStudentId ? "Update Student" : "Save Student";
      }
    }
  }

  function editStudent(student) {
    const area = dashboard.querySelector("#sdWorkArea");

    editingStudentId = student.id;

    area.querySelector("#studentAdmission").value =
      student.admission_number || "";

    area.querySelector("#studentName").value =
      student.full_name || "";

    area.querySelector("#studentClass").value =
      student.class_name || "";

    area.querySelector("#studentSection").value =
      student.section || "";

    area.querySelector("#studentSession").value =
      student.academic_session || "";

    area.querySelector("#studentDob").value =
      student.date_of_birth || "";

    area.querySelector("#studentSave").textContent = "Update Student";

    area.querySelector("#studentForm").scrollIntoView({
      behavior: "smooth"
    });
  }

  async function deleteStudent(student) {
    if (!confirm(
      "Kya " + student.full_name + " ka record delete karna hai?"
    )) {
      return;
    }

    const { error } = await db.from("students")
      .delete()
      .eq("id", student.id);

    if (error) {
      showNotice("Delete nahi hua: " + error.message);
      return;
    }

    showNotice("Student record delete ho gaya.");
    await loadStudents();
  }

  // =====================================
  // 13. TEACHER: ASSIGNED STUDENTS
  // =====================================

  async function showTeacherStudents() {
    const area = dashboard.querySelector("#sdWorkArea");

    area.innerHTML = `
      <div class="sd-card">
        <h2>My Assigned Students</h2>

        <div class="sd-status" id="teacherStudentStatus">Loading...</div>

        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead>
              <tr><th>Name</th><th>Class</th><th>Section</th></tr>
            </thead>
            <tbody id="teacherStudentBody"></tbody>
          </table>
        </div>
      </div>
    `;

    const status = area.querySelector("#teacherStudentStatus");
    const body = area.querySelector("#teacherStudentBody");

    const { data: assignments, error: assignmentError } = await db
      .from("teacher_class_assignments")
      .select("class_name, section")
      .eq("teacher_id", currentProfile.id);

    if (assignmentError) {
      status.textContent =
        "Assigned classes load nahi hui: " + assignmentError.message;
      return;
    }

    if (!assignments?.length) {
      status.textContent =
        "Abhi aapko koi class assign nahi ki gayi hai.";
      return;
    }

    const { data: students, error } = await db
      .from("students")
      .select("full_name, class_name, section")
      .order("full_name");

    if (error) {
      status.textContent =
        "Students load nahi hue: " + error.message;
      return;
    }

    const allowed = (students || []).filter(student =>
      assignments.some(a =>
        a.class_name === student.class_name &&
        (!a.section || a.section === student.section)
      )
    );

    status.textContent = "Assigned students: " + allowed.length;

    allowed.forEach(student => {
      const row = body.insertRow();

      row.insertCell().textContent = student.full_name;
      row.insertCell().textContent = student.class_name;
      row.insertCell().textContent = student.section || "—";
    });
  }

  // =====================================
  // 14. PARENT: LINKED CHILDREN
  // =====================================

  async function showParentChildren() {
    const area = dashboard.querySelector("#sdWorkArea");

    area.innerHTML = `
      <div class="sd-card">
        <h2>My Child / Children</h2>

        <div class="sd-status" id="parentChildStatus">Loading...</div>

        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead>
              <tr>
                <th>Admission No.</th>
                <th>Name</th>
                <th>Class</th>
                <th>Section</th>
              </tr>
            </thead>
            <tbody id="parentChildBody"></tbody>
          </table>
        </div>
      </div>
    `;

    const status = area.querySelector("#parentChildStatus");
    const body = area.querySelector("#parentChildBody");

    const { data: links, error: linkError } = await db
      .from("parent_students")
      .select("student_id")
      .eq("parent_id", currentProfile.id);

    if (linkError) {
      status.textContent =
        "Student link load nahi hua: " + linkError.message;
      return;
    }

    if (!links?.length) {
      status.textContent =
        "Abhi is Parent account se koi student link nahi hai. School Admin se sampark karein.";
      return;
    }

    const ids = links.map(link => link.student_id);

    const { data: students, error } = await db
      .from("students")
      .select("admission_number, full_name, class_name, section")
      .in("id", ids);

    if (error) {
      status.textContent =
        "Student details load nahi hui: " + error.message;
      return;
    }

    status.textContent = "Linked children: " + (students || []).length;

    (students || []).forEach(student => {
      const row = body.insertRow();

      row.insertCell().textContent = student.admission_number || "—";
      row.insertCell().textContent = student.full_name || "—";
      row.insertCell().textContent = student.class_name || "—";
      row.insertCell().textContent = student.section || "—";
    });
  }

  // =====================================
  // 15. STUDENT: OWN PROFILE
  // =====================================

  async function showStudentProfile() {
    const area = dashboard.querySelector("#sdWorkArea");

    area.innerHTML = `
      <div class="sd-card">
        <h2>My Student Profile</h2>
        <div class="sd-status" id="myStudentStatus">
          Student details load ho rahi hain...
        </div>
        <div id="myStudentDetails"></div>
      </div>
    `;

    const status = area.querySelector("#myStudentStatus");
    const details = area.querySelector("#myStudentDetails");

    try {
      const { data: authData, error: authError } =
        await db.auth.getUser();

      if (authError || !authData?.user) {
        throw new Error("Student session verify nahi hua.");
      }

      const studentId = authData.user.user_metadata?.student_id;

      if (!studentId) {
        throw new Error(
          "Student ID nahi mili. School Admin se sampark karein."
        );
      }

      const { data: student, error } = await db
        .from("students")
        .select(
          "admission_number, full_name, class_name, section, academic_session, date_of_birth"
        )
        .eq("id", studentId)
        .maybeSingle();

      if (error) throw error;

      if (!student) {
        throw new Error("Aapka student record nahi mila.");
      }

      status.textContent = "Your student details:";

      const fields = [
        ["Student Name", student.full_name],
        ["Admission Number", student.admission_number],
        ["Class", student.class_name],
        ["Section", student.section],
        ["Academic Session", student.academic_session],
        ["Date of Birth", student.date_of_birth]
      ];

      const table = document.createElement("table");
      table.className = "sd-table";

      fields.forEach(([label, value]) => {
        const row = table.insertRow();

        const heading = document.createElement("th");
        heading.textContent = label;

        const cell = row.insertCell();
        cell.textContent = value || "—";

        row.prepend(heading);
      });

      details.appendChild(table);

    } catch (error) {
      status.textContent = "Details load nahi hui: " + error.message;
    }
  }

  // =====================================
  // 16. SESSION RESTORE
  // =====================================

  db.auth.onAuthStateChange((event, session) => {
    if (event === "SIGNED_OUT" && dashboard) {
      dashboard.remove();
      dashboard = null;
      currentProfile = null;
    }
  });

  async function restoreSession() {
    const { data } = await db.auth.getSession();

    if (!data?.session) return;

    try {
      currentProfile = await getMyProfile();
      await renderDashboard(currentProfile);

    } catch (error) {
      console.warn("Session restore failed:", error.message);
      await db.auth.signOut();
    }
  }

  // Dashboard ke liye current profile set karein
  const originalRenderDashboard = renderDashboard;

  renderDashboard = async function(profile) {
    currentProfile = profile;
    return originalRenderDashboard(profile);
  };

  restoreSession();

  console.log("School website initialized.");
})();
