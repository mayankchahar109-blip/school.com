```javascript
(() => {
  "use strict";

  document.addEventListener("DOMContentLoaded", () => {
    // ---------------------------------
    // 1. SCHOOL SETTINGS
    // ---------------------------------
    const settings = window.SCHOOL_SETTINGS || {};

    document.querySelectorAll("[data-school-name]").forEach((el) => {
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

    // ---------------------------------
    // 2. MOBILE MENU
    // ---------------------------------
    const menuButton = document.getElementById("menuButton");
    const mobileNav = document.getElementById("mobileNav");

    if (menuButton && mobileNav) {
      menuButton.addEventListener("click", () => {
        mobileNav.classList.toggle("open");
      });
    }

    // ---------------------------------
    // 3. CONTACT LINK
    // ---------------------------------
    const contact = document.querySelector(".contact-pill");

    if (contact && settings.phone) {
      contact.href = `tel:${settings.phone}`;
    }

    // ---------------------------------
    // 4. SUPABASE CONNECTION
    // ---------------------------------
    const config = window.SUPABASE_CONFIG;

    if (
      !window.supabase ||
      !config ||
      !config.url ||
      !config.anonKey
    ) {
      console.error("Supabase configuration missing.");
    } else {
      window.schoolSupabase = window.supabase.createClient(
        config.url,
        config.anonKey
      );
      console.log("Supabase client initialized.");
    }

    // ---------------------------------
    // 5. CREATE LOGIN MODAL
    // ---------------------------------
    const modal = document.createElement("div");

    modal.id = "schoolLoginModal";
    modal.hidden = true;

    modal.innerHTML = `
      <div class="school-login-box" role="dialog" aria-modal="true"
           aria-labelledby="schoolLoginTitle">

        <button type="button" id="schoolLoginClose"
                class="school-login-close" aria-label="Close">
          &times;
        </button>

        <h2 id="schoolLoginTitle">Login</h2>
        <p id="schoolLoginDescription"></p>

        <form id="schoolLoginForm">
          <label for="schoolLoginPhone">Mobile Number</label>
          <input
            id="schoolLoginPhone"
            type="tel"
            inputmode="numeric"
            autocomplete="tel"
            maxlength="10"
            placeholder="Enter mobile number"
            required
          >

          <label for="schoolLoginPassword" id="schoolPasswordLabel">
            Password
          </label>
          <input
            id="schoolLoginPassword"
            type="password"
            autocomplete="current-password"
            placeholder="Enter password"
            required
          >

          <button type="submit" id="schoolLoginSubmit">
            Login
          </button>

          <p id="schoolLoginMessage" role="status"></p>
        </form>
      </div>
    `;

    const modalStyle = document.createElement("style");

    modalStyle.textContent = `
      #schoolLoginModal {
        position: fixed;
        inset: 0;
        z-index: 99999;
        display: flex;
        align-items: center;
        justify-content: center;
        padding: 16px;
        background: rgba(0, 0, 0, 0.55);
      }

      #schoolLoginModal[hidden] {
        display: none !important;
      }

      .school-login-box {
        position: relative;
        width: 100%;
        max-width: 390px;
        padding: 30px 24px;
        border-radius: 18px;
        background: #fffaf7;
        box-shadow: 0 15px 50px rgba(0,0,0,.2);
        font-family: Arial, sans-serif;
      }

      .school-login-box h2 {
        margin: 0 0 8px;
        color: #503b43;
        text-align: center;
      }

      .school-login-box p {
        color: #71616a;
        text-align: center;
      }

      .school-login-box label {
        display: block;
        margin: 16px 0 6px;
        color: #503b43;
        font-weight: 600;
      }

      .school-login-box input {
        box-sizing: border-box;
        width: 100%;
        padding: 13px;
        border: 1px solid #dfcbd1;
        border-radius: 9px;
        font-size: 16px;
      }

      .school-login-box form button {
        width: 100%;
        margin-top: 22px;
        padding: 13px;
        border: 0;
        border-radius: 9px;
        background: #a65f78;
        color: white;
        font-size: 16px;
        font-weight: bold;
        cursor: pointer;
      }

      .school-login-close {
        position: absolute;
        top: 8px;
        right: 13px;
        border: 0;
        background: transparent;
        color: #503b43;
        font-size: 29px;
        cursor: pointer;
      }

      #schoolLoginMessage {
        min-height: 20px;
        font-size: 13px;
      }
    `;

    document.head.appendChild(modalStyle);
    document.body.appendChild(modal);

    // ---------------------------------
    // 6. MODAL ELEMENTS
    // ---------------------------------
    const loginForm = document.getElementById("schoolLoginForm");
    const closeButton = document.getElementById("schoolLoginClose");
    const title = document.getElementById("schoolLoginTitle");
    const description = document.getElementById("schoolLoginDescription");
    const passwordLabel = document.getElementById("schoolPasswordLabel");
    const phoneInput = document.getElementById("schoolLoginPhone");
    const passwordInput = document.getElementById("schoolLoginPassword");
    const message = document.getElementById("schoolLoginMessage");
    const submitButton = document.getElementById("schoolLoginSubmit");

    let selectedRole = "";

    // Modal is always closed when the page first loads.
    modal.hidden = true;

    function openLogin(role) {
      selectedRole = role;

      const roleNames = {
        parents: "Parent",
        teacher: "Teacher",
        admin: "Admin"
      };

      title.textContent = `${roleNames[role]} Login`;
      description.textContent =
        role === "parents"
          ? "Login using your registered mobile number and PIN."
          : "Login using your registered mobile number and password.";

      passwordLabel.textContent =
        role === "parents" ? "6-digit PIN" : "Password";

      passwordInput.placeholder =
        role === "parents" ? "Enter your 6-digit PIN" : "Enter password";

      passwordInput.maxLength = role === "parents" ? 6 : 100;
      passwordInput.inputMode =
        role === "parents" ? "numeric" : "text";

      phoneInput.value = "";
      passwordInput.value = "";
      message.textContent = "";

      // Open only after a login-card click.
      modal.hidden = false;
      phoneInput.focus();
    }

    function closeLogin() {
      modal.hidden = true;
      loginForm.reset();
      message.textContent = "";
    }

    closeButton.addEventListener("click", closeLogin);

    modal.addEventListener("click", (event) => {
      if (event.target === modal) closeLogin();
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !modal.hidden) {
        closeLogin();
      }
    });

    // ---------------------------------
    // 7. LOGIN CARD CLICK
    // ---------------------------------
    document.querySelectorAll(".login-card").forEach((card) => {
      card.addEventListener("click", (event) => {
        event.preventDefault();

        const role = card.dataset.login;

        if (["parents", "teacher", "admin"].includes(role)) {
          openLogin(role);
        }
      });
    });

    // ---------------------------------
    // 8. LOGIN SUBMISSION
    // ---------------------------------
    loginForm.addEventListener("submit", async (event) => {
      event.preventDefault();

      const supabaseClient = window.schoolSupabase;

      if (!supabaseClient) {
        message.textContent = "Supabase connection is not configured.";
        return;
      }

      const phone = phoneInput.value.trim();
      const password = passwordInput.value;

      if (!/^[0-9]{10}$/.test(phone)) {
        message.textContent = "Please enter a valid 10-digit mobile number.";
        return;
      }

      if (selectedRole === "parents" && !/^[0-9]{6}$/.test(password)) {
        message.textContent = "Please enter your 6-digit PIN.";
        return;
      }

      submitButton.disabled = true;
      submitButton.textContent = "Please wait...";
      message.textContent = "";

      try {
        // Supabase Phone + Password authentication
        const { data, error } =
          await supabaseClient.auth.signInWithPassword({
            phone: phone,
            password: password
          });

        if (error) throw error;

        const user = data.user;

        if (!user) {
          throw new Error("Login could not be verified.");
        }

        // Get the role from the user's own profile.
        const { data: profile, error: profileError } =
          await supabaseClient
            .from("profiles")
            .select("full_name, role, phone")
            .eq("id", user.id)
            .maybeSingle();

        if (profileError) throw profileError;

        if (!profile) {
          throw new Error("Your profile was not found. Contact school admin.");
        }

        const allowedRoles = {
          parents: ["parent"],
          teacher: ["teacher"],
          admin: ["super_admin", "principal"]
        };

        if (!allowedRoles[selectedRole].includes(profile.role)) {
          await supabaseClient.auth.signOut();
          throw new Error("You do not have permission to use this login.");
        }

        message.textContent = "Login successful.";

        // Dashboard will be connected in the next development step.
        setTimeout(() => {
          closeLogin();
          alert(
            `Welcome ${profile.full_name || "User"}! Your login is successful.`
          );
        }, 500);

      } catch (error) {
        console.error("Login error:", error);
        message.textContent =
          error.message || "Login failed. Please try again.";
      } finally {
        submitButton.disabled = false;
        submitButton.textContent = "Login";
      }
    });
  });
})();
```
