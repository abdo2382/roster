// js/api.js - small helpers used by both pages (Topic 5: HTTP, AJAX & JSON)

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

  const data = await response.json(); // JSON text -> JavaScript object

  // 401 while signed in = the token is old, so go back to the sign-in page
  if (response.status === 401 && token) logout();

  // Status codes 400-599 are errors. The server sends the reason in "message".
  if (!response.ok) throw new Error(data.message);

  return data;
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

// Students have their own page. Admin, instructor and doctor use the students page.
function homePage(user) {
  return user.role === 'student' ? 'student.html' : 'dashboard.html';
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
