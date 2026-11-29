// js/dashboard.js - the students page (Topic 4: JavaScript + Topic 5: fetch)

const DEPARTMENTS = [
  'Computer Science',
  'Information Systems',
  'Software Engineering',
  'Artificial Intelligence',
  'Cybersecurity',
];

// Not signed in? Go to the sign-in page. A student? Go to the student page.
const user = getUser();
if (!user) window.location.href = 'index.html';
else if (user.role === 'student') window.location.href = 'student.html';

let students = [];     // every student we got from the server
let editingId = null;  // id of the student being edited (null = adding a new one)
let deletingId = null; // id of the student we are about to delete

// ---------- Get the elements we need from the page ----------
const list = document.getElementById('list');
const studentRows = document.getElementById('studentRows');
const studentCards = document.getElementById('studentCards');
const emptyMessage = document.getElementById('emptyMessage');
const searchInput = document.getElementById('searchInput');
const departmentFilter = document.getElementById('departmentFilter');
const tableViewButton = document.getElementById('tableViewButton');
const cardsViewButton = document.getElementById('cardsViewButton');

const rowTemplate = document.getElementById('rowTemplate');
const cardTemplate = document.getElementById('cardTemplate');
const barTemplate = document.getElementById('barTemplate');

const studentDialog = document.getElementById('studentDialog');
const studentForm = document.getElementById('studentForm');
const dialogTitle = document.getElementById('dialogTitle');
const nameInput = document.getElementById('studentName');
const emailInput = document.getElementById('studentEmail');
const departmentInput = document.getElementById('studentDepartment');
const levelInput = document.getElementById('studentLevel');
const gpaInput = document.getElementById('studentGpa');
const studentFormError = document.getElementById('studentFormError');
const saveButton = document.getElementById('saveButton');

const deleteDialog = document.getElementById('deleteDialog');
const deleteText = document.getElementById('deleteText');
const toast = document.getElementById('toast');

// ---------- Set up the page ----------

// Show who is signed in (top right corner)
document.getElementById('userInitials').textContent = initials(user.name);
document.getElementById('userName').textContent = user.name;
document.getElementById('userRole').textContent = user.role[0].toUpperCase() + user.role.slice(1);
document.getElementById('logoutButton').addEventListener('click', logout);

// Only the admin sees the "Manage users" link (the server checks this too)
if (user.role !== 'admin') document.getElementById('usersLink').remove();

// Fill the two department menus from the DEPARTMENTS list
for (const department of DEPARTMENTS) {
  departmentFilter.add(new Option(department));
  departmentInput.add(new Option(department));
}

// ---------- READ: get the students and draw them ----------

async function loadStudents() {
  try {
    students = await api('/students');
    render();
  } catch (error) {
    showToast(error.message);
  }
}

// Draws the whole page again from the "students" array
function render() {
  const search = searchInput.value.trim().toLowerCase();
  const department = departmentFilter.value;

  // Keep only the students that match the search box and the department menu
  const visible = students.filter((student) => {
    const matchesSearch =
      student.name.toLowerCase().includes(search) || student.email.includes(search);
    const matchesDepartment = department === '' || student.department === department;
    return matchesSearch && matchesDepartment;
  });

  renderSummary();
  renderList(studentRows, rowTemplate, visible);  // table view
  renderList(studentCards, cardTemplate, visible); // cards view

  if (students.length === 0) {
    emptyMessage.textContent = 'No students yet. Use "Add student" to add the first one.';
  } else {
    emptyMessage.textContent = 'No students match your search. Try another name or department.';
  }
  emptyMessage.hidden = visible.length > 0;
}

// Copies the template once for every student and fills it in
function renderList(container, template, studentList) {
  container.innerHTML = ''; // remove the old rows

  for (const student of studentList) {
    const copy = template.content.cloneNode(true);
    fillStudent(copy, student);
    container.appendChild(copy);
  }
}

// Puts one student's data into a row or a card.
// textContent is safe: if someone types HTML as a name, it is shown as plain text.
function fillStudent(copy, student) {
  const avatar = copy.querySelector('.avatar');
  avatar.textContent = initials(student.name);
  avatar.classList.add('color-' + DEPARTMENTS.indexOf(student.department));

  copy.querySelector('.student-name').textContent = student.name;
  copy.querySelector('.student-email').textContent = student.email;
  copy.querySelector('.student-department').textContent = student.department;
  copy.querySelector('.student-level').textContent = 'Year ' + student.level;

  // GPA number + bar (green for 3.5 and above, red below 2)
  copy.querySelector('.gpa-number').textContent = student.gpa.toFixed(2);
  copy.querySelector('.gpa-fill').style.width = (student.gpa / 4) * 100 + '%';
  if (student.gpa >= 3.5) copy.querySelector('.gpa').classList.add('high');
  if (student.gpa < 2) copy.querySelector('.gpa').classList.add('low');

  copy.querySelector('.edit-button').addEventListener('click', () => openForm(student));

  // Only an admin sees the Delete button (the server checks this too)
  const deleteButton = copy.querySelector('.delete-button');
  if (user.role === 'admin') {
    deleteButton.addEventListener('click', () => askToDelete(student));
  } else {
    deleteButton.remove();
  }
}

