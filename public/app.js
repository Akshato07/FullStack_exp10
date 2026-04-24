const API = "/api/students";
const STORAGE_KEY = "experiment10_students";

let editMode = false;
let currentEditId = null;
let formMsgTimer = null;
let useLocalStore = false;

const form = document.getElementById("studentForm");
const formHeading = document.getElementById("formHeading");
const editIdInput = document.getElementById("editId");
const nameInput = document.getElementById("name");
const emailInput = document.getElementById("email");
const courseInput = document.getElementById("course");
const submitBtn = document.getElementById("submitBtn");
const clearBtn = document.getElementById("clearBtn");
const refreshBtn = document.getElementById("refreshBtn");
const formMsg = document.getElementById("formMsg");
const countBadge = document.getElementById("countBadge");
const tableBody = document.querySelector("#studentTable tbody");
const tableState = document.getElementById("tableState");
const toastContainer = document.getElementById("toastContainer");

function getLocalStudents() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    return [];
  }
}

function saveLocalStudents(students) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(students));
}

function createLocalId() {
  return `${Date.now().toString(16)}${Math.random().toString(16).slice(2, 10)}`;
}

/**
 * Safely extracts an API error message.
 * @param {unknown} payload
 * @returns {string}
 */
function getApiErrorMessage(payload) {
  if (!payload || typeof payload !== "object") {
    return "Something went wrong. Please try again.";
  }

  if (typeof payload.error === "string" && payload.error.trim()) {
    return payload.error;
  }

  return "Something went wrong. Please try again.";
}

/**
 * Displays an inline form message.
 * @param {string} message
 * @param {"success"|"error"} type
 */
function showFormMessage(message, type) {
  formMsg.textContent = message;
  formMsg.classList.remove("success", "error");
  formMsg.classList.add("show", type);

  if (formMsgTimer) {
    clearTimeout(formMsgTimer);
  }

  formMsgTimer = setTimeout(() => {
    formMsg.classList.remove("show", "success", "error");
    formMsg.textContent = "";
  }, 3000);
}

/**
 * Displays a floating toast.
 * @param {string} message
 * @param {"success"|"error"} [type="success"]
 */
function showToast(message, type = "success") {
  const toast = document.createElement("div");
  toast.className = `toast ${type}`;
  toast.textContent = message;

  toastContainer.appendChild(toast);

  setTimeout(() => {
    toast.style.opacity = "0";
    toast.style.transform = "translateX(20px)";
    toast.style.transition = "opacity 0.2s ease, transform 0.2s ease";
  }, 2200);

  setTimeout(() => {
    toast.remove();
  }, 2500);
}

function showSpinner() {
  tableState.classList.remove("hidden");
  tableState.innerHTML = '<div class="spinner" aria-label="Loading"></div>';
}

/**
 * Displays empty/error messages in table state area.
 * @param {string} message
 */
function showTableMessage(message) {
  tableState.classList.remove("hidden");
  tableState.textContent = message;
}

function hideTableState() {
  tableState.classList.add("hidden");
  tableState.textContent = "";
  tableState.innerHTML = "";
}

/**
 * Renders students in table body.
 * @param {Array<{_id:string,name:string,email:string,course:string,createdAt:string}>} students
 */
function renderTable(students) {
  tableBody.innerHTML = "";

  if (!students.length) {
    showTableMessage("No records found.");
    return;
  }

  hideTableState();

  students.forEach((student, index) => {
    const row = document.createElement("tr");

    const date = student.createdAt
      ? new Date(student.createdAt).toLocaleDateString()
      : "-";

    row.innerHTML = `
      <td>${index + 1}</td>
      <td>${student.name}</td>
      <td>${student.email}</td>
      <td>${student.course}</td>
      <td>${date}</td>
      <td>
        <div class="actions">
          <button type="button" class="btn-action btn-edit" data-action="edit">✏️ Edit</button>
          <button type="button" class="btn-action btn-delete" data-action="delete">🗑️ Delete</button>
        </div>
      </td>
    `;

    const editButton = row.querySelector('[data-action="edit"]');
    const deleteButton = row.querySelector('[data-action="delete"]');

    editButton.addEventListener("click", () => enterEditMode(student));
    deleteButton.addEventListener("click", () =>
      deleteStudent(student._id, student.name)
    );

    tableBody.appendChild(row);
  });
}

async function fetchStudents() {
  showSpinner();
  tableBody.innerHTML = "";

  if (useLocalStore) {
    const students = getLocalStudents().sort((a, b) =>
      (b.createdAt || "").localeCompare(a.createdAt || "")
    );
    countBadge.textContent = String(students.length);
    renderTable(students);
    return;
  }

  try {
    const response = await fetch(API);
    const payload = await response.json();

    if (response.status === 404) {
      countBadge.textContent = "0";
      renderTable([]);
      return;
    }

    if (!response.ok || payload.success !== true) {
      throw new Error(getApiErrorMessage(payload));
    }

    const students = Array.isArray(payload.data) ? payload.data : [];

    countBadge.textContent = String(students.length);
    renderTable(students);
  } catch (error) {
    useLocalStore = true;
    const students = getLocalStudents().sort((a, b) =>
      (b.createdAt || "").localeCompare(a.createdAt || "")
    );
    countBadge.textContent = String(students.length);
    renderTable(students);
    showToast("Offline mode enabled (local data)", "error");
  }
}

