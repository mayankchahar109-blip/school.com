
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

  if (
    !window.supabase ||
    !config?.url ||
    !config?.anonKey
  ) {
    console.error("Supabase configuration missing.");
    return;
  }

  const db = window.supabase.createClient(
    config.url,
    config.anonKey
  );

  window.schoolSupabase = db;

  console.log("Supabase client initialized.");

  // NOTIFICATION
  const notice = document.getElementById("notice");

  function showNotice(message) {
    if (!notice) {
      alert(message);
      return;
    }

    notice.textContent = message;
    notice.classList.add("show");
  }

  // LOGIN FORM DESIGN
  const modal = document.createElement("div");

  modal.id = "schoolLoginModal";

  modal.innerHTML = `
    <div class="school-login-overlay">
      <div class="school-login-box">

        <button type="button"
          class="school-login-close"
          aria-label="Close">×</button>

        <h2 id="loginHeading">Login</h2>
        <p id="loginSubheading">Enter your details</p>

        <form id="schoolLoginForm">

          <label for="loginPhone">Mobile Number</label>

          <input
            id="loginPhone"
            type="tel"
            inputmode="numeric"
            autocomplete="tel"
            placeholder="Enter mobile number"
            maxlength="13"
            required>

          <label id="passwordLabel" for="loginPassword">
            Password
          </label>

          <input
            id="loginPassword"
            type="password"
            autocomplete="current-password"
            placeholder="Enter password"
            required>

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
  // LOGIN FORM STYLES
  const style = document.createElement("style");

  style.textContent = `
    .school-login-overlay {
      position: fixed;
      inset: 0;
      z-index: 99999;
      background: rgba(30, 25, 35, .65);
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
      font-family: Arial, sans-serif;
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

    @media(max-height: 500px) {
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
  const passwordLabel = document.getElementById("passwordLabel");
  const phoneInput = document.getElementById("loginPhone");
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

  // OPEN DIFFERENT LOGIN FORMS
  function openLogin(role) {
    selectedRole = role;

    const titles = {
      parents: "Parents Login",
      teacher: "Teacher Login",
      admin: "Admin Login"
    };

    heading.textContent = titles[role];

    if (role === "parents") {
      subheading.textContent = "Login using your mobile number and PIN.";
      passwordLabel.textContent = "6-digit PIN";
      passwordInput.placeholder = "Enter your 6-digit PIN";
      passwordInput.inputMode = "numeric";
      passwordInput.maxLength = 6;
    } else {
      subheading.textContent = "Login using your mobile number and password.";
      passwordLabel.textContent = "Password";
      passwordInput.placeholder = "Enter your password";
      passwordInput.inputMode = "text";
      passwordInput.removeAttribute("maxlength");
    }

    message.textContent = "";
    modal.hidden = false;
    phoneInput.focus();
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

  // LOGIN SUBMISSION
  form.addEventListener("submit", async event => {
    event.preventDefault();

    if (!selectedRole) return;

    const phone = formatPhone(phoneInput.value.trim());
    const password = passwordInput.value;

    if (!/^\+[1-9]\d{7,14}$/.test(phone)) {
      message.textContent = "Please enter a valid mobile number.";
      return;
    }

    if (selectedRole === "parents" && !/^\d{6}$/.test(password)) {
      message.textContent = "Please enter your 6-digit PIN.";
      return;
    }

    if (!password) {
      message.textContent = "Please enter your password.";
      return;
    }

    submitButton.disabled = true;
    submitButton.textContent = "Please wait...";
    message.textContent = "Checking login details...";

    try {
      // Supabase phone + password authentication
      const { data, error } = await db.auth.signInWithPassword({
        phone,
        password
      });

      if (error) throw error;

      // Fetch signed-in user's own profile
      const { data: profile, error: profileError } = await db
        .from("profiles")
        .select("id, full_name, role, phone")
        .eq("id", data.user.id)
        .single();

      if (profileError || !profile) {
        await db.auth.signOut();
        throw new Error("Your school profile is not configured.");
      }

      // Role verification
      const allowedRoles = {
        parents: ["parent"],
        teacher: ["teacher"],
        admin: ["super_admin", "principal"]
      };

      if (!allowedRoles[selectedRole].includes(profile.role)) {
        await db.auth.signOut();
        throw new Error("This account is not authorized for this login.");
      }

      closeLogin();

      showNotice(
        "Welcome " + profile.full_name +
        "! Login successful. Your dashboard setup is the next step."
      );

      console.log("Authenticated school user:", profile.role);

    } catch (error) {
      console.error("Login error:", error);

      message.textContent =
        error.message === "Invalid login credentials"
          ? "Mobile number or PIN/password is incorrect."
          : error.message || "Login failed. Please try again.";

    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Login Now";
    }
  });

  console.log("School login forms are ready.");

})();
