// js/student.js - the page a student sees after signing in:
// the subjects of their faculty and year, and the newest announcements from them.

const user = getUser();

// Not signed in, or not a student? Go back to the right place.
if (!user) window.location.href = 'index.html';
else if (user.role !== 'student') window.location.href = homePage(user);

function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text;
  return element;
}

async function loadCourses() {
  const courses = await api('/courses');
  const grid = document.getElementById('courseGrid');
  const template = document.getElementById('courseTemplate');
  grid.innerHTML = '';

  for (const course of courses) {
    const copy = template.content.cloneNode(true);
    copy.querySelector('.subject-card').classList.add('color-' + DEPARTMENTS.indexOf(course.department));
    copy.querySelector('.subject-link').href = 'course.html?id=' + course._id;
    copy.querySelector('.subject-code').textContent = course.code;
    copy.querySelector('.subject-name').textContent = course.name;
    copy.querySelector('.subject-staff').textContent =
      course.staff.length > 0 ? course.staff.map((person) => person.name).join(', ') : 'No doctor yet';
    grid.appendChild(copy);
  }

  const empty = document.getElementById('courseEmpty');
  empty.hidden = courses.length > 0;
  empty.textContent = user.department
    ? 'There are no subjects for your year yet.'
    : 'Your faculty and year are not set yet. Ask the admin to set them.';
}

async function loadAnnouncements() {
  const announcements = await api('/announcements');
  const list = document.getElementById('announcementList');
  list.innerHTML = '';
  document.getElementById('announcementEmpty').hidden = announcements.length > 0;

  for (const announcement of announcements) {
    const item = make('li', 'item item-announcement');
    const head = make('div', 'item-head');
    const link = make('a', 'item-course', announcement.course.code);
    link.href = 'course.html?id=' + announcement.course._id;
    const title = make('strong', 'item-title', announcement.title);
    title.dir = 'auto';
    head.append(title, link);
    item.appendChild(head);

    const body = make('p', 'item-text', announcement.body);
    body.dir = 'auto'; // Arabic text is shown right-to-left
    item.appendChild(body);

    const by = announcement.author ? announcement.author.name + ' (' + roleName(announcement.author.role) + ')' : '';
    item.appendChild(make('p', 'item-meta', by + ' · ' + formatDate(announcement.createdAt)));
    list.appendChild(item);
  }
}

async function start() {
  try {
    Object.assign(user, await refreshUser());
    setUpTopbar(user);
    document.getElementById('welcome').textContent = 'Welcome, ' + user.name.split(' ')[0];
    document.getElementById('studentInfo').textContent = user.department
      ? user.department + ' · Year ' + user.level
      : '';
    await Promise.all([loadCourses(), loadAnnouncements()]);
  } catch (error) {
    showToast(error.message);
  }
}

if (user) start();
