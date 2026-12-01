// js/courses.js - the Subjects page
//   admin               -> every subject, can add and delete subjects
//   doctor / instructor -> only the subjects the admin gave them

const user = getUser();
if (!user) window.location.href = 'index.html';
else if (user.role === 'student') window.location.href = 'student.html';

let courses = [];

const courseGrid = document.getElementById('courseGrid');
const courseEmpty = document.getElementById('courseEmpty');
const courseTemplate = document.getElementById('courseTemplate');
const courseFilter = document.getElementById('courseFilter');
const courseForm = document.getElementById('courseForm');
const courseError = document.getElementById('courseError');
const isAdmin = user.role === 'admin';

// ---------- Draw the subject cards ----------
function render() {
  const department = courseFilter.value;
  const visible = courses.filter((course) => department === '' || course.department === department);

  courseGrid.innerHTML = '';
  for (const course of visible) {
    const copy = courseTemplate.content.cloneNode(true);
    const card = copy.querySelector('.subject-card');
    card.classList.add('color-' + DEPARTMENTS.indexOf(course.department));

    copy.querySelector('.subject-link').href = 'course.html?id=' + course._id;
    copy.querySelector('.subject-code').textContent = course.code;
    copy.querySelector('.subject-name').textContent = course.name;
    copy.querySelector('.subject-meta').textContent = course.department + ' · Year ' + course.level;
    copy.querySelector('.subject-staff').textContent =
      course.staff.length > 0 ? course.staff.map((person) => person.name).join(', ') : 'No doctor yet';

    const deleteButton = copy.querySelector('.subject-delete');
    if (isAdmin) deleteButton.addEventListener('click', () => removeCourse(course));
    else deleteButton.remove();

    courseGrid.appendChild(copy);
  }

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

// ---------- Admin: add and delete subjects ----------
courseForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const course = {
    code: document.getElementById('courseCode').value.trim().toUpperCase(),
    name: document.getElementById('courseName').value.trim(),
    department: document.getElementById('courseDepartment').value,
    level: Number(document.getElementById('courseLevel').value),
  };

  if (!/^[A-Z]{2,5}\s?\d{2,4}$/.test(course.code)) return (courseError.textContent = 'The code must look like CS205.');
  if (course.name.length < 3) return (courseError.textContent = 'Enter the subject name.');
  if (!course.department) return (courseError.textContent = 'Choose the faculty of this subject.');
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

async function removeCourse(course) {
  const sure = confirm(
    'Delete ' + course.code + ' ' + course.name + '?\nIts lectures, files and announcements are deleted too.'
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
      document.getElementById('pageSub').textContent = 'Every subject of every faculty.';
      for (const department of DEPARTMENTS) {
        courseFilter.add(new Option(department));
        document.getElementById('courseDepartment').add(new Option(department));
      }
    } else {
      document.getElementById('pageTitle').textContent = 'My subjects';
      document.getElementById('pageSub').textContent =
        (user.department || 'No faculty yet') + ' · open a subject to upload lectures and post announcements.';
    }
    loadCourses();
  })
  .catch((error) => showToast(error.message));
