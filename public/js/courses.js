// js/courses.js - the Subjects page
//   admin               -> every subject, can add, edit and delete subjects
//   doctor / instructor -> only the subjects the admin gave them

const user = getUser();
if (!user) window.location.href = 'index.html';
else if (user.role === 'student') window.location.href = 'student.html';

let courses = [];
let editing = null; // the subject open in the edit pop-up

const courseGroups = document.getElementById('courseGroups');
const courseEmpty = document.getElementById('courseEmpty');
const courseFilter = document.getElementById('courseFilter');
const courseForm = document.getElementById('courseForm');
const courseError = document.getElementById('courseError');
const editDialog = document.getElementById('editDialog');
const editError = document.getElementById('editError');
const isAdmin = user && user.role === 'admin';

// ---------- Draw the subject cards, one group for every term (js/subjects.js) ----------
function render() {
  const level = courseFilter.value;
  const visible = courses.filter((course) => level === '' || String(course.level) === level);

  // The admin gets Edit and Delete buttons on every card
  const options = isAdmin ? { onEdit: openEdit, onDelete: removeCourse, staff: true } : { staff: true };
  drawSubjectGroups(courseGroups, visible, options);

  courseEmpty.hidden = visible.length > 0;
  courseEmpty.textContent = isAdmin
    ? 'No subjects here yet. Add the first one with the form above.'
    : 'The admin has not given you any subjects yet.';
}

async function loadCourses() {
  try {
    courses = await api('/courses');
    render();
  } catch (error) {
    showToast(error.message);
  }
}

courseFilter.addEventListener('change', render);

// Reads and checks the fields of a subject. Returns { problem } or { course }.
function readSubject(prefix) {
  const course = {
    code: document.getElementById(prefix + 'Code').value.trim().toUpperCase(),
    name: document.getElementById(prefix + 'Name').value.trim(),
    level: Number(document.getElementById(prefix + 'Level').value),
    term: Number(document.getElementById(prefix + 'Term').value),
    credits: Number(document.getElementById(prefix + 'Credits').value),
  };
  if (!/^[A-Z]{2,5}\s?\d{2,4}$/.test(course.code)) return { problem: 'The code must look like CS417.' };
  if (course.name.length < 3) return { problem: 'Enter the subject name.' };
  return { course };
}

// ---------- Admin: add a subject ----------
courseForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const { problem, course } = readSubject('course');
  if (problem) return (courseError.textContent = problem);
  courseError.textContent = '';

  try {
    await api('/courses', 'POST', course);
    courseForm.reset();
    showToast(course.code + ' added');
    loadCourses();
  } catch (error) {
    courseError.textContent = error.message;
  }
});

// ---------- Admin: edit a subject ----------
function openEdit(course) {
  editing = course;
  document.getElementById('editCode').value = course.code;
  document.getElementById('editName').value = course.name;
  document.getElementById('editLevel').value = course.level;
  document.getElementById('editTerm').value = course.term || 1;
  document.getElementById('editCredits').value = course.credits || 3;
  editError.textContent = '';
  editDialog.showModal();
}

document.getElementById('editCancel').addEventListener('click', () => editDialog.close());

document.getElementById('editForm').addEventListener('submit', async (event) => {
  event.preventDefault();
  const { problem, course } = readSubject('edit');
  if (problem) return (editError.textContent = problem);
  try {
    await api('/courses/' + editing._id, 'PUT', course);
    editDialog.close();
    showToast('Changes saved');
    loadCourses();
  } catch (error) {
    editError.textContent = error.message;
  }
});

// ---------- Admin: delete a subject ----------
async function removeCourse(course) {
  const sure = confirm(
    'Delete ' + course.code + ' ' + course.name + '?\nIts lectures, files and announcements are deleted too, ' +
      'and it is removed from every student.'
  );
  if (!sure) return;
  try {
    await api('/courses/' + course._id, 'DELETE');
    showToast(course.code + ' deleted');
    loadCourses();
  } catch (error) {
    showToast(error.message);
  }
}

// ---------- Start ----------
refreshUser()
  .then((fresh) => {
    Object.assign(user, fresh);
    setUpTopbar(user);

    if (isAdmin) {
      courseForm.hidden = false;
      document.getElementById('courseToolbar').hidden = false;
      document.getElementById('pageSub').textContent =
        'Faculty of Computer Science: 4 years, 2 terms in every year.';
    } else {
      document.getElementById('pageTitle').textContent = 'My subjects';
      document.getElementById('pageSub').textContent =
        'Open a subject to upload lectures and post announcements.';
    }
    loadCourses();
  })
  .catch((error) => showToast(error.message));
