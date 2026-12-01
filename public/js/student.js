// js/student.js - the page a student sees after signing in: only their subjects.
// Each card opens the subject, where the lectures and announcements are.

const user = getUser();

// Not signed in, or not a student? Go back to the right place.
if (!user) window.location.href = 'index.html';
else if (user.role !== 'student') window.location.href = homePage(user);

async function start() {
  try {
    Object.assign(user, await refreshUser()); // fresh name and year
    setUpTopbar(user);

    const courses = await api('/courses'); // the server sends only MY subjects
    const carried = courses.filter((course) => course.level < user.level).length;

    document.getElementById('welcome').textContent = 'Hello, ' + user.name.split(' ')[0];
    document.getElementById('studentInfo').textContent =
      'Year ' + user.level + ' in Computer Science. You take ' + courses.length +
      (courses.length === 1 ? ' subject' : ' subjects') +
      (carried ? ', ' + carried + ' carried over from an earlier year.' : '.');

    drawSubjectGroups(document.getElementById('courseGroups'), courses, { studentLevel: user.level });
    document.getElementById('courseEmpty').hidden = courses.length > 0;
  } catch (error) {
    showToast(error.message);
  }
}

if (user) start();
