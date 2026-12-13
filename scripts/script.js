/* =========================================
   JOST University - site scripts
   Each feature checks that its elements exist,
   so this file is safe to load on any page.
   ========================================= */

document.addEventListener("DOMContentLoaded", () => {
  initSidebarNav();
  initCourseRegistration();
  initTimetableToday();
  initAssignmentUploads();
  initResultsFilter();
  initLibrarySearch();
  initComplaintForm();
  initSettingsForm();
  initLogout();
});

/* ---------- helpers ---------- */

// Shows a message under a form (or other element). type: "success" | "error"
function showMessage(target, text, type = "success") {
  let box = target.querySelector(":scope > .form-message");
  if (!box) {
    box = document.createElement("p");
    box.className = "form-message";
    box.setAttribute("role", "status");
    box.setAttribute("aria-live", "polite");
    target.appendChild(box);
  }
  box.textContent = text;
  box.classList.remove("success", "error");
  box.classList.add(type);

  clearTimeout(box.hideTimer);
  box.hideTimer = setTimeout(() => box.remove(), 5000);
}

function formatDate(date) {
  return date.toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

/* ---------- 1. sidebar: highlight current section ---------- */

function initSidebarNav() {
  const links = document.querySelectorAll(".portal-sidebar-nav a[href^='#']");
  if (!links.length) return;

  const setActive = (id) => {
    links.forEach((link) => {
      const isMatch = link.getAttribute("href") === `#${id}`;
      link.parentElement.classList.toggle("active", isMatch);
      if (isMatch) {
        link.setAttribute("aria-current", "true");
      } else {
        link.removeAttribute("aria-current");
      }
    });
  };

  links.forEach((link) => {
    link.addEventListener("click", () => setActive(link.hash.slice(1)));
  });

  // Update the active link while the user scrolls through sections
  const sections = [...links]
    .map((link) => document.querySelector(link.hash))
    .filter(Boolean);

  if (!("IntersectionObserver" in window)) return;

  const observer = new IntersectionObserver(
    (entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) setActive(entry.target.id);
      });
    },
    // a section counts as "current" when it crosses the upper part of the screen
    { rootMargin: "-20% 0px -70% 0px" },
  );
  sections.forEach((section) => observer.observe(section));
}

/* ---------- 2. course registration ---------- */

const MIN_UNITS = 15;
const MAX_UNITS = 24;

function initCourseRegistration() {
  const form = document.querySelector(".registration-form");
  if (!form) return;

  const checkboxes = form.querySelectorAll("input[name='courses']");
  const totalCell = form.querySelector(".total-units");
  const printBtn = form.querySelector(".form-actions button[type='button']");

  // Units are read from the 4th column of each course row
  const unitsFor = (checkbox) =>
    Number(checkbox.closest("tr").cells[3].textContent) || 0;

  const getTotal = () =>
    [...checkboxes]
      .filter((cb) => cb.checked)
      .reduce((sum, cb) => sum + unitsFor(cb), 0);

  const updateTotal = () => {
    const total = getTotal();
    totalCell.textContent = total;
    totalCell.classList.toggle("over-limit", total > MAX_UNITS);
    checkboxes.forEach((cb) =>
      cb.closest("tr").classList.toggle("selected", cb.checked),
    );
  };

  checkboxes.forEach((cb) => cb.addEventListener("change", updateTotal));
  updateTotal();

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const total = getTotal();

    if (total < MIN_UNITS) {
      showMessage(
        form,
        `You have selected ${total} units. Select at least ${MIN_UNITS} units.`,
        "error",
      );
      return;
    }
    if (total > MAX_UNITS) {
      showMessage(
        form,
        `You have selected ${total} units. The maximum is ${MAX_UNITS} units.`,
        "error",
      );
      return;
    }

    const count = [...checkboxes].filter((cb) => cb.checked).length;
    showMessage(
      form,
      `Registration saved: ${count} courses, ${total} units.`,
      "success",
    );
  });

  if (printBtn) {
    printBtn.addEventListener("click", () => window.print());
  }
}

/* ---------- 3. timetable: highlight today's column ---------- */

function initTimetableToday() {
  const table = document.querySelector("#timetable .portal-table");
  if (!table) return;

  const today = new Date().toLocaleDateString("en-GB", { weekday: "long" });
  const headers = [...table.tHead.rows[0].cells];
  const column = headers.findIndex((th) => th.textContent.trim() === today);
  if (column === -1) return; // weekend

  headers[column].classList.add("today");
  [...table.tBodies[0].rows].forEach((row) =>
    row.cells[column].classList.add("today"),
  );
}

/* ---------- 4. assignment uploads ---------- */

