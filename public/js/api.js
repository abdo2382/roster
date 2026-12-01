// js/api.js - small helpers used by every page (Topic 5: HTTP, AJAX & JSON)

// The faculty of the university (the server has the same list in config/departments.js)
const DEPARTMENTS = ['Computer Science'];

// ---------- Talking to the server ----------

// Sends a request to our back-end and returns the JSON answer.
//   api('/students')                         -> GET
//   api('/students', 'POST', { name: ... })  -> POST with a JSON body
async function api(path, method = 'GET', body) {
  const options = {
    method: method,
    headers: { 'Content-Type': 'application/json' },
  };

  // If we are signed in, show our token to the server
  const token = localStorage.getItem('token');
  if (token) options.headers.Authorization = 'Bearer ' + token;

  // Turn the JavaScript object into JSON text
  if (body) options.body = JSON.stringify(body);

  let response;
  try {
    response = await fetch('/api' + path, options);
  } catch (error) {
    throw new Error('Cannot reach the server. Check that it is running.');
  }

  return readAnswer(response, token);
}

// Sends a form that has a file in it (multipart/form-data).
// We do NOT set Content-Type: the browser adds it with the right "boundary".
async function apiUpload(path, formData) {
  const token = localStorage.getItem('token');
  let response;
  try {
    response = await fetch('/api' + path, {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + token },
      body: formData,
    });
  } catch (error) {
    throw new Error('Cannot reach the server. Check that it is running.');
  }
  return readAnswer(response, token);
}

async function readAnswer(response, token) {
  const data = await response.json(); // JSON text -> JavaScript object

  // 401 while signed in = the token is old, so go back to the sign-in page
  if (response.status === 401 && token) logout();

  // Status codes 400-599 are errors. The server sends the reason in "message".
  if (!response.ok) throw new Error(data.message);

  return data;
}

// Downloads a protected file. A normal link cannot send our token,
// so we fetch the file, turn it into a temporary link and click it.
async function downloadFile(path, fileName) {
  const response = await fetch('/api' + path, {
    headers: { Authorization: 'Bearer ' + localStorage.getItem('token') },
  });
  if (!response.ok) {
    const data = await response.json();
    throw new Error(data.message);
  }
  const blob = await response.blob();
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = fileName;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 1000);
}

// ---------- Remembering who is signed in ----------

// localStorage keeps small pieces of text in the browser, even after a refresh
function saveLogin(data) {
  localStorage.setItem('token', data.token);
  localStorage.setItem('user', JSON.stringify(data.user));
}

function getUser() {
  return JSON.parse(localStorage.getItem('user'));
}

// Students have their own page. Admin, instructor and doctor start on their subjects.
function homePage(user) {
  return user.role === 'student' ? 'student.html' : 'courses.html';
}

// Fills the top bar (name, role, links) and hides the links this user may not use
function setUpTopbar(user) {
  document.getElementById('userInitials').textContent = initials(user.name);
  document.getElementById('userName').textContent = user.name;
  document.getElementById('userRole').textContent =
    roleName(user.role) + (user.department ? ' · ' + user.department : '');
  document.getElementById('logoutButton').addEventListener('click', logout);

  for (const link of document.querySelectorAll('[data-only]')) {
    const allowed = link.dataset.only.split(' ');
    if (!allowed.includes(user.role)) link.remove();
  }
  // Mark the link of the page we are on
  for (const link of document.querySelectorAll('.topbar-links a')) {
    if (link.getAttribute('href') === location.pathname.split('/').pop()) {
      link.setAttribute('aria-current', 'page');
    }
  }
}

// Asks the server for fresh data about me (the admin may have changed my faculty)
async function refreshUser() {
  const fresh = await api('/auth/me');
  localStorage.setItem('user', JSON.stringify(fresh));
  return fresh;
}

function logout() {
  localStorage.removeItem('token');
  localStorage.removeItem('user');
  window.location.href = 'index.html';
}

// ---------- Small text helpers ----------

// "Mariam Hassan" -> "MH"
function initials(name) {
  const words = name.trim().split(/\s+/);
  const first = words[0][0] || '?';
  const last = words.length > 1 ? words[words.length - 1][0] : '';
  return (first + last).toUpperCase();
}

function isEmail(text) {
  return /^\S+@\S+\.\S+$/.test(text);
}

// "doctor" -> "Doctor"
function roleName(role) {
  return role[0].toUpperCase() + role.slice(1);
}

// 2026-12-01T12:15:07Z -> "1 Dec 2026, 14:15"
function formatDate(text) {
  return new Date(text).toLocaleString('en-GB', { dateStyle: 'medium', timeStyle: 'short' });
}

// 2150000 -> "2.1 MB"
function formatSize(bytes) {
  if (bytes < 1024 * 1024) return Math.max(1, Math.round(bytes / 1024)) + ' KB';
  return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
}

// ---------- Subjects ----------

// { level: 2, term: 1 } -> "Year 2 · Term 1"
function yearTerm(course) {
  return 'Year ' + course.level + ' · Term ' + (course.term || 1);
}

// Sorts subjects by year, then term, then code
function sortCourses(courses) {
  return [...courses].sort(
    (a, b) => a.level - b.level || (a.term || 1) - (b.term || 1) || a.code.localeCompare(b.code)
  );
}

// Draws one check box for every subject, in groups: "Year 1 · Term 1", "Year 1 · Term 2", ...
// "checked" is the list of subject ids that start ticked.
function drawSubjectChecklist(container, courses, checked = []) {
  container.innerHTML = '';
  if (courses.length === 0) {
    container.textContent = 'There are no subjects yet. Add them on the Subjects page.';
    return;
  }

  let group = null;
  let lastTitle = '';
  for (const course of sortCourses(courses)) {
    const title = yearTerm(course);
    if (title !== lastTitle) {
      group = document.createElement('div');
      group.className = 'check-group';
      group.dataset.level = course.level;
      group.dataset.term = course.term || 1;
      const heading = document.createElement('p');
      heading.className = 'check-group-title';
      heading.textContent = title;
      group.appendChild(heading);
      container.appendChild(group);
      lastTitle = title;
    }

    const label = document.createElement('label');
    label.className = 'check';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.value = course._id;
    box.checked = checked.includes(course._id);
    const text = document.createElement('span');
    text.textContent = course.code + ' · ' + course.name;
    label.append(box, text);
    group.appendChild(label);
  }
}

// The ids of the ticked check boxes
function tickedSubjects(container) {
  return [...container.querySelectorAll('input:checked')].map((box) => box.value);
}

// ---------- Toast: a short message at the bottom of the screen ----------
// Every page has <div class="toast" id="toast" role="status"></div>
let toastTimer;
function showToast(message) {
  const toast = document.getElementById('toast');
  toast.textContent = message;
  toast.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toast.classList.remove('show'), 2800);
}
