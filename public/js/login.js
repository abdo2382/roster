// js/login.js - the sign-in page (Topic 4: DOM, events and form validation)

// Already signed in? Go straight to your page.
if (localStorage.getItem('token')) {
  window.location.href = homePage(getUser());
}

// ---------- Get the elements we need from the page ----------
const loginTab = document.getElementById('loginTab');
const registerTab = document.getElementById('registerTab');
const formTitle = document.getElementById('formTitle');
const authForm = document.getElementById('authForm');
const nameField = document.getElementById('nameField');
const nameInput = document.getElementById('name');
const studyFields = document.getElementById('studyFields');
const departmentInput = document.getElementById('department');
const levelInput = document.getElementById('level');
const emailInput = document.getElementById('email');
const passwordInput = document.getElementById('password');
const formError = document.getElementById('formError');
const formSuccess = document.getElementById('formSuccess');
const submitButton = document.getElementById('submitButton');

const cardInitials = document.getElementById('cardInitials');
const cardName = document.getElementById('cardName');
const cardEmail = document.getElementById('cardEmail');

let mode = 'login'; // 'login' or 'register'

// Fill the faculty menu from the DEPARTMENTS list (js/api.js)
for (const department of DEPARTMENTS) departmentInput.add(new Option(department));

// ---------- Switch between "Sign in" and "Create account" ----------
function setMode(newMode) {
  mode = newMode;
  const isRegister = mode === 'register';

  loginTab.classList.toggle('active', !isRegister);
  registerTab.classList.toggle('active', isRegister);
  nameField.hidden = !isRegister;
  studyFields.hidden = !isRegister;

  formTitle.textContent = isRegister ? 'Create your account' : 'Welcome back';
  submitButton.textContent = isRegister ? 'Create account' : 'Sign in';
  formError.textContent = '';
  formSuccess.textContent = '';
  updateCard();
}

loginTab.addEventListener('click', () => setMode('login'));
registerTab.addEventListener('click', () => setMode('register'));

// ---------- The staff card fills in while the user types ----------
function updateCard() {
  const email = emailInput.value.trim();
  // When signing in we do not know the name yet, so we use the part before the @
  const name = mode === 'register' ? nameInput.value.trim() : email.split('@')[0];

  cardName.textContent = name || 'Your name';
  cardEmail.textContent = email || 'you@school.edu';
  cardInitials.textContent = name ? initials(name) : '?';
}

nameInput.addEventListener('input', updateCard);
emailInput.addEventListener('input', updateCard);

// ---------- Check the form before sending it ----------
// Returns a message if something is wrong, or '' if everything is fine.
function checkForm(name, email, password) {
  if (mode === 'register' && name.length < 3) return 'Enter your full name (at least 3 letters).';
  if (mode === 'register' && departmentInput.value === '') return 'Choose your faculty.';
  if (!isEmail(email)) return 'Enter a valid email address, like you@school.edu.';
  if (password.length < 6) return 'The password needs at least 6 characters.';
  return '';
}

// ---------- Send the form ----------
authForm.addEventListener('submit', async (event) => {
  event.preventDefault(); // stop the browser from reloading the page

  const name = nameInput.value.trim();
  const email = emailInput.value.trim();
  const password = passwordInput.value;

  formSuccess.textContent = '';
  const problem = checkForm(name, email, password);
  if (problem) {
    formError.textContent = problem;
    return;
  }

  try {
    if (mode === 'register') {
      // The new account must wait for the admin, so we do NOT sign in here.
      const data = await api('/auth/register', 'POST', {
        name,
        email,
        password,
        department: departmentInput.value,
        level: Number(levelInput.value),
      });
      setMode('login');
      formSuccess.textContent = data.message;
      return;
    }

    const data = await api('/auth/login', 'POST', { email, password });
    saveLogin(data); // keep the token, then open the right page
    window.location.href = homePage(data.user);
  } catch (error) {
    formError.textContent = error.message;
  }
});
