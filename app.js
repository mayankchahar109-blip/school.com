
(() => {
  "use strict";

  // SCHOOL SETTINGS
  const settings = window.SCHOOL_SETTINGS || {};

  document.querySelectorAll("[data-school-name]").forEach(el => {
    el.textContent = settings.name || "Your School Name";
  });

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

  const contact = document.querySelector(".contact-pill");
  if (contact && settings.phone) {
    contact.href = `tel:${settings.phone}`;
  }

  // MOBILE MENU
  const menu = document.getElementById("mobileNav");
  const menuButton = document.getElementById("menuButton");

  menuButton?.addEventListener("click", () => {
    menu?.classList.toggle("open");
  });

  // SUPABASE CONNECTION
  const config = window.SUPABASE_CONFIG;

  if (!window.supabase || !config?.url || !config?.anonKey) {
    console.error("Supabase configuration missing.");
    return;
  }

  const db = window.supabase.createClient(
    config.url,
    config.anonKey
  );

  window.schoolSupabase = db;

  // NOTIFICATION
  const notice = document.getElementById("notice");

  function showNotice(messageText) {
    if (!notice) {
      alert(messageText);
      return;
    }

    notice.textContent = messageText;
    notice.classList.add("show");
  }

  // LOGIN MODAL
  const modal = document.createElement("div");
  modal.id = "schoolLoginModal";

  modal.innerHTML = `
    <div class="school-login-overlay">
      <div class="school-login-box">

        <button type="button" class="school-login-close"
          aria-label="Close">×</button>

        <h2 id="loginHeading">Login</h2>
        <p id="loginSubheading">Enter your details</p>

        <form id="schoolLoginForm">

          <label id="identityLabel" for="loginIdentity">
            Mobile Number
          </label>

          <input id="loginIdentity" type="tel"
            autocomplete="tel"
            placeholder="Enter mobile number"
            required>

          <label id="passwordLabel" for="loginPassword">
            Password
          </label>

          <input id="loginPassword" type="password"
            autocomplete="current-password"
            placeholder="Enter password" required>

          <button type="submit" id="loginSubmit">
            Login Now
          </button>

          <p id="loginMessage" role="status"></p>

        </form>
      </div>
    </div>
  `;

  document.body.appendChild(modal);
  modal.hidden = true;

  // LOGIN STYLES
  const style = document.createElement("style");

  style.textContent = `
    .school-login-overlay {
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: rgba(30,25,35,.65);
      display: flex;
      align-items: center;
      justify-content: center;
      padding: 18px;
    }

    .school-login-box {
      position: relative;
      background: #fffaf7;
      width: 100%;
      max-width: 390px;
      padding: 30px 24px;
      border-radius: 20px;
      box-shadow: 0 15px 50px rgba(0,0,0,.2);
      color: #342b35;
      font-family: Arial,sans-serif;
    }

    .school-login-box h2 {
      text-align: center;
      margin: 0 0 8px;
    }

    .school-login-box p {
      text-align: center;
      color: #716674;
    }

    .school-login-box label {
      display: block;
      margin: 18px 0 7px;
      font-weight: 600;
    }

    .school-login-box input {
      width: 100%;
      box-sizing: border-box;
      padding: 13px;
      border: 1px solid #ddc9d1;
      border-radius: 10px;
      font-size: 16px;
    }

    .school-login-box input:focus {
      outline: 2px solid #d59aaf;
    }

    #loginSubmit {
      width: 100%;
      padding: 14px;
      margin-top: 22px;
      border: 0;
      border-radius: 10px;
      background: #bd7895;
      color: white;
      font-size: 16px;
      font-weight: bold;
      cursor: pointer;
    }

    #loginSubmit:disabled {
      opacity: .6;
      cursor: wait;
    }

    .school-login-close {
      position: absolute;
      right: 15px;
      top: 10px;
      border: 0;
      background: none;
      font-size: 28px;
      cursor: pointer;
    }

    #loginMessage {
      min-height: 20px;
      font-size: 13px;
      overflow-wrap: anywhere;
    }

    #schoolLoginModal[hidden] {
      display: none;
    }

    /* SUPER ADMIN DASHBOARD */

    #superAdminDashboard {
      position: fixed;
      inset: 0;
      z-index: 100000;
      background: #f6f2f5;
      color: #342b35;
      font-family: Arial, sans-serif;
      overflow-y: auto;
    }

    .sa-topbar {
      background: #fff;
      padding: 16px 24px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      box-shadow: 0 2px 12px #0000000d;
    }

    .sa-brand {
      font-size: 20px;
      font-weight: bold;
      color: #9d5275;
    }

    .sa-logout {
      border: 0;
      background: #a94e70;
      color: white;
      padding: 11px 18px;
      border-radius: 9px;
      cursor: pointer;
      font-weight: bold;
    }

    .sa-content {
      max-width: 1200px;
      margin: auto;
      padding: 28px 20px;
    }

    .sa-welcome {
      margin-bottom: 25px;
    }

    .sa-welcome h1 {
      margin: 0 0 8px;
      font-size: 28px;
    }

    .sa-welcome p {
      color: #766b75;
      margin: 0;
    }

    .sa-stats {
      display: grid;
      grid-template-columns: repeat(4, minmax(0, 1fr));
      gap: 16px;
      margin: 25px 0 32px;
    }

    .sa-stat {
      background: white;
      border-radius: 15px;
      padding: 22px;
      box-shadow: 0 4px 16px #00000008;
    }

    .sa-stat span {
      display: block;
      color: #766b75;
      font-size: 14px;
    }

    .sa-stat strong {
      display: block;
      margin-top: 12px;
      font-size: 28px;
      color: #a94e70;
    }

    .sa-section-title {
      margin: 25px 0 16px;
      font-size: 21px;
    }

    .sa-menu {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 15px;
    }

    .sa-menu button {
      background: white;
      border: 1px solid #eee1e7;
      border-radius: 13px;
      padding: 20px;
      text-align: left;
      font-size: 16px;
      font-weight: bold;
      color: #493541;
      cursor: pointer;
      min-height: 75px;
    }

    .sa-menu button:hover {
      border-color: #bd7895;
      background: #fff9fc;
    }

    .sa-menu small {
      display: block;
      color: #8a7b86;
      font-weight: normal;
      margin-top: 7px;
    }

    .sa-footer {
      margin-top: 35px;
      color: #8a7b86;
      font-size: 13px;
      text-align: center;
    }

    @media(max-width:750px) {
      .sa-stats {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .sa-menu {
        grid-template-columns: repeat(2, minmax(0, 1fr));
      }

      .sa-topbar {
        padding: 14px;
      }

      .sa-content {
        padding: 22px 14px;
      }
    }

    @media(max-width:420px) {
      .sa-menu {
        grid-template-columns: 1fr;
      }

      .sa-welcome h1 {
        font-size: 23px;
      }
    }

    @media(max-height:500px) {
      .school-login-overlay {
        overflow-y: auto;
        align-items: flex-start;
      }
    }
  `;

  document.head.appendChild(style);

  const overlay = modal.querySelector(".school-login-overlay");
  const closeButton = modal.querySelector(".school-login-close");
  const form = document.getElementById("schoolLoginForm");
  const heading = document.getElementById("loginHeading");
  const subheading = document.getElementById("loginSubheading");
  const identityLabel = document.getElementById("identityLabel");
  const passwordLabel = document.getElementById("passwordLabel");
  const identityInput = document.getElementById("loginIdentity");
  const passwordInput = document.getElementById("loginPassword");
  const submitButton = document.getElementById("loginSubmit");
  const message = document.getElementById("loginMessage");

  let selectedRole = null;

  function closeLogin() {
    modal.hidden = true;
    form.reset();
    message.textContent = "";
    selectedRole = null;
  }

  closeButton.addEventListener("click", closeLogin);

  overlay.addEventListener("click", event => {
    if (event.target === overlay) closeLogin();
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !modal.hidden) {
      closeLogin();
    }
  });

  // OPEN LOGIN
  function openLogin(role) {
    selectedRole = role;

    const titles = {
      parents: "Parents Login",
      teacher: "Teacher Login",
      admin: "Super Admin Login"
    };

    heading.textContent = titles[role];

    if (role === "admin") {
      identityLabel.textContent = "Email Address";
      identityInput.type = "email";
      identityInput.inputMode = "email";
      identityInput.autocomplete = "username";
      identityInput.placeholder = "Enter Super Admin email";
      identityInput.removeAttribute("maxlength");

      subheading.textContent =
        "Login using your Super Admin email and password.";

      passwordLabel.textContent = "Password";
      passwordInput.placeholder = "Enter your password";
      passwordInput.inputMode = "text";
      passwordInput.removeAttribute("maxlength");

    } else {
      identityLabel.textContent = "Mobile Number";
      identityInput.type = "tel";
      identityInput.inputMode = "numeric";
      identityInput.autocomplete = "tel";
      identityInput.placeholder = "Enter mobile number";
      identityInput.maxLength = 13;

      if (role === "parents") {
        subheading.textContent =
          "Login using your mobile number and PIN.";
        passwordLabel.textContent = "6-digit PIN";
        passwordInput.placeholder = "Enter your 6-digit PIN";
        passwordInput.inputMode = "numeric";
        passwordInput.maxLength = 6;
      } else {
        subheading.textContent =
          "Login using your mobile number and password.";
        passwordLabel.textContent = "Password";
        passwordInput.placeholder = "Enter your password";
        passwordInput.inputMode = "text";
        passwordInput.removeAttribute("maxlength");
      }
    }

    message.textContent = "";
    modal.hidden = false;
    identityInput.focus();
  }

  document.querySelectorAll(".login-card").forEach(card => {
    card.addEventListener("click", event => {
      event.preventDefault();

      const role = card.dataset.login;

      if (["parents", "teacher", "admin"].includes(role)) {
        openLogin(role);
      }
    });
  });

  // MOBILE NUMBER FORMAT
  function formatPhone(value) {
    let phone = value.replace(/\D/g, "");

    if (phone.length === 10) {
      phone = "+91" + phone;
    } else if (phone.length === 12 && phone.startsWith("91")) {
      phone = "+" + phone;
    }

    return phone;
  }

  // SUPER ADMIN DASHBOARD
  async function getCount(table, filterColumn = null, filterValue = null) {
    let query = db
      .from(table)
      .select("*", { count: "exact", head: true });

    if (filterColumn && filterValue) {
      query = query.eq(filterColumn, filterValue);
    }

    const { count, error } = await query;

    if (error) {
      console.warn("Count unavailable:", table, error.message);
      return "—";
    }

    return count ?? 0;
  }

  async function renderSuperAdminDashboard(profile) {
    document.getElementById("superAdminDashboard")?.remove();

    const dashboard = document.createElement("div");
    dashboard.id = "superAdminDashboard";

    const schoolName =
      settings.name || "School Management";

    dashboard.innerHTML = `
      <header class="sa-topbar">
        <div class="sa-brand">${schoolName.replace(/[<>]/g, "")}</div>
        <button class="sa-logout" id="saLogout">
          Logout
        </button>
      </header>

      <main class="sa-content">

        <section class="sa-welcome">
          <h1>Super Admin Panel</h1>
          <p>Welcome, ${String(profile.full_name || "Super Admin").replace(/[<>]/g, "")}</p>
          <p>Yahan se aap apne school ka management control karenge.</p>
        </section>

        <h2 class="sa-section-title">Dashboard Overview</h2>

        <section class="sa-stats">
          <div class="sa-stat">
            <span>Total Students</span>
            <strong id="saStudentCount">...</strong>
          </div>

          <div class="sa-stat">
            <span>Total Teachers</span>
            <strong id="saTeacherCount">...</strong>
          </div>

          <div class="sa-stat">
            <span>Total Parents</span>
            <strong id="saParentCount">...</strong>
          </div>

          <div class="sa-stat">
            <span>Admission Requests</span>
            <strong id="saAdmissionCount">...</strong>
          </div>
        </section>

        <h2 class="sa-section-title">School Management</h2>

        <section class="sa-menu">
          <button data-section="Students">
            Students
            <small>Student records and profiles</small>
          </button>

          <button data-section="Teachers">
            Teachers
            <small>Teacher accounts and details</small>
          </button>

          <button data-section="Parents">
            Parents
            <small>Parent accounts and access</small>
          </button>

          <button data-section="Attendance">
            Attendance
            <small>Daily attendance records</small>
          </button>

          <button data-section="Fees">
            Fees Management
            <small>Fee records and payments</small>
          </button>

          <button data-section="Results">
            Results & Report Cards
            <small>Marks, grades and reports</small>
          </button>

          <button data-section="Notices">
            Notices
            <small>School announcements</small>
          </button>

          <button data-section="School Settings">
            School Settings
            <small>School name and session</small>
          </button>

          <button data-section="PDF Backup">
            PDF Backup
            <small>School data backup</small>
          </button>
        </section>

        <div class="sa-footer">
          Super Admin Access · School Management System
        </div>

      </main>
    `;

    document.body.appendChild(dashboard);

    // LOAD DASHBOARD COUNTS
    const [students, teachers, parents, admissions] =
      await Promise.all([
        getCount("students"),
        getCount("profiles", "role", "teacher"),
        getCount("profiles", "role", "parent"),
        getCount("admissions", "status", "pending")
      ]);

    dashboard.querySelector("#saStudentCount").textContent = students;
    dashboard.querySelector("#saTeacherCount").textContent = teachers;
    dashboard.querySelector("#saParentCount").textContent = parents;
    dashboard.querySelector("#saAdmissionCount").textContent = admissions;

    // SECTION PLACEHOLDERS
    dashboard.querySelectorAll("[data-section]").forEach(button => {
      button.addEventListener("click", () => {
        const section = button.dataset.section;

        showNotice(
          section + " management agle development step mein activate hoga."
        );
      });
    });

    // LOGOUT
    dashboard.querySelector("#saLogout").addEventListener("click", async () => {
      const logoutButton = dashboard.querySelector("#saLogout");
      logoutButton.disabled = true;
      logoutButton.textContent = "Please wait...";

      const { error } = await db.auth.signOut();

      if (error) {
        console.error("Logout error:", error);
        logoutButton.disabled = false;
        logoutButton.textContent = "Logout";
        showNotice("Logout nahi ho paya. Dobara try karein.");
        return;
      }

      dashboard.remove();
      showNotice("You have been logged out successfully.");
    });
  }

  // LOGIN SUBMIT
  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (!selectedRole) return;

    const identity = identityInput.value.trim();
    const password = passwordInput.value;

    if (selectedRole === "admin") {
      if (!identity || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(identity)) {
        message.textContent = "Please enter a valid email address.";
        return;
      }
    } else {
      const phone = formatPhone(identity);

      if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
        message.textContent = "Please enter a valid mobile number.";
        return;
      }

      if (selectedRole === "parents" && !/^\d{6}$/.test(password)) {
        message.textContent = "Please enter your 6-digit PIN.";
        return;
      }
    }

    if (!password) {
      message.textContent = "Please enter your password.";
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Please wait...";
    message.textContent = "Checking login details...";

    try {
      let userId = null;

      // SUPER ADMIN: EMAIL + PASSWORD
      if (selectedRole === "admin") {
        const { data, error } = await db.auth.signInWithPassword({
          email: identity,
          password: password
        });

        if (error) {
          throw new Error("Email ya password galat hai. Dobara check karein.");
        }

        userId = data.user?.id;

      } else {
        // TEACHER / PARENT: EXISTING MOBILE LOGIN
        const phone = formatPhone(identity);

        const { data: loginData, error: loginError } =
          await db.functions.invoke("mobile-login", {
            body: { phone, password }
          });

        if (loginError) throw loginError;

        if (!loginData?.access_token || !loginData?.refresh_token) {
          if (error) {
  console.error("Supabase email login error:", error);
  throw new Error(error.message);
}
        const { error: sessionError } = await db.auth.setSession({
          access_token: loginData.access_token,
          refresh_token: loginData.refresh_token
        });

        if (sessionError) throw sessionError;

        const { data: authData } = await db.auth.getUser();
        userId = authData?.user?.id;
      }

      if (!userId) {
        await db.auth.signOut();
        throw new Error("Login session could not be verified.");
      }

      // VERIFY SCHOOL PROFILE
      const { data: profile, error: profileError } = await db
        .from("profiles")
        .select("id, full_name, role, phone")
        .eq("id", userId)
        .single();

      if (profileError || !profile) {
        await db.auth.signOut();
        throw new Error("Your school profile is not configured.");
      }

      // ROLE PERMISSION
      const allowedRoles = {
        parents: ["parent"],
        teacher: ["teacher"],
        admin: ["super_admin"]
      };

      if (!allowedRoles[selectedRole].includes(profile.role)) {
        await db.auth.signOut();
        throw new Error(
          "This account is not authorized for this login."
        );
      }

      // SUPER ADMIN DASHBOARD
      closeLogin();

      if (profile.role === "super_admin") {
        await renderSuperAdminDashboard(profile);
      } else {
        showNotice("Login successful. Dashboard setup is the next step.");
      }

      console.log("School login successful:", profile.role);

    } catch (error) {
      console.error("Login error:", error);

      message.textContent =
        error.message ||
        "Login failed. Please check your details and account settings.";
    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Login Now";
    }
  });

  console.log("School login system initialized.");

})();
