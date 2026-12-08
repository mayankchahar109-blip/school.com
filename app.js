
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

  function showNotice(text) {
    if (!notice) {
      alert(text);
      return;
    }

    notice.textContent = text;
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

    /* SUPER ADMIN DASHBOARD */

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

    /* STUDENT MANAGEMENT */

    #studentManagement {
      position: fixed;
      inset: 0;
      z-index: 100001;
      background: #f8f3f6;
      color: #342b35;
      font-family: Arial,sans-serif;
      overflow-y: auto;
      padding: 18px;
      box-sizing: border-box;
    }

    .sm-container {
      max-width: 1150px;
      margin: auto;
    }

    .sm-header {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 12px;
      flex-wrap: wrap;
      margin-bottom: 22px;
    }

    .sm-header h1 {
      margin: 0;
      font-size: 25px;
    }

    .sm-button {
      border: 0;
      border-radius: 9px;
      padding: 11px 16px;
      cursor: pointer;
      font-weight: bold;
      background: #a94e70;
      color: white;
    }

    .sm-button.secondary {
      background: #776b75;
    }

    .sm-button.danger {
      background: #b33c4b;
    }

    .sm-card {
      background: white;
      padding: 20px;
      border-radius: 14px;
      margin-bottom: 18px;
      box-shadow: 0 3px 14px #00000008;
    }

    .sm-tools {
      display: grid;
      grid-template-columns: 2fr 1fr;
      gap: 12px;
    }

    .sm-input,
    .sm-select {
      width: 100%;
      box-sizing: border-box;
      padding: 12px;
      border: 1px solid #dfd0d8;
      border-radius: 8px;
      background: white;
      font-size: 15px;
      color: #342b35;
    }

    .sm-form-grid {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
      gap: 14px;
    }

    .sm-field label {
      display: block;
      margin-bottom: 7px;
      font-weight: bold;
      font-size: 14px;
    }

    .sm-field.full {
      grid-column: 1 / -1;
    }

    .sm-actions {
      display: flex;
      gap: 8px;
      flex-wrap: wrap;
      margin-top: 16px;
    }

    .sm-table-wrap {
      overflow-x: auto;
    }

    .sm-table {
      width: 100%;
      border-collapse: collapse;
      min-width: 750px;
    }

    .sm-table th,
    .sm-table td {
      padding: 12px;
      text-align: left;
      border-bottom: 1px solid #eee5ea;
      font-size: 14px;
    }

    .sm-table th {
      background: #fbf5f8;
      color: #70455b;
    }

    .sm-table td button {
      margin: 2px;
    }

    .sm-status {
      padding: 12px;
      border-radius: 8px;
      background: #f8edf2;
      margin: 12px 0;
      overflow-wrap: anywhere;
    }

    .sm-empty {
      text-align: center;
      padding: 25px;
      color: #807580;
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

      .sm-tools {
        grid-template-columns: 1fr;
      }
    }

    @media(max-width:480px) {
      .sa-menu {
        grid-template-columns: 1fr;
      }

      .sa-welcome h1 {
        font-size: 23px;
      }

      .sm-form-grid {
        grid-template-columns: 1fr;
      }

      .sm-field.full {
        grid-column: auto;
      }

      #studentManagement {
        padding: 12px;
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
    // LOGIN CARDS CLICK HANDLER
  document.querySelectorAll(".login-card").forEach(card => {
    card.addEventListener("click", event => {
      event.preventDefault();

      const role = card.dataset.login;

      if (role === "admin") {
        openLogin();
      } else {
        showNotice(
          role === "parents"
            ? "Parent Login abhi activate nahi hua hai."
            : "Teacher Login abhi activate nahi hua hai."
        );
      }
    });
  });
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
  // 8. DASHBOARD COUNTS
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
  // 9. STUDENTS MANAGEMENT
  // =====================================

  let studentPanel = null;
  let studentRows = [];
  let editingStudentId = null;

  const classOptions = [
    "Nursery",
    "LKG",
    "UKG",
    "1",
    "2",
    "3",
    "4",
    "5",
    "6",
    "7",
    "8",
    "9",
    "10"
  ];

  function makeStudentField(label, id, type = "text", required = true) {
    return `
      <div class="sm-field">
        <label for="${id}">${label}</label>
        <input
          class="sm-input"
          id="${id}"
          type="${type}"
          ${required ? "required" : ""}
        >
      </div>
    `;
  }

  function createStudentPanel() {
    studentPanel?.remove();

    studentPanel = document.createElement("div");
    studentPanel.id = "studentManagement";

    studentPanel.innerHTML = `
      <div class="sm-container">

        <div class="sm-header">
          <h1>Students Management</h1>

          <div class="sm-actions">
            <button class="sm-button secondary" id="smBack">
              Back to Dashboard
            </button>
            <button class="sm-button" id="smAddNew">
              + Add Student
            </button>
          </div>
        </div>

        <section class="sm-card" id="smFormCard" hidden>
          <h2 id="smFormHeading">Add New Student</h2>

          <form id="smStudentForm">
            <div class="sm-form-grid">

              ${makeStudentField("Admission Number", "smAdmission")}

              ${makeStudentField("Student Full Name", "smName")}

              <div class="sm-field">
                <label for="smClass">Class</label>
                <select class="sm-select" id="smClass" required>
                  <option value="">Select Class</option>
                  ${classOptions.map(c =>
                    `<option value="${c}">${c}</option>`
                  ).join("")}
                </select>
              </div>

              ${makeStudentField("Section", "smSection")}

              ${makeStudentField("Academic Session", "smSession")}

              ${makeStudentField("Date of Birth", "smDob", "date", false)}

            </div>

            <div class="sm-actions">
              <button type="submit" class="sm-button" id="smSave">
                Save Student
              </button>

              <button type="button" class="sm-button secondary" id="smCancel">
                Cancel
              </button>
            </div>

            <div class="sm-status" id="smFormStatus" hidden></div>
          </form>
        </section>

        <section class="sm-card">
          <h2>Student Records</h2>

          <div class="sm-tools">
            <input
              class="sm-input"
              id="smSearch"
              type="search"
              placeholder="Search by name or admission number..."
            >

            <select class="sm-select" id="smFilter">
              <option value="">All Classes</option>
              ${classOptions.map(c =>
                `<option value="${c}">${c}</option>`
              ).join("")}
            </select>
          </div>

          <div class="sm-status" id="smListStatus">
            Loading students...
          </div>

          <div class="sm-table-wrap">
            <table class="sm-table">
              <thead>
                <tr>
                  <th>Admission No.</th>
                  <th>Student Name</th>
                  <th>Class</th>
                  <th>Section</th>
                  <th>Session</th>
                  <th>Date of Birth</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody id="smTableBody"></tbody>
            </table>
          </div>
        </section>

      </div>
    `;

    document.body.appendChild(studentPanel);

    studentPanel.querySelector("#smBack").addEventListener("click", () => {
      studentPanel.remove();
      studentPanel = null;
    });

    studentPanel.querySelector("#smAddNew").addEventListener("click", () => {
      resetStudentForm();
      studentPanel.querySelector("#smFormCard").hidden = false;
      studentPanel.querySelector("#smFormHeading").textContent =
        "Add New Student";
    });

    studentPanel.querySelector("#smCancel").addEventListener("click", () => {
      resetStudentForm();
      studentPanel.querySelector("#smFormCard").hidden = true;
    });

    studentPanel.querySelector("#smSearch").addEventListener("input", renderStudentRows);

    studentPanel.querySelector("#smFilter").addEventListener("change", renderStudentRows);

    studentPanel.querySelector("#smStudentForm").addEventListener(
      "submit",
      saveStudent
    );

    loadStudents();
  }

  function resetStudentForm() {
    const studentForm = studentPanel.querySelector("#smStudentForm");
    studentForm.reset();

    editingStudentId = null;

    studentPanel.querySelector("#smFormHeading").textContent =
      "Add New Student";

    studentPanel.querySelector("#smSave").textContent =
      "Save Student";

    studentPanel.querySelector("#smFormStatus").hidden = true;

    studentPanel.querySelector("#smSession").value =
      settings.academicSession || "2026-2027";
  }

  async function loadStudents() {
    const status = studentPanel.querySelector("#smListStatus");
    const tbody = studentPanel.querySelector("#smTableBody");

    status.hidden = false;
    status.textContent = "Loading students...";
    tbody.replaceChildren();

    const { data, error } = await db
      .from("students")
      .select(
        "id, admission_number, full_name, class_name, section, academic_session, date_of_birth"
      )
      .order("full_name", { ascending: true });

    if (error) {
      console.error("Load students error:", error);

      status.textContent =
        "Students load nahi hue: " + error.message;

      return;
    }

    studentRows = data || [];

    status.textContent =
      "Total students: " + studentRows.length;

    renderStudentRows();
  }

  function renderStudentRows() {
    if (!studentPanel) return;

    const tbody = studentPanel.querySelector("#smTableBody");
    const search = studentPanel.querySelector("#smSearch").value
      .trim()
      .toLowerCase();

    const selectedClass =
      studentPanel.querySelector("#smFilter").value;

    tbody.replaceChildren();

    const filtered = studentRows.filter(student => {
      const matchesSearch =
        String(student.full_name || "").toLowerCase().includes(search) ||
        String(student.admission_number || "").toLowerCase().includes(search);

      const matchesClass =
        !selectedClass || student.class_name === selectedClass;

      return matchesSearch && matchesClass;
    });

    if (!filtered.length) {
      const row = document.createElement("tr");
      const cell = document.createElement("td");

      cell.colSpan = 7;
      cell.className = "sm-empty";
      cell.textContent = "Koi student record nahi mila.";

      row.appendChild(cell);
      tbody.appendChild(row);
      return;
    }

    filtered.forEach(student => {
      const row = document.createElement("tr");

      const values = [
        student.admission_number,
        student.full_name,
        student.class_name,
        student.section,
        student.academic_session,
        student.date_of_birth
      ];

      values.forEach(value => {
        const cell = document.createElement("td");
        cell.textContent = value || "—";
        row.appendChild(cell);
      });

      const actionCell = document.createElement("td");

      const editButton = document.createElement("button");
      editButton.className = "sm-button";
      editButton.textContent = "Edit";

      editButton.addEventListener("click", () => {
        editStudent(student);
      });

      const deleteButton = document.createElement("button");
      deleteButton.className = "sm-button danger";
      deleteButton.textContent = "Delete";

      deleteButton.addEventListener("click", () => {
        deleteStudent(student);
      });

      actionCell.append(editButton, deleteButton);
      row.appendChild(actionCell);
      tbody.appendChild(row);
    });
  }

  async function saveStudent(event) {
    event.preventDefault();

    const formStatus = studentPanel.querySelector("#smFormStatus");
    const saveButton = studentPanel.querySelector("#smSave");

    const student = {
      admission_number: studentPanel.querySelector("#smAdmission").value.trim(),
      full_name: studentPanel.querySelector("#smName").value.trim(),
      class_name: studentPanel.querySelector("#smClass").value,
      section: studentPanel.querySelector("#smSection").value.trim(),
      academic_session: studentPanel.querySelector("#smSession").value.trim(),
      date_of_birth: studentPanel.querySelector("#smDob").value || null
    };

    if (
      !student.admission_number ||
      !student.full_name ||
      !student.class_name ||
      !student.section ||
      !student.academic_session
    ) {
      formStatus.hidden = false;
      formStatus.textContent = "Sabhi zaroori details bhariye.";
      return;
    }

    saveButton.disabled = true;
    saveButton.textContent = "Saving...";

    formStatus.hidden = false;
    formStatus.textContent = "Please wait...";

    try {
      let result;

      if (editingStudentId) {
        result = await db
          .from("students")
          .update(student)
          .eq("id", editingStudentId);
      } else {
        result = await db
          .from("students")
          .insert(student);
      }

      if (result.error) {
        throw result.error;
      }

      formStatus.textContent = editingStudentId
        ? "Student details updated successfully."
        : "Student added successfully.";

      resetStudentForm();
      studentPanel.querySelector("#smFormCard").hidden = true;

      await loadStudents();

      showNotice(
        editingStudentId
          ? "Student updated successfully."
          : "New student added successfully."
      );

    } catch (error) {
      console.error("Save student error:", error);

      formStatus.hidden = false;
      formStatus.textContent =
        "Save nahi hua: " + (error.message || "Unknown error");

    } finally {
      saveButton.disabled = false;
      saveButton.textContent = editingStudentId
        ? "Update Student"
        : "Save Student";
    }
  }

  function editStudent(student) {
    editingStudentId = student.id;

    studentPanel.querySelector("#smFormCard").hidden = false;
    studentPanel.querySelector("#smFormHeading").textContent =
      "Edit Student Details";

    studentPanel.querySelector("#smAdmission").value =
      student.admission_number || "";

    studentPanel.querySelector("#smName").value =
      student.full_name || "";

    studentPanel.querySelector("#smClass").value =
      student.class_name || "";

    studentPanel.querySelector("#smSection").value =
      student.section || "";

    studentPanel.querySelector("#smSession").value =
      student.academic_session || "";

    studentPanel.querySelector("#smDob").value =
      student.date_of_birth || "";

    studentPanel.querySelector("#smSave").textContent =
      "Update Student";

    studentPanel.querySelector("#smFormStatus").hidden = true;

    studentPanel.querySelector("#smFormCard").scrollIntoView({
      behavior: "smooth"
    });
  }

  async function deleteStudent(student) {
    const confirmed = window.confirm(
      "Kya aap " + student.full_name +
      " ka student record delete karna chahte hain?"
    );

    if (!confirmed) return;

    const { error } = await db
      .from("students")
      .delete()
      .eq("id", student.id);

    if (error) {
      console.error("Delete student error:", error);

      showNotice(
        "Delete nahi hua: " + error.message
      );

      return;
    }

    showNotice("Student record delete ho gaya.");

    await loadStudents();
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
            <small>Add, edit, search and manage students</small>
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
        if (button.dataset.section === "Students") {
          createStudentPanel();
          return;
        }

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

      studentPanel?.remove();
      studentPanel = null;

      dashboard.remove();
      showNotice("Logout successful.");
    });
  }

  // =====================================
  // 11. SUPER ADMIN EMAIL LOGIN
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

      loginStage = "Session verification";

      const { data: authData, error: authError } =
        await db.auth.getUser();

      if (authError) {
        throw new Error(authError.message);
      }

      if (!authData?.user?.id) {
        throw new Error("Login session verify nahi hua.");
      }

      loginStage = "Super Admin profile verification";

      const { data: profile, error: profileError } = await db
        .from("profiles")
        .select("id, full_name, role, phone")
        .eq("id", authData.user.id)
        .maybeSingle();

      if (profileError) {
        throw new Error(profileError.message);
      }

      if (!profile) {
        throw new Error(
          "Profile nahi mili. User ID: " + authData.user.id
        );
      }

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

      closeLogin();

      await renderSuperAdminDashboard(profile);

      console.log("Super Admin login successful.");

    } catch (error) {
      console.error("Super Admin login error:", error);

      message.textContent =
        loginStage + ": " +
        (error.message || "Unknown error");

      await db.auth.signOut();

    } finally {
      submitButton.disabled = false;
      submitButton.textContent = "Login Now";
    }
  });

  console.log("School website initialized.");

})();