// The dark panel at the top: three numbers + one bar for each department
function renderSummary() {
  const total = students.length;

  let gpaSum = 0;
  let honorCount = 0;
  for (const student of students) {
    gpaSum += student.gpa;
    if (student.gpa >= 3.5) honorCount++;
  }
  const average = total > 0 ? gpaSum / total : 0;

  document.getElementById('totalStudents').textContent = total;
  document.getElementById('averageGpa').textContent = average.toFixed(2);
  document.getElementById('honorStudents').textContent = honorCount;

  // Count the students in each department
  const counts = DEPARTMENTS.map(
    (department) => students.filter((student) => student.department === department).length
  );
  const biggest = Math.max(...counts, 1);

  const bars = document.getElementById('departmentBars');
  bars.innerHTML = '';
  DEPARTMENTS.forEach((department, index) => {
    const copy = barTemplate.content.cloneNode(true);
    copy.querySelector('.bar-name').textContent = department;
    copy.querySelector('.bar-count').textContent = counts[index];
    copy.querySelector('.bar-fill').style.width = (counts[index] / biggest) * 100 + '%';
    bars.appendChild(copy);
  });
}

// Search and filter: draw again every time the user types or chooses
searchInput.addEventListener('input', render);
departmentFilter.addEventListener('change', render);

// ---------- Table view / Cards view ----------

function setView(view) {
  list.dataset.view = view; // the CSS shows the table or the cards
  tableViewButton.classList.toggle('active', view === 'table');
  cardsViewButton.classList.toggle('active', view === 'cards');
}

tableViewButton.addEventListener('click', () => setView('table'));
cardsViewButton.addEventListener('click', () => setView('cards'));

// ---------- CREATE and UPDATE: the pop-up form ----------

// openForm()        -> empty form to add a student
// openForm(student) -> form filled with that student, to edit
function openForm(student) {
  editingId = student ? student._id : null;

  dialogTitle.textContent = student ? 'Edit student' : 'Add student';
  saveButton.textContent = student ? 'Save changes' : 'Add student';

  nameInput.value = student ? student.name : '';
  emailInput.value = student ? student.email : '';
  departmentInput.value = student ? student.department : '';
  levelInput.value = student ? student.level : '1';
  gpaInput.value = student ? student.gpa : '';
  studentFormError.textContent = '';

  studentDialog.showModal();
}

document.getElementById('addButton').addEventListener('click', () => openForm());
document.getElementById('cancelButton').addEventListener('click', () => studentDialog.close());

// Returns a message if something is wrong, or '' if everything is fine.
function checkStudent(student) {
  if (student.name.length < 3) return 'Enter the full name (at least 3 letters).';
  if (!isEmail(student.email)) return 'Enter a valid email address.';
  if (student.department === '') return 'Choose a department.';
  if (gpaInput.value === '' || student.gpa < 0 || student.gpa > 4) {
    return 'Enter a GPA between 0 and 4.';
  }
  return '';
}

studentForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const student = {
    name: nameInput.value.trim(),
    email: emailInput.value.trim(),
    department: departmentInput.value,
    level: Number(levelInput.value),
    gpa: Number(gpaInput.value),
  };

  const problem = checkStudent(student);
  if (problem) {
    studentFormError.textContent = problem;
    return;
  }

  try {
    if (editingId) {
      await api('/students/' + editingId, 'PUT', student);
      showToast('Changes saved');
    } else {
      await api('/students', 'POST', student);
      showToast('Student added');
    }
    studentDialog.close();
    loadStudents(); // get the fresh list from the server
  } catch (error) {
    studentFormError.textContent = error.message;
  }
});

// ---------- DELETE ----------

function askToDelete(student) {
  deletingId = student._id;
  deleteText.textContent =
    student.name + ' will be removed from the roster. This cannot be undone.';
  deleteDialog.showModal();
}

document.getElementById('keepButton').addEventListener('click', () => deleteDialog.close());

document.getElementById('confirmDeleteButton').addEventListener('click', async () => {
  try {
    await api('/students/' + deletingId, 'DELETE');
    showToast('Student deleted');
    loadStudents();
  } catch (error) {
    showToast(error.message);
  }
  deleteDialog.close();
});

// ---------- Toast: a short message at the bottom of the screen ----------

function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}

// ---------- Start ----------
loadStudents();