/**
 * Creates or updates student based on current edit mode.
 * @param {Event} event
 */
async function createOrUpdateStudent(event) {
  event.preventDefault();

  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const course = courseInput.value.trim();

  if (!name || !email || !course) {
    showFormMessage("All fields are required.", "error");
    return;
  }

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!emailRegex.test(email)) {
    showFormMessage("Please enter a valid email address.", "error");
    return;
  }

  const body = { name, email, course };

  let endpoint = API;
  let method = "POST";

  if (editMode && currentEditId) {
    endpoint = `${API}/${currentEditId}`;
    method = "PUT";
  }

  if (useLocalStore) {
    const students = getLocalStudents();

    if (method === "POST") {
      const duplicate = students.some(
        (item) => item.email.toLowerCase() === email.toLowerCase()
      );
      if (duplicate) {
        showFormMessage("Email already exists", "error");
        return;
      }

      students.push({
        _id: createLocalId(),
        name,
        email: email.toLowerCase(),
        course,
        createdAt: new Date().toISOString(),
      });
      saveLocalStudents(students);
      showFormMessage("Student added successfully!", "success");
      showToast("Student created", "success");
    } else {
      const index = students.findIndex((item) => item._id === currentEditId);
      if (index === -1) {
        showFormMessage("Student not found", "error");
        return;
      }

      const duplicate = students.some(
        (item) =>
          item._id !== currentEditId &&
          item.email.toLowerCase() === email.toLowerCase()
      );
      if (duplicate) {
        showFormMessage("Email already exists", "error");
        return;
      }

      students[index] = {
        ...students[index],
        name,
        email: email.toLowerCase(),
        course,
      };
      saveLocalStudents(students);
      showFormMessage("Student updated successfully!", "success");
      showToast("Student updated", "success");
    }

    clearForm();
    fetchStudents();
    return;
  }

  try {
    const response = await fetch(endpoint, {
      method,
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify(body),
    });

    const payload = await response.json();

    if (!response.ok || payload.success !== true) {
      throw new Error(getApiErrorMessage(payload));
    }

    if (method === "POST") {
      showFormMessage("Student added successfully!", "success");
      showToast("Student created", "success");
    } else {
      showFormMessage("Student updated successfully!", "success");
      showToast("Student updated", "success");
    }

    clearForm();
    fetchStudents();
  } catch (error) {
    const message =
      error instanceof Error && error.message
        ? error.message
        : "Unable to process your request right now.";

    showFormMessage(message, "error");
  }
}

/**
 * Deletes a student record.
 * @param {string} id
 * @param {string} name
 */
async function deleteStudent(id, name) {
  const confirmed = window.confirm(`Are you sure you want to delete ${name}?`);
  if (!confirmed) {
    return;
  }

  if (useLocalStore) {
    const students = getLocalStudents();
    const filtered = students.filter((item) => item._id !== id);
    saveLocalStudents(filtered);
    showToast("Deleted successfully", "success");
    fetchStudents();
    return;
  }

  try {
    const response = await fetch(`${API}/${id}`, {
      method: "DELETE",
    });

    const payload = await response.json();

    if (!response.ok || payload.success !== true) {
      throw new Error(getApiErrorMessage(payload));
    }

    showToast("Deleted successfully", "success");
    fetchStudents();
  } catch (error) {
    showToast("Unable to delete record. Please try again.", "error");
  }
}

/**
 * Enables edit mode and populates form values.
 * @param {{_id:string,name:string,email:string,course:string}} student
 */
function enterEditMode(student) {
  editMode = true;
  currentEditId = student._id;
  editIdInput.value = student._id;

  nameInput.value = student.name;
  emailInput.value = student.email;
  courseInput.value = student.course;

  formHeading.textContent = "✏️ Edit Student";
  submitBtn.textContent = "Update Student";

  window.scrollTo({ top: 0, behavior: "smooth" });
}

function clearForm() {
  form.reset();
  editMode = false;
  currentEditId = null;
  editIdInput.value = "";

  formHeading.textContent = "Add New Student";
  submitBtn.textContent = "Add Student";

  if (formMsgTimer) {
    clearTimeout(formMsgTimer);
  }

  formMsg.classList.remove("show", "success", "error");
  formMsg.textContent = "";
}

submitBtn.addEventListener("click", createOrUpdateStudent);
clearBtn.addEventListener("click", clearForm);
refreshBtn.addEventListener("click", fetchStudents);

document.addEventListener("DOMContentLoaded", fetchStudents);
