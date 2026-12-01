// js/dashboard.js - the students page (Topic 4: JavaScript + Topic 5: fetch)
// The admin, doctors and instructors add and edit students and choose the subjects each one takes.

// Not signed in? Go to the sign-in page. A student? Go to the student page.
const user = getUser();
if (!user) window.location.href = 'index.html';
else if (user.role === 'student') window.location.href = 'student.html';

let students = [];       // every student we got from the server
let courses = [];        // every subject, for the "Subjects" pop-up
let editingId = null;    // id of the student being edited (null = adding a new one)
let deletingId = null;   // id of the student we are about to delete
let choosingFor = null;  // the student whose subjects are open in the pop-up

// ---------- Get the elements we need from the page ----------
const list = document.getElementById('list');
const studentRows = document.getElementById('studentRows');
const studentCards = document.getElementById('studentCards');
const emptyMessage = document.getElementById('emptyMessage');
const searchInput = document.getElementById('searchInput');
const levelFilter = document.getElementById('levelFilter');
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
const levelInput = document.getElementById('studentLevel');
const studentFormError = document.getElementById('studentFormError');
const saveButton = document.getElementById('saveButton');

const subjectsDialog = document.getElementById('subjectsDialog');
const subjectChecks = document.getElementById('subjectChecks');
const subjectsError = document.getElementById('subjectsError');
const pickedCount = document.getElementById('pickedCount');

const deleteDialog = document.getElementById('deleteDialog');
const deleteText = document.getElementById('deleteText');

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
  const level = levelFilter.value;

  // Keep only the students that match the search box and the year menu
  const visible = students.filter((student) => {
    const matchesSearch =
      student.name.toLowerCase().includes(search) || student.email.includes(search);
    const matchesLevel = level === '' || String(student.level) === level;
    return matchesSearch && matchesLevel;
  });

  renderSummary();
  renderList(studentRows, rowTemplate, visible);  // table view
  renderList(studentCards, cardTemplate, visible); // cards view

  if (students.length === 0) {
    emptyMessage.textContent = 'No students yet. Use "Add student" or approve a new account on the Users page.';
  } else {
    emptyMessage.textContent = 'No students match your search. Try another name or year.';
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

// "2 subjects (1 carried over)" - a carried-over subject is from an earlier year
function subjectSummary(student) {
  const taking = courses.filter((course) => student.courses.includes(course._id));
  if (taking.length === 0) return 'No subjects';
  const carried = taking.filter((course) => course.level < student.level).length;
  return taking.length + ' subject' + (taking.length === 1 ? '' : 's') + (carried ? ' (' + carried + ' carried over)' : '');
}

// Puts one student's data into a row or a card.
// textContent is safe: if someone types HTML as a name, it is shown as plain text.
function fillStudent(copy, student) {
  const avatar = copy.querySelector('.avatar');
  avatar.textContent = initials(student.name);
  avatar.classList.add('color-' + (student.level - 1));

  copy.querySelector('.student-name').textContent = student.name;
  copy.querySelector('.student-email').textContent = student.email;
  copy.querySelector('.student-level').textContent = 'Year ' + student.level;
  copy.querySelector('.student-subjects').textContent = subjectSummary(student);

  // GPA number + bar (green for 3.5 and above, red below 2). A new student may have no GPA yet.
  const hasGpa = typeof student.gpa === 'number';
  copy.querySelector('.gpa-number').textContent = hasGpa ? student.gpa.toFixed(2) : '–';
  copy.querySelector('.gpa-fill').style.width = hasGpa ? (student.gpa / 4) * 100 + '%' : '0';
  if (hasGpa && student.gpa >= 3.5) copy.querySelector('.gpa').classList.add('high');
  if (hasGpa && student.gpa < 2) copy.querySelector('.gpa').classList.add('low');

  copy.querySelector('.subjects-button').addEventListener('click', () => openSubjects(student));
  copy.querySelector('.edit-button').addEventListener('click', () => openForm(student));

  // Only an admin sees the Delete button (the server checks this too)
  const deleteButton = copy.querySelector('.delete-button');
  if (user.role === 'admin') {
    deleteButton.addEventListener('click', () => askToDelete(student));
  } else {
    deleteButton.remove();
  }
}

// The dark panel at the top: three numbers + one bar for each year
function renderSummary() {
  const withGpa = students.filter((student) => typeof student.gpa === 'number');

  let gpaSum = 0;
  let honorCount = 0;
  for (const student of withGpa) {
    gpaSum += student.gpa;
    if (student.gpa >= 3.5) honorCount++;
  }
  const average = withGpa.length > 0 ? gpaSum / withGpa.length : 0;

  document.getElementById('totalStudents').textContent = students.length;
  document.getElementById('averageGpa').textContent = average.toFixed(2);
  document.getElementById('honorStudents').textContent = honorCount;

  // Count the students in each year
  const years = [1, 2, 3, 4];
  const counts = years.map((year) => students.filter((student) => student.level === year).length);
  const biggest = Math.max(...counts, 1);

  const bars = document.getElementById('departmentBars');
  bars.innerHTML = '';
  years.forEach((year, index) => {
    const copy = barTemplate.content.cloneNode(true);
    copy.querySelector('.bar-name').textContent = 'Year ' + year;
    copy.querySelector('.bar-count').textContent = counts[index];
    copy.querySelector('.bar-fill').style.width = (counts[index] / biggest) * 100 + '%';
    bars.appendChild(copy);
  });
}

// Search and filter: draw again every time the user types or chooses
searchInput.addEventListener('input', render);
levelFilter.addEventListener('change', render);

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
  levelInput.value = student ? student.level : '1';
  studentFormError.textContent = '';

  studentDialog.showModal();
}

