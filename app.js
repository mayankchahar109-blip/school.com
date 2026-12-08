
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

  // =====================================
  // 2. MOBILE MENU
  // =====================================

  const menu = document.getElementById("mobileNav");
  const menuButton = document.getElementById("menuButton");

  menuButton?.addEventListener("click", () => {
    menu?.classList.toggle("open");
  });

  // =====================================
  // 3. SUPABASE CONNECTION
  // =====================================

  const config = window.SUPABASE_CONFIG;

  if (
    !window.supabase ||
    !config?.url ||
    !config?.anonKey
  ) {
    console.error("Supabase configuration missing.");
    alert("Supabase connection settings nahi mile.");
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
  // 4. NOTIFICATION
  // =====================================

  const notice = document.getElementById("notice");

  function showNotice(messageText) {
    if (!notice) {
      alert(messageText);
      return;
    }

    notice.textContent = messageText;
    notice.classList.add("show");
  }

  // =====================================
  // 5. LOGIN MODAL
  // =====================================

  const modal = document.createElement("div");
  modal.id = "schoolLoginModal";

  modal.innerHTML = `
    <div class="school-login-overlay">
      <div class="school-login-box">

        <button type="button"
          class="school-login-close"
          aria-label="Close">×</button>

        <h2>Super Admin Login</h2>

        <p>Login using your email and password.</p>

        <form id="schoolLoginForm">

          <label for="loginIdentity">Email Address</label>

          <input
            id="loginIdentity"
            type="email"
            autocomplete="username"
            placeholder="Enter Super Admin email"
            required
          >

          <label for="loginPassword">Password</label>

          <input
            id="loginPassword"
            type="password"
            autocomplete="current-password"
            placeholder="Enter password"
            required
          >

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

  // =====================================
  // 6. DESIGN
  // =====================================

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
      overflow-wrap: anywhere;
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
    }

    #schoolLoginModal[hidden] {
      display: none;
    }

    #superAdminDashboard {
      position: fixed;
      inset: 0;
      z-index: 100000;
      background: #f6f2f5;
      color: #342b35;
      font-family: Arial,sans-serif;
      overflow-y: auto;
    }

    .sa-topbar {
      background: white;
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
      margin: 5px 0;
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
  `;

  document.head.appendChild(style);

  // =====================================
  // 7. LOGIN ELEMENTS
  // =====================================

  const overlay = modal.querySelector(".school-login-overlay");
  const closeButton = modal.querySelector(".school-login-close");
  const form = document.getElementById("schoolLoginForm");
  const identityInput = document.getElementById("loginIdentity");
  const passwordInput = document.getElementById("loginPassword");
  const submitButton = document.getElementById("loginSubmit");
  const message = document.getElementById("loginMessage");

  function openLogin() {
    modal.hidden = false;
    message.textContent = "";
    form.reset();
    identityInput.focus();
  }

  function closeLogin() {
    modal.hidden = true;
    form.reset();
    message.textContent = "";
  }

  closeButton.addEventListener("click", closeLogin);

  overlay.addEventListener("click", event => {
    if (event.target === overlay) closeLogin();
  });

  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !modal.hidden) closeLogin();
  });

  // =====================================
  // 8. ADMIN LOGIN BUTTON
  // =====================================

  document.querySelectorAll(".login-card").forEach(card => {
    card.addEventListener("click", event => {
      event.preventDefault();

      const role = card.dataset.login;

      if (role === "admin") {
        openLogin();
      } else {
        showNotice(
          "Teacher aur Parent login agle setup mein activate honge."
        );
      }
    });
  });

  // =====================================
  // 9. DASHBOARD COUNTS
  // =====================================

  async function getCount(table, column, value) {
    let query = db
      .from(table)
      .select("*", { count: "exact", head: true });

    if (column && value) {
      query = query.eq(column, value);
    }

    const { count, error } = await query;

    if (error) {
      console.warn("Count unavailable:", table, error.message);
      return "—";
    }

    return count ?? 0;
  }

  // =====================================
  // 10. SUPER ADMIN DASHBOARD
  // =====================================

  async function renderSuperAdminDashboard(profile) {
    document.getElementById("superAdminDashboard")?.remove();

    const dashboard = document.createElement("div");
    dashboard.id = "superAdminDashboard";

    dashboard.innerHTML = `
      <header class="sa-topbar">
        <div class="sa-brand" id="saSchoolName"></div>
        <button class="sa-logout" id="saLogout">Logout</button>
      </header>

      <main class="sa-content">

        <section class="sa-welcome">
          <h1>Super Admin Panel</h1>
          <p id="saWelcomeName"></p>
          <p>School Management Control Center</p>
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

    dashboard.querySelector("#saSchoolName").textContent =
      settings.name || "School Management";

    dashboard.querySelector("#saWelcomeName").textContent =
      "Welcome, " + (profile.full_name || "Super Admin");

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

    dashboard.querySelectorAll("[data-section]").forEach(button => {
      button.addEventListener("click", () => {
        showNotice(
          button.dataset.section +
          " management agle development step mein activate hoga."
        );
      });
    });

    dashboard.querySelector("#saLogout").addEventListener("click", async () => {
      const button = dashboard.querySelector("#saLogout");

      button.disabled = true;
      button.textContent = "Please wait...";

      const { error } = await db.auth.signOut();

      if (error) {
        console.error("Logout error:", error);
        button.disabled = false;
        button.textContent = "Logout";
        showNotice("Logout nahi ho paya. Dobara try karein.");
        return;
      }

      dashboard.remove();
      showNotice("Logout successful.");
    });
  }

  // =====================================
  // 11. SUPER ADMIN LOGIN
  // =====================================

  form.addEventListener("submit", async event => {
    event.preventDefault();

    const email = identityInput.value.trim();
    const password = passwordInput.value;

    if (!email || !password) {
      message.textContent = "Email aur password dono bhariye.";
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Please wait...";
    message.textContent = "Checking login...";

    let loginStage = "Email login";

    try {
      // Step 1: Login
      const { data: loginData, error: loginError } =
        await db.auth.signInWithPassword({
          email,
          password
        });

      if (loginError) {
        throw new Error(loginError.message);
      }

      if (!loginData?.user?.id) {
        throw new Error("Supabase User ID nahi mila.");
      }

      // Step 2: Verify current session
      loginStage = "Session verification";

      const { data: authData, error: authError } =
        await db.auth.getUser();

      if (authError) {
        throw new Error(authError.message);
      }

      if (!authData?.user?.id) {
        throw new Error("Login session verify nahi hua.");
      }

      // Use the authenticated user's exact ID
      const userId = authData.user.id;

      console.log("Logged-in User ID:", userId);

      // Step 3: Fetch profile
      loginStage = "Super Admin profile verification";

      const {
        data: profile,
        error: profileError
      } = await db
        .from("profiles")
        .select("id, full_name, role, phone")
        .eq("id", userId)
        .maybeSingle();

      if (profileError) {
        console.error("Profile query error:", profileError);

        throw new Error(
          "Supabase error: " +
          profileError.message +
          " | Code: " +
          (profileError.code || "Not available")
        );
      }

      if (!profile) {
        console.error("Profile row not visible for User ID:", userId);

        throw new Error(
          "Profile row nahi mili. Login User ID: " + userId +
          ". Profiles table ID aur RLS SELECT policy check karein."
        );
      }

      console.log("Profile received:", profile);

      // Step 4: Normalize role
      loginStage = "Role verification";

      const normalizedRole = String(profile.role || "")
        .trim()
        .toLowerCase()
        .replace(/[\s-]+/g, "_");

      if (normalizedRole !== "super_admin") {
        throw new Error(
          "Is account ka role '" + profile.role +
          "' hai. Required role: super_admin."
        );
      }

      // Step 5: Open dashboard
      closeLogin();

      await renderSuperAdminDashboard(profile);

      console.log("Super Admin login successful.");

    } catch (error) {
      console.error("Super Admin login error:", error);

      message.textContent =
        loginStage + ": " +
        (error.message || "Unknown error");

      // Do not hide the actual error behind a generic message.
      // Sign out so an unverified account is not left logged in.
      try {
        await db.auth.signOut();
      } catch (signOutError) {
        console.error("Sign out error:", signOutError);
      }

    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Login Now";
    }
  });

  console.log("School website initialized.");

})();