function initAssignmentUploads() {
  document.querySelectorAll(".assignment-upload").forEach((form) => {
    const fileInput = form.querySelector("input[type='file']");

    form.addEventListener("submit", (event) => {
      event.preventDefault();

      if (!fileInput.files.length) {
        showMessage(form, "Choose a file before submitting.", "error");
        return;
      }

      const item = form.closest(".assignment-item");
      const fileName = fileInput.files[0].name;

      // Mark the assignment as submitted
      item.classList.remove("pending");
      item.classList.add("submitted");
      item.querySelector(".assignment-status").textContent = "Submitted";
      item.querySelector(".assignment-info p").innerHTML =
        `Submitted: <time datetime="${new Date().toISOString().slice(0, 10)}">${formatDate(new Date())}</time>`;

      const note = document.createElement("p");
      note.className = "form-message success";
      note.textContent = `Uploaded "${fileName}".`;
      form.replaceWith(note);

      updatePendingCount();
    });
  });
}

// Keeps the dashboard "Pending Assignments" card in step
function updatePendingCount() {
  const pending = document.querySelectorAll(".assignment-item.pending").length;
  document.querySelectorAll(".dashboard-stats .stat-card").forEach((card) => {
    if (card.querySelector("h4").textContent.includes("Pending Assignments")) {
      card.querySelector(".stat-value").textContent = pending;
    }
  });
}

/* ---------- 5. results filter ---------- */

function initResultsFilter() {
  const form = document.querySelector(".results-filter");
  if (!form) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const session = form.querySelector("#result-session");
    const semester = form.querySelector("#result-semester");
    const label = `${session.selectedOptions[0].text} ${semester.selectedOptions[0].text} Semester`;

    // Placeholder until results come from a server
    showMessage(form, `Showing results for ${label}.`, "success");
  });
}

/* ---------- 6. library: filter borrowed books ---------- */

function initLibrarySearch() {
  const form = document.querySelector(".library-search");
  const list = document.querySelector(".borrowed-list");
  if (!form || !list) return;

  const input = form.querySelector("input[type='search']");
  const items = [...list.querySelectorAll("li")];

  const filter = () => {
    const query = input.value.trim().toLowerCase();
    let shown = 0;
    items.forEach((item) => {
      const match = item.textContent.toLowerCase().includes(query);
      item.hidden = !match;
      if (match) shown++;
    });
    return shown;
  };

  input.addEventListener("input", filter);

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const shown = filter();
    if (input.value.trim() && shown === 0) {
      showMessage(form, "No borrowed books match your search.", "error");
    }
  });
}

/* ---------- 7. complaints ---------- */

function initComplaintForm() {
  const form = document.querySelector(".complaint-form");
  const ticketList = document.querySelector(".ticket-list");
  if (!form || !ticketList) return;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    // "required" attributes are checked by the browser before this runs

    const subject = form.querySelector("#complaint-subject").value.trim();
    if (!subject) {
      showMessage(form, "Enter a subject for your complaint.", "error");
      return;
    }

    const ticket = document.createElement("li");
    ticket.className = "ticket open";

    const subjectEl = document.createElement("span");
    subjectEl.className = "ticket-subject";
    subjectEl.textContent = subject; // textContent avoids injecting HTML

    const statusEl = document.createElement("span");
    statusEl.className = "ticket-status";
    statusEl.textContent = "Open";

    ticket.append(subjectEl, statusEl);
    ticketList.prepend(ticket);

    form.reset();
    showMessage(
      form,
      "Complaint submitted. We will get back to you.",
      "success",
    );
  });
}

/* ---------- 8. settings ---------- */

function initSettingsForm() {
  const form = document.querySelector(".settings-form");
  if (!form) return;

  const current = form.querySelector("#current-password");
  const newPass = form.querySelector("#new-password");
  const confirm = form.querySelector("#confirm-password");
  const photo = form.querySelector("#settings-photo");
  const avatar = document.querySelector(".portal-avatar");

  // Clear the browser's custom error as soon as the user edits
  [newPass, confirm].forEach((input) =>
    input.addEventListener("input", () => confirm.setCustomValidity("")),
  );

  // Preview a new profile photo in the sidebar
  if (photo && avatar) {
    photo.addEventListener("change", () => {
      const file = photo.files[0];
      if (file && file.type.startsWith("image/")) {
        avatar.src = URL.createObjectURL(file);
      }
    });
  }

  form.addEventListener("submit", (event) => {
    event.preventDefault();

    const changingPassword = current.value || newPass.value || confirm.value;

    if (changingPassword) {
      if (!current.value) {
        showMessage(form, "Enter your current password.", "error");
        current.focus();
        return;
      }
      if (newPass.value.length < 8) {
        showMessage(
          form,
          "New password must be at least 8 characters.",
          "error",
        );
        newPass.focus();
        return;
      }
      if (newPass.value !== confirm.value) {
        confirm.setCustomValidity("Passwords do not match.");
        confirm.reportValidity();
        return;
      }
    }

    current.value = newPass.value = confirm.value = "";
    showMessage(form, "Your settings have been saved.", "success");
  });

  form.addEventListener("reset", () => {
    confirm.setCustomValidity("");
  });
}

/* ---------- 9. logout ---------- */

function initLogout() {
  const logout = document.querySelector(".portal-logout-btn");
  if (!logout) return;

  logout.addEventListener("click", (event) => {
    if (!confirm("Are you sure you want to log out?")) {
      event.preventDefault();
    }
  });
}
