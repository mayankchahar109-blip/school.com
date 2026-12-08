
(() => {
  "use strict";

  // =========================================
  // 1. SCHOOL SETTINGS
  // =========================================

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

  document.querySelector(".contact-pill")?.setAttribute(
    "href",
    settings.phone ? `tel:${settings.phone}` : "#"
  );

  document.getElementById("menuButton")?.addEventListener("click", () => {
    document.getElementById("mobileNav")?.classList.toggle("open");
  });

  // =========================================
  // 2. SUPABASE CONNECTION
  // =========================================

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

  // =========================================
  // 3. COMMON HELPERS
  // =========================================

  const classOptions = [
    "Nursery", "LKG", "UKG",
    "1", "2", "3", "4", "5",
    "6", "7", "8", "9", "10"
  ];

  let dashboard = null;
  let currentProfile = null;
  let studentRows = [];
  let editingStudentId = null;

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

  function isSuperAdmin() {
    return normalizeRole(currentProfile?.role) === "super_admin";
  }

  function isSchoolAdmin() {
    return isSuperAdmin() || isPrincipalAdmin(currentProfile?.role);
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

  function today() {
    const d = new Date();
    const offset = d.getTimezoneOffset();
    return new Date(d.getTime() - offset * 60000)
      .toISOString().slice(0, 10);
  }

  function makeField(label, id, type = "text", required = true) {
    return `
      <div class="sd-field">
        <label for="${id}">${escapeHTML(label)}</label>
        <input id="${id}" type="${type}"
          ${required ? "required" : ""}
          ${type === "date" ? "" : 'autocomplete="off"'}>
      </div>
    `;
  }

  function setWork(html) {
    const area = dashboard?.querySelector("#sdWorkArea");
    if (area) area.innerHTML = html;
    return area;
  }

  function statusMessage(id, message, isError = false) {
    const el = dashboard?.querySelector("#" + id);
    if (!el) return;
    el.hidden = false;
    el.textContent = message;
    el.style.background = isError ? "#ffe9e9" : "#f8edf2";
  }

  function addTableRow(body, values) {
    const row = body.insertRow();
    values.forEach(value => {
      row.insertCell().textContent = value ?? "—";
    });
    return row;
  }

  // =========================================
  // 4. DESIGN
  // =========================================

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
      display:grid; grid-template-columns:repeat(4,minmax(0,1fr));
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

    .sd-hidden { display:none !important; }
    .sd-toolbar { display:flex; gap:10px; flex-wrap:wrap; margin:12px 0; }
    .sd-toolbar input, .sd-toolbar select {
      padding:11px; border:1px solid #ddd; border-radius:8px;
    }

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

  // =========================================
  // 5. LOGIN MODAL
  // =========================================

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
          <input id="loginIdentity" required autocomplete="username">

          <label id="passwordLabel" for="loginPassword">Password</label>
          <input id="loginPassword" type="password" required
            autocomplete="current-password">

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
      passwordLabel.textContent = "PIN";
    }

    if (mode === "student") {
      loginTitle.textContent = "Student Login";
      loginDescription.textContent = "Login using Student Login Number and PIN.";
      identityLabel.textContent = "Student Login Number";
      identityInput.placeholder = "Enter Student Login Number";
      identityInput.type = "text";
      passwordLabel.textContent = "6-digit PIN";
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

  loginRole.addEventListener("change", () => {
    loginMessage.textContent = "";
    identityInput.value = "";
    passwordInput.value = "";
    identityLabel.textContent = loginRole.value === "super_admin"
      ? "Email Address" : "Mobile Number";
    identityInput.placeholder = loginRole.value === "super_admin"
      ? "Enter Super Admin email" : "Enter mobile number";
  });

  document.querySelectorAll(".login-card").forEach(card => {
    card.addEventListener("click", event => {
      event.preventDefault();
      const type = card.dataset.login;

      if (type === "admin") configureLogin("admin");
      if (type === "teacher") configureLogin("teacher");
      if (type === "parents") configureLogin("parent");
      if (type === "student") configureLogin("student");
    });
  });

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
    studentCard.addEventListener("click", e => {
      e.preventDefault();
      configureLogin("student");
    });
    loginGrid.appendChild(studentCard);
  }

  // =========================================
  // 6. AUTHENTICATION
  // =========================================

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
    if (!cleanPhone) throw new Error("Sahi 10-digit mobile number dalein.");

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

  async function studentLogin(loginNumber, pin) {
    const cleanNumber = loginNumber.trim().toUpperCase();

    if (!/^[A-Z0-9_-]{3,30}$/.test(cleanNumber)) {
      throw new Error("Student Login Number sahi format mein dalein.");
    }

    if (!/^\d{6}$/.test(pin)) {
      throw new Error("Student PIN 6 digits ka hona chahiye.");
    }

    const { data, error } = await db.functions.invoke("student-login", {
      body: { login_number: cleanNumber, pin }
    });

    if (error || !data?.access_token || !data?.refresh_token) {
      throw new Error(data?.error || error?.message || "Student login failed.");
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

      if (loginMode === "student") {
        profile = await studentLogin(identity, password);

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

  // =========================================
  // 7. DASHBOARD COUNTS
  // =========================================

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

  // =========================================
  // 8. DASHBOARD
  // =========================================

  async function renderDashboard(profile) {
    currentProfile = profile;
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
      addMenu("Students", "Add, edit, delete and student login", showStudents);
      addMenu("Attendance", "Mark and view attendance", showAttendance);
      addMenu("Fees", "Fee records and payments", showFees);
      addMenu("Results", "Enter and view marks", showResults);
      addMenu("Notices", "Publish school notices", showNotices);
      addMenu("Teacher Assignment", "Assign class and section", showTeacherAssignments);
      addMenu("Parent Linking", "Link parent with student", showParentLinking);
      addMenu("Admissions", "View admission applications", showAdmissions);
      addMenu("Refresh Dashboard", "Update dashboard counts", () => renderDashboard(profile));

    } else if (isAdmin) {
      const students = await getCount("students");
      addStat("Total Students", String(students));
      addStat("Your Role", "Principal / Admin");

      addMenu("Students", "Add, edit, delete and student login", showStudents);
      addMenu("Attendance", "Mark and view attendance", showAttendance);
      addMenu("Fees", "Fee records and payments", showFees);
      addMenu("Results", "Enter and view marks", showResults);
      addMenu("Notices", "Publish school notices", showNotices);
      addMenu("Teacher Assignment", "Assign class and section", showTeacherAssignments);
      addMenu("Parent Linking", "Link parent with student", showParentLinking);
      addMenu("Admissions", "View admission applications", showAdmissions);

    } else if (isTeacher) {
      addStat("Your Role", "Teacher");
      addMenu("My Students", "Students in your assigned classes", showTeacherStudents);
      addMenu("Attendance", "Mark attendance for assigned classes", showAttendance);
      addMenu("Results", "Enter marks for assigned students", showResults);
      addMenu("Notices", "View school notices", showNotices);

    } else if (isParent) {
      addStat("Your Role", "Parent");
      addMenu("My Child / Children", "View linked student records", showParentChildren);
      addMenu("Fees", "View child fee records", showFees);
      addMenu("Results", "View child results", showResults);
      addMenu("Notices", "View school notices", showNotices);

    } else if (isStudent) {
      addStat("Your Role", "Student");
      addMenu("My Profile", "View your student details", showStudentProfile);
      addMenu("My Attendance", "View attendance record", showAttendance);
      addMenu("My Fees", "View fee record", showFees);
      addMenu("My Results", "View examination results", showResults);
      addMenu("Notices", "View school notices", showNotices);

    } else {
      throw new Error("Is account ka role allowed nahi hai.");
    }

    dashboard.querySelector("#sdLogout").addEventListener("click", async () => {
      const { error } = await db.auth.signOut();

      if (error) {
        showNotice("Logout error: " + error.message);
        return;
      }

      dashboard?.remove();
      dashboard = null;
      currentProfile = null;
      showNotice("Logout successful.");
    });
  }

  function showWorkMessage(message) {
    const area = setWork(`<div class="sd-card">${escapeHTML(message)}</div>`);
    return area;
  }

  // =========================================
  // 9. CREATE USER ACCOUNTS
  // =========================================

  function showCreateAccount() {
    if (!isSuperAdmin()) {
      showNotice("Sirf Super Admin account bana sakta hai.");
      return;
    }

    const area = setWork(`
      <div class="sd-card">
        <h2>Create New Account</h2>
        <p class="sd-muted">Principal/Admin, Teacher aur Parent account banayein.</p>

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
          <p class="sd-muted" id="newAccountHint">Minimum 6 characters.</p>
          <button class="sd-btn" id="createAccountButton">Create Account</button>
          <div class="sd-status" id="createAccountStatus" hidden></div>
        </form>
      </div>
    `);

    const roleSelect = area.querySelector("#newRole");
    const passwordInput = area.querySelector("#newPassword");

    roleSelect.addEventListener("change", () => {
      passwordInput.value = "";
      passwordInput.placeholder = roleSelect.value === "parent"
        ? "At least 6 digit PIN" : "At least 6 characters";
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
      const status = area.querySelector("#createAccountStatus");
      const button = area.querySelector("#createAccountButton");

      if (!normalizePhone(phone)) {
        statusMessage("createAccountStatus", "Sahi mobile number dalein.", true);
        return;
      }

      if (password.length < 6 ||
          (role === "parent" && !/^\d{6,}$/.test(password))) {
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

        statusMessage("createAccountStatus",
          "Account ban gaya. Mobile: " + data.user.phone +
          " | Role: " + data.user.role);

        area.querySelector("#createAccountForm").reset();
        showNotice("Account successfully created.");

      } catch (error) {
        statusMessage("createAccountStatus", "Error: " + error.message, true);
      } finally {
        button.disabled = false;
        button.textContent = "Create Account";
      }
    });
  }

  // =========================================
  // 10. STUDENT MANAGEMENT
  // =========================================

  function showStudents() {
    if (!canManageStudents(currentProfile?.role)) {
      showNotice("Student management ki permission nahi hai.");
      return;
    }

    const area = setWork(`
      <div class="sd-card">
        <h2>Students Management</h2>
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
            <thead><tr>
              <th>Admission No.</th><th>Name</th><th>Class</th>
              <th>Section</th><th>Session</th><th>Actions</th>
            </tr></thead>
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
    if (!dashboard) return;

    const status = dashboard.querySelector("#studentListStatus");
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
    if (!dashboard) return;

    const body = dashboard.querySelector("#studentTableBody");
    if (!body) return;

    body.replaceChildren();

    const search = dashboard.querySelector("#studentSearch").value
      .trim().toLowerCase();

    const filtered = studentRows.filter(s =>
      [s.full_name, s.admission_number, s.class_name]
        .some(v => String(v || "").toLowerCase().includes(search))
    );

    if (!filtered.length) {
      addTableRow(body, ["Koi student record nahi mila."]);
      body.rows[0].cells[0].colSpan = 6;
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

      const login = document.createElement("button");
      login.className = "sd-btn small";
      login.textContent = "Login Setup / Reset";
      login.onclick = () => showStudentLoginSetup(student);

      const del = document.createElement("button");
      del.className = "sd-btn danger small";
      del.textContent = "Delete";
      del.onclick = () => deleteStudent(student);

      actions.append(edit, login, del);
    });
  }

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

    if (!student.admission_number || !student.full_name ||
        !student.class_name || !student.section || !student.academic_session) {
      statusMessage("studentStatus", "Sabhi zaroori details bhariye.", true);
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
      area.querySelector("#studentSession").value =
        settings.academicSession || "2026-2027";

      await loadStudents();
      showNotice("Student record save ho gaya.");

    } catch (error) {
      statusMessage("studentStatus", "Save nahi hua: " + error.message, true);
    } finally {
      button.disabled = false;
      button.textContent = editingStudentId ? "Update Student" : "Save Student";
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

    const { error } = await db.from("students").delete().eq("id", student.id);

    if (error) {
      showNotice("Delete nahi hua: " + error.message);
      return;
    }

    showNotice("Student record delete ho gaya.");
    await loadStudents();
  }

  // =========================================
  // 11. STUDENT LOGIN CREATE / RESET
  // =========================================

  function showStudentLoginSetup(student) {
    if (!canManageStudents(currentProfile?.role)) {
      showNotice("Aapko permission nahi hai.");
      return;
    }

    const area = setWork(`
      <div class="sd-card">
        <h2>Student Login Setup / Reset</h2>
        <p class="sd-muted">
          Student: <strong>${escapeHTML(student.full_name)}</strong><br>
          Admission Number: ${escapeHTML(student.admission_number)}
        </p>
        <p class="sd-muted">
          Student Login Number, Admission Number se alag rakhein.
        </p>

        <form id="studentLoginSetupForm">
          <div class="sd-form-grid">
            ${makeField("Student Login Number", "studentLoginNumber")}
            ${makeField("6-digit PIN", "studentLoginPin", "password")}
          </div>
          <button class="sd-btn" id="studentLoginSave">Save Student Login</button>
          <button class="sd-btn secondary" id="studentLoginBack" type="button">
            Back to Students
          </button>
          <div class="sd-status" id="studentLoginStatus" hidden></div>
        </form>
      </div>
    `);

    area.querySelector("#studentLoginNumber").placeholder = "Example: STU1001";
    area.querySelector("#studentLoginPin").inputMode = "numeric";
    area.querySelector("#studentLoginPin").maxLength = 6;

    area.querySelector("#studentLoginBack").onclick = showStudents;

    area.querySelector("#studentLoginSetupForm").addEventListener("submit", async e => {
      e.preventDefault();

      const login_number = area.querySelector("#studentLoginNumber")
        .value.trim().toUpperCase();
      const pin = area.querySelector("#studentLoginPin").value;
      const button = area.querySelector("#studentLoginSave");

      if (!/^[A-Z0-9_-]{3,30}$/.test(login_number)) {
        statusMessage("studentLoginStatus", "Login Number 3-30 characters ka hona chahiye.", true);
        return;
      }

      if (!/^\d{6}$/.test(pin)) {
        statusMessage("studentLoginStatus", "PIN bilkul 6 digits ka hona chahiye.", true);
        return;
      }

      button.disabled = true;
      button.textContent = "Saving...";

      try {
        const { data, error } = await db.functions.invoke("manage-student-login", {
          body: { student_id: student.id, login_number, pin }
        });

        if (error || !data?.success) {
          throw new Error(data?.error || error?.message || "Student login save nahi hua.");
        }

        statusMessage("studentLoginStatus",
          "Student login save ho gaya. Login Number: " + login_number +
          ". PIN student ko surakshit tareeke se dein.");

        area.querySelector("#studentLoginPin").value = "";
        showNotice("Student Login successfully save ho gaya.");

      } catch (error) {
        statusMessage("studentLoginStatus", "Error: " + error.message, true);
      } finally {
        button.disabled = false;
        button.textContent = "Save Student Login";
      }
    });
  }

  // =========================================
  // 12. ATTENDANCE
  // =========================================

  async function showAttendance() {
    const role = normalizeRole(currentProfile?.role);
    const isStudent = role === "student";
    const isParent = role === "parent";
    const canMark = isSchoolAdmin() || role === "teacher";

    const area = setWork(`
      <div class="sd-card">
        <h2>Attendance Management</h2>

        ${canMark ? `
          <form id="attendanceFilterForm">
            <div class="sd-form-grid">
              <div class="sd-field">
                <label>Class</label>
                <select id="attendanceClass">
                  <option value="">Select Class</option>
                  ${classOptions.map(c => `<option>${escapeHTML(c)}</option>`).join("")}
                </select>
              </div>
              ${makeField("Section", "attendanceSection", "text", false)}
              ${makeField("Date", "attendanceDate", "date")}
            </div>
            <button class="sd-btn" type="submit">Load Students</button>
          </form>
        ` : `
          <p class="sd-muted">Attendance records</p>
        `}

        <div class="sd-status" id="attendanceStatus">Select details to continue.</div>
        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead><tr>
              <th>Student</th><th>Class</th><th>Date</th><th>Status</th>
            </tr></thead>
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
      await loadPersonalAttendance(isStudent, isParent);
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
        const option = document.createElement("option");
        option.value = status;
        option.textContent = status.charAt(0).toUpperCase() + status.slice(1);
        select.appendChild(option);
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
      statusMessage("attendanceStatus", "Attendance save nahi hui: " + error.message, true);
      return;
    }

    statusMessage("attendanceStatus", "Attendance successfully save ho gayi.");
  }

  async function loadPersonalAttendance(isStudent, isParent) {
    const area = dashboard.querySelector("#sdWorkArea");
    let ids = [];

    if (isStudent) {
      const { data: authData } = await db.auth.getUser();
      const studentId = authData?.user?.user_metadata?.student_id;
      if (studentId) ids = [studentId];
    } else if (isParent) {
      const { data, error } = await db.from("parent_students")
        .select("student_id").eq("parent_id", currentProfile.id);
      if (error) {
        statusMessage("attendanceStatus", error.message, true);
        return;
      }
      ids = (data || []).map(x => x.student_id);
    }

    if (!ids.length) {
      statusMessage("attendanceStatus", "Linked student record nahi mila.");
      return;
    }

    const { data, error } = await db.from("attendance")
      .select("student_id, attendance_date, status")
      .in("student_id", ids)
      .order("attendance_date", { ascending: false })
      .limit(100);

    if (error) {
      statusMessage("attendanceStatus", error.message, true);
      return;
    }

    const body = area.querySelector("#attendanceBody");
    body.replaceChildren();

    (data || []).forEach(record => {
      addTableRow(body, [
        record.student_id,
        record.attendance_date,
        record.status
      ]);
    });

    statusMessage("attendanceStatus", "Attendance records: " + (data || []).length);
  }

  // =========================================
  // 13. FEES
  // =========================================

  async function showFees() {
    const role = normalizeRole(currentProfile?.role);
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
                  <option value="Tuition Fee">Tuition Fee</option>
                  <option value="Admission Fee">Admission Fee</option>
                  <option value="Transport Fee">Transport Fee</option>
                  <option value="Other">Other</option>
                </select>
              </div>
              <div class="sd-field">
                <label>Payment Mode</label>
                <select id="feeMode">
                  <option value="Cash">Cash</option>
                  <option value="UPI">UPI</option>
                  <option value="Bank Transfer">Bank Transfer</option>
                  <option value="Cheque">Cheque</option>
                </select>
              </div>
              ${makeField("Receipt Number", "feeReceipt", "text", false)}
              <div class="sd-field sd-full">
                <label>Description / Notes</label>
                <textarea id="feeNotes"></textarea>
              </div>
            </div>
            <button class="sd-btn" type="submit" id="feeSave">Save Payment</button>
            <div class="sd-status" id="feeStatus" hidden></div>
          </form>
        </div>
      ` : ""}

      <div class="sd-card">
        <h2>Fee Records</h2>
        <div class="sd-status" id="feeListStatus">Loading...</div>
        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead><tr>
              <th>Student ID</th><th>Amount</th><th>Date</th>
              <th>Fee Type</th><th>Mode</th><th>Receipt</th>
            </tr></thead>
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
          statusMessage("feeStatus", "Payment save nahi hua: " + error.message, true);
          return;
        }

        statusMessage("feeStatus", "Fee payment successfully save ho gaya.");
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

    let ids = null;
    const role = normalizeRole(currentProfile?.role);

    if (role === "student") {
      const { data: auth } = await db.auth.getUser();
      const id = auth?.user?.user_metadata?.student_id;
      ids = id ? [id] : [];
    } else if (role === "parent") {
      const { data, error } = await db.from("parent_students")
        .select("student_id").eq("parent_id", currentProfile.id);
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
      status.textContent = "Fees load nahi hui: " + error.message;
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

  // =========================================
  // 14. RESULTS
  // =========================================

  async function showResults() {
    const role = normalizeRole(currentProfile?.role);
    const canEnter = isSchoolAdmin() || role === "teacher";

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
            <button class="sd-btn" type="submit" id="resultSave">Save Result</button>
            <div class="sd-status" id="resultStatus" hidden></div>
          </form>
        </div>
      ` : ""}

      <div class="sd-card">
        <h2>Student Results</h2>
        <div class="sd-status" id="resultListStatus">Loading...</div>
        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead><tr>
              <th>Student ID</th><th>Exam</th><th>Subject</th>
              <th>Marks</th><th>Total</th><th>Session</th>
            </tr></thead>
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
          statusMessage("resultStatus", "Marks aur Total Marks check karein.", true);
          return;
        }

        const { data: student, error: studentError } = await db.from("students")
          .select("id").eq("admission_number", admission).maybeSingle();

        if (studentError || !student) {
          statusMessage("resultStatus", studentError?.message || "Student nahi mila.", true);
          return;
        }

        const result = {
          student_id: student.id,
          exam_name: area.querySelector("#resultExam").value.trim(),
          subject: area.querySelector("#resultSubject").value.trim(),
          marks_obtained: marks,
          total_marks: total,
          academic_session: area.querySelector("#resultSession").value.trim(),
          recorded_by: currentProfile.id
        };

        const { error } = await db.from("results").insert(result);

        if (error) {
          statusMessage("resultStatus", "Result save nahi hua: " + error.message, true);
          return;
        }

        statusMessage("resultStatus", "Result successfully save ho gaya.");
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

    const role = normalizeRole(currentProfile?.role);
    let ids = null;

    if (role === "student") {
      const { data: auth } = await db.auth.getUser();
      const id = auth?.user?.user_metadata?.student_id;
      ids = id ? [id] : [];
    } else if (role === "parent") {
      const { data, error } = await db.from("parent_students")
        .select("student_id").eq("parent_id", currentProfile.id);
      if (error) {
        status.textContent = error.message;
        return;
      }
      ids = (data || []).map(x => x.student_id);
    }

    let query = db.from("results")
      .select("student_id, exam_name, subject, marks_obtained, total_marks, academic_session")
      .limit(300);

    if (ids) query = query.in("student_id", ids);

    const { data, error } = await query;

    if (error) {
      status.textContent = "Results load nahi hue: " + error.message;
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

  // =========================================
  // 15. NOTICES
  // =========================================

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
                  <option value="students">Students</option>
                  <option value="teachers">Teachers</option>
                </select>
              </div>
              <div class="sd-field sd-full">
                <label>Notice Message</label>
                <textarea id="noticeMessage" required></textarea>
              </div>
            </div>
            <button class="sd-btn" type="submit">Publish Notice</button>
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
          statusMessage("noticeStatus", "Notice publish nahi hua: " + error.message, true);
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

    const role = normalizeRole(currentProfile?.role);

    const { data, error } = await db.from("notices")
      .select("*")
      .order("created_at", { ascending: false })
      .limit(100);

    if (error) {
      status.textContent = "Notices load nahi hue: " + error.message;
      return;
    }

    list.replaceChildren();

    const allowed = (data || []).filter(n =>
      !n.audience || n.audience === "all" ||
      (role === "parent" && n.audience === "parents") ||
      (role === "student" && n.audience === "students") ||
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
      date.className = "sd-muted";
      date.textContent = n.created_at
        ? new Date(n.created_at).toLocaleString("en-IN")
        : "";

      card.append(title, message, date);
      list.appendChild(card);
    });

    status.textContent = "Notices: " + allowed.length;
  }

  // =========================================
  // 16. TEACHER CLASS ASSIGNMENTS
  // =========================================

  async function showTeacherAssignments() {
    if (!isSchoolAdmin()) {
      showNotice("Sirf Principal/Admin ya Super Admin teacher assign kar sakte hain.");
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
                <option value="">Loading teachers...</option>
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
          <button class="sd-btn" type="submit">Assign Class</button>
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

    const { data: teachers, error: teacherError } = await db.from("profiles")
      .select("id, full_name, phone")
      .eq("role", "teacher")
      .order("full_name");

    const select = area.querySelector("#assignmentTeacher");
    select.replaceChildren();

    if (teacherError) {
      statusMessage("assignmentStatus", teacherError.message, true);
      return;
    }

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

    const teacherIds = [...new Set((data || []).map(x => x.teacher_id))];

    let profiles = [];

    if (teacherIds.length) {
      const result = await db.from("profiles")
        .select("id, full_name")
        .in("id", teacherIds);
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

  // =========================================
  // 17. PARENT-STUDENT LINKING
  // =========================================

  async function showParentLinking() {
    if (!isSchoolAdmin()) {
      showNotice("Sirf Principal/Admin ya Super Admin link bana sakte hain.");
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
          <button class="sd-btn" type="submit">Link Parent and Student</button>
          <div class="sd-status" id="parentLinkStatus" hidden></div>
        </form>
      </div>
    `);

    area.querySelector("#parentLinkForm").addEventListener("submit", async e => {
      e.preventDefault();

      const phone = normalizePhone(area.querySelector("#linkParentPhone").value);
      const admission = area.querySelector("#linkStudentAdmission").value.trim();

      if (!phone) {
        statusMessage("parentLinkStatus", "Sahi parent mobile number dalein.", true);
        return;
      }

      const { data: parent, error: parentError } = await db.from("profiles")
        .select("id, role")
        .eq("phone", phone)
        .maybeSingle();

      if (parentError || !parent || normalizeRole(parent.role) !== "parent") {
        statusMessage("parentLinkStatus", parentError?.message || "Parent account nahi mila.", true);
        return;
      }

      const { data: student, error: studentError } = await db.from("students")
        .select("id, full_name")
        .eq("admission_number", admission)
        .maybeSingle();

      if (studentError || !student) {
        statusMessage("parentLinkStatus", studentError?.message || "Student nahi mila.", true);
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
        statusMessage("parentLinkStatus", "Link nahi hua: " + error.message, true);
        return;
      }

      statusMessage("parentLinkStatus",
        "Parent successfully " + student.full_name + " se link ho gaya.");
    });
  }

  // =========================================
  // 18. TEACHER: ASSIGNED STUDENTS
  // =========================================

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

    const { data: assignments, error: assignmentError } = await db
      .from("teacher_class_assignments")
      .select("class_name, section")
      .eq("teacher_id", currentProfile.id);

    if (assignmentError) {
      status.textContent = assignmentError.message;
      return;
    }

    if (!assignments?.length) {
      status.textContent = "Abhi koi class assign nahi ki gayi hai.";
      return;
    }

    const { data: students, error } = await db.from("students")
      .select("full_name, class_name, section")
      .order("full_name");

    if (error) {
      status.textContent = error.message;
      return;
    }

    const allowed = (students || []).filter(student =>
      assignments.some(a =>
        a.class_name === student.class_name &&
        (!a.section || a.section === student.section)
      )
    );

    allowed.forEach(student => {
      addTableRow(body, [
        student.full_name,
        student.class_name,
        student.section || "—"
      ]);
    });

    status.textContent = "Assigned students: " + allowed.length;
  }

  // =========================================
  // 19. PARENT: LINKED CHILDREN
  // =========================================

  async function showParentChildren() {
    const area = setWork(`
      <div class="sd-card">
        <h2>My Child / Children</h2>
        <div class="sd-status" id="parentChildStatus">Loading...</div>
        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead><tr>
              <th>Admission No.</th><th>Name</th><th>Class</th><th>Section</th>
            </tr></thead>
            <tbody id="parentChildBody"></tbody>
          </table>
        </div>
      </div>
    `);

    const status = area.querySelector("#parentChildStatus");
    const body = area.querySelector("#parentChildBody");

    const { data: links, error: linkError } = await db.from("parent_students")
      .select("student_id").eq("parent_id", currentProfile.id);

    if (linkError) {
      status.textContent = linkError.message;
      return;
    }

    if (!links?.length) {
      status.textContent = "Abhi koi student link nahi hai. School Admin se sampark karein.";
      return;
    }

    const ids = links.map(link => link.student_id);

    const { data: students, error } = await db.from("students")
      .select("admission_number, full_name, class_name, section")
      .in("id", ids);

    if (error) {
      status.textContent = error.message;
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

  // =========================================
  // 20. STUDENT: OWN PROFILE
  // =========================================

  async function showStudentProfile() {
    const area = setWork(`
      <div class="sd-card">
        <h2>My Student Profile</h2>
        <div class="sd-status" id="myStudentStatus">Loading...</div>
        <div id="myStudentDetails"></div>
      </div>
    `);

    const status = area.querySelector("#myStudentStatus");
    const details = area.querySelector("#myStudentDetails");

    try {
      const { data: authData, error: authError } = await db.auth.getUser();

      if (authError || !authData?.user) {
        throw new Error("Student session verify nahi hua.");
      }

      const studentId = authData.user.user_metadata?.student_id;
      if (!studentId) throw new Error("Student ID nahi mili.");

      const { data: student, error } = await db.from("students")
        .select("admission_number, full_name, class_name, section, academic_session, date_of_birth")
        .eq("id", studentId)
        .maybeSingle();

      if (error) throw error;
      if (!student) throw new Error("Student record nahi mila.");

      status.textContent = "Your student details:";

      const table = document.createElement("table");
      table.className = "sd-table";

      [
        ["Student Name", student.full_name],
        ["Admission Number", student.admission_number],
        ["Class", student.class_name],
        ["Section", student.section],
        ["Academic Session", student.academic_session],
        ["Date of Birth", student.date_of_birth]
      ].forEach(([label, value]) => {
        const row = table.insertRow();
        const th = document.createElement("th");
        th.textContent = label;
        const td = row.insertCell();
        td.textContent = value || "—";
        row.prepend(th);
      });

      details.appendChild(table);

    } catch (error) {
      status.textContent = "Details load nahi hui: " + error.message;
    }
  }

  // =========================================
  // 21. ADMISSIONS
  // =========================================

  async function showAdmissions() {
    if (!isSchoolAdmin()) {
      showNotice("Admissions dekhne ki permission nahi hai.");
      return;
    }

    const area = setWork(`
      <div class="sd-card">
        <h2>Admission Applications</h2>
        <div class="sd-status" id="admissionStatus">Loading...</div>
        <div class="sd-table-wrap">
          <table class="sd-table">
            <thead><tr>
              <th>Student</th><th>Parent</th><th>Phone</th>
              <th>Class</th><th>Status</th><th>Update</th>
            </tr></thead>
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
      status.textContent = "Admissions load nahi hui: " + error.message;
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
          showNotice("Status update nahi hua: " + updateError.message);
        } else {
          showNotice("Admission status update ho gaya.");
        }
      };

      cell.append(select, button);
    });

    status.textContent = "Applications: " + (data || []).length;
  }

  // =========================================
  // 22. SESSION RESTORE
  // =========================================

  db.auth.onAuthStateChange((event) => {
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

  restoreSession();

  console.log("School website initialized successfully.");

})();