document.getElementById('addButton').addEventListener('click', () => openForm());
document.getElementById('cancelButton').addEventListener('click', () => studentDialog.close());

// Returns a message if something is wrong, or '' if everything is fine.
function checkStudent(student) {
  if (student.name.length < 3) return 'Enter the full name (at least 3 letters).';
  if (!isEmail(student.email)) return 'Enter a valid email address.';
  return '';
}

studentForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const student = {
    name: nameInput.value.trim(),
    email: emailInput.value.trim(),
    level: Number(levelInput.value),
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

// ---------- SUBJECTS: choose what a student takes ----------
// Any subject of any year can be ticked, so a Year 3 student can take a Year 2 subject they failed.

function updatePickedCount() {
  const ticked = courses.filter((course) => tickedIds(subjectChecks).includes(course._id));
  const carried = ticked.filter((course) => course.level < choosingFor.level).length;
  pickedCount.textContent =
    ticked.length + ' chosen' + (carried ? ' · ' + carried + ' carried over from earlier years' : '');
}

async function openSubjects(student) {
  choosingFor = student;
  document.getElementById('subjectsTitle').textContent = 'Subjects of ' + student.name;

  // The student's transcript shows the subjects they failed, so they can take them again
  const transcript = await api('/students/' + student._id + '/transcript');
  const failed = transcript.rows.filter((row) => !row.passed).map((row) => row.course);
  document.getElementById('subjectsInfo').textContent =
    'Year ' + student.level +
    (transcript.gpa === null ? '' : ', GPA ' + transcript.gpa.toFixed(2)) +
    (failed.length ? '. Failed: ' + failed.map((course) => course.code).join(', ') : '') +
    '. Tick the subjects this student takes, from any year.';
  document.getElementById('addTerm1').textContent = '+ Year ' + student.level + ', first term';
  document.getElementById('addTerm2').textContent = '+ Year ' + student.level + ', second term';

  drawSubjectChecklist(subjectChecks, courses, student.courses);
  // Mark the groups of the student's own year, so carried-over subjects stand out
  for (const group of subjectChecks.querySelectorAll('.check-group')) {
    group.classList.toggle('own-year', Number(group.dataset.level) === student.level);
  }
  // A red "Failed" tag next to every failed subject
  for (const course of failed) {
    const box = subjectChecks.querySelector('input[value="' + course._id + '"]');
    if (box) box.parentElement.appendChild(make('span', 'tag tag-fail', 'Failed'));
  }
  subjectsError.textContent = '';
  updatePickedCount();
  subjectsDialog.showModal();
}

// Tick every subject of one term of the student's year
function tickTerm(term) {
  const group = subjectChecks.querySelector(
    '.check-group[data-level="' + choosingFor.level + '"][data-term="' + term + '"]'
  );
  if (group) for (const box of group.querySelectorAll('input')) box.checked = true;
  updatePickedCount();
}

document.getElementById('addTerm1').addEventListener('click', () => tickTerm(1));
document.getElementById('addTerm2').addEventListener('click', () => tickTerm(2));
document.getElementById('clearSubjects').addEventListener('click', () => {
  for (const box of subjectChecks.querySelectorAll('input')) box.checked = false;
  updatePickedCount();
});
subjectChecks.addEventListener('change', updatePickedCount);
document.getElementById('subjectsCancel').addEventListener('click', () => subjectsDialog.close());

document.getElementById('subjectsForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  try {
    await api('/students/' + choosingFor._id + '/courses', 'PUT', { courses: tickedIds(subjectChecks) });
    subjectsDialog.close();
    showToast('Subjects of ' + choosingFor.name + ' saved');
    loadStudents();
  } catch (error) {
    subjectsError.textContent = error.message;
  }
});

// ---------- DELETE ----------

function askToDelete(student) {
  deletingId = student._id;
  deleteText.textContent =
    student.name +
    ' will be removed from the roster' +
    (student.user ? ', and their sign-in account will be deleted too' : '') +
    '. This cannot be undone.';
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

// ---------- Start ----------
// Get fresh data about me, then every subject (all staff can choose any subject for a student)
async function start() {
  try {
    Object.assign(user, await refreshUser());
    setUpTopbar(user);
    courses = await api('/courses?all=1');
    await loadStudents();
  } catch (error) {
    showToast(error.message);
  }
}

if (user) start();
