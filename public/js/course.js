// js/course.js - one subject page. It loads the subject, runs the tabs, and fills
// the Lectures and Announcements tabs. The other tabs have their own files:
// js/assignments.js, js/attendance.js and js/grades.js.
// Students read and download. The subject's doctor / instructor (and the admin) also add and delete.

const user = getUser();
if (!user) window.location.href = 'index.html';

// The subject id comes from the address: course.html?id=...
const courseId = new URLSearchParams(location.search).get('id');
let course = null;      // the subject, from the server
let canManage = false;  // true for the subject's doctor / instructor and the admin

const lectureList = document.getElementById('lectureList');
const lectureForm = document.getElementById('lectureForm');
const lectureError = document.getElementById('lectureError');
const announcementList = document.getElementById('announcementList');
const announcementForm = document.getElementById('announcementForm');
const announcementError = document.getElementById('announcementError');

// Students go back to their own page
if (user && user.role === 'student') {
  document.getElementById('homeLink').href = 'student.html';
  document.getElementById('backLink').href = 'student.html';
  document.getElementById('backLink').textContent = '← My subjects';
}

function deleteButton(onClick) {
  const button = make('button', 'btn btn-small btn-danger', 'Delete');
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
}

// ---------- Tabs: show the chosen panel, hide the others ----------
// Every tab button has data-tab="lectures" and its panel has id="lecturesPanel".
const tabButtons = document.querySelectorAll('[role="tab"]');

function showTab(name) {
  for (const button of tabButtons) {
    const chosen = button.dataset.tab === name;
    button.setAttribute('aria-selected', chosen);
    document.getElementById(button.dataset.tab + 'Panel').hidden = !chosen;
  }
}

for (const button of tabButtons) {
  button.addEventListener('click', () => showTab(button.dataset.tab));
}

// ---------- The subject ----------
async function loadCourse() {
  course = await api('/courses/' + courseId);
  canManage = course.canManage;

  document.title = 'Roster - ' + course.code + ' ' + course.name;
  document.getElementById('banner').classList.add('year-' + course.level);
  document.getElementById('courseCode').textContent = course.code;
  document.getElementById('courseName').textContent = course.name;

  const staff = course.staff.map((person) => person.name).join(' and ');
  document.getElementById('courseMeta').textContent =
    yearTerm(course) + ', ' + course.credits + ' credit hours.' + (staff ? ' Taught by ' + staff + '.' : ' No doctor yet.');

  // Only the subject's staff and the admin see the boxes that add things
  for (const id of ['lectureBox', 'announcementBox', 'assignmentBox', 'attendanceBox']) {
    document.getElementById(id).hidden = !canManage;
  }
}

// ---------- Lectures ----------

// "slides.PDF" -> "PDF". A lecture with only a link shows "LINK".
function fileType(lecture) {
  if (!lecture.fileId) return 'LINK';
  const extension = lecture.fileName.split('.').pop();
  return extension.length <= 4 ? extension.toUpperCase() : 'FILE';
}

async function loadLectures() {
  const lectures = await api('/courses/' + courseId + '/lectures');
  lectureList.innerHTML = '';
  document.getElementById('lectureCount').textContent = lectures.length;
  document.getElementById('lectureEmpty').hidden = lectures.length > 0;

  for (const lecture of lectures) {
    const item = make('li', 'lecture');
    item.appendChild(make('span', 'file-type', fileType(lecture)));

    const main = make('div', 'lecture-main');
    const title = make('h3', 'lecture-title', lecture.title);
    title.dir = 'auto';
    // Material uploaded by an instructor (teaching assistant) is for the section
    if (lecture.uploadedBy && lecture.uploadedBy.role === 'instructor') {
      title.append(' ', make('span', 'tag', 'Section'));
    }
    main.appendChild(title);

    if (lecture.description) {
      const notes = make('p', 'lecture-notes', lecture.description);
      notes.dir = 'auto';
      main.appendChild(notes);
    }

    const actions = make('div', 'lecture-actions');
    if (lecture.fileId) {
      const download = make('button', 'btn btn-small', 'Download ' + lecture.fileName + ' (' + formatSize(lecture.fileSize) + ')');
      download.type = 'button';
      download.addEventListener('click', () =>
        downloadFile('/lectures/' + lecture._id + '/file', lecture.fileName).catch((error) => showToast(error.message))
      );
      actions.appendChild(download);
    }
    if (lecture.link) {
      const link = make('a', 'btn btn-small', 'Open link');
      link.href = lecture.link;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      actions.appendChild(link);
    }
    main.appendChild(actions);

    const by = lecture.uploadedBy ? lecture.uploadedBy.name : 'Unknown';
    main.appendChild(make('p', 'item-meta', 'Added by ' + by + ' on ' + formatDate(lecture.createdAt)));
    item.appendChild(main);

    if (canManage) item.appendChild(deleteButton(() => removeLecture(lecture)));
    lectureList.appendChild(item);
  }
}

lectureForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const title = document.getElementById('lectureTitle').value.trim();
  const description = document.getElementById('lectureDescription').value.trim();
  const link = document.getElementById('lectureLink').value.trim();
  const file = document.getElementById('lectureFile').files[0];

  if (title.length < 3) return (lectureError.textContent = 'Enter a title (at least 3 letters).');
  if (!file && !link) return (lectureError.textContent = 'Choose a file or add a link.');
  if (link && !/^https?:\/\/\S+$/.test(link)) return (lectureError.textContent = 'The link must start with https://');
  if (file && file.size > 20 * 1024 * 1024) return (lectureError.textContent = 'The file is too big (20 MB at most).');
  lectureError.textContent = '';

  // FormData can carry a file, which JSON cannot
  const formData = new FormData();
  formData.append('title', title);
  formData.append('description', description);
  if (link) formData.append('link', link);
  if (file) formData.append('file', file);

  const button = document.getElementById('lectureButton');
  button.disabled = true;
  button.textContent = 'Uploading...';
  try {
    await apiUpload('/courses/' + courseId + '/lectures', formData);
    lectureForm.reset();
    document.getElementById('lectureBox').open = false;
    showToast('Lecture uploaded');
    loadLectures();
  } catch (error) {
    lectureError.textContent = error.message;
  }
  button.disabled = false;
  button.textContent = 'Upload lecture';
});

async function removeLecture(lecture) {
  if (!confirm('Delete "' + lecture.title + '"? Students will not see it anymore.')) return;
  try {
    await api('/lectures/' + lecture._id, 'DELETE');
    showToast('Lecture deleted');
    loadLectures();
  } catch (error) {
    showToast(error.message);
  }
}

// ---------- Announcements ----------
async function loadAnnouncements() {
  const announcements = await api('/courses/' + courseId + '/announcements');
  announcementList.innerHTML = '';
  document.getElementById('announcementCount').textContent = announcements.length;
  document.getElementById('announcementEmpty').hidden = announcements.length > 0;

  for (const announcement of announcements) {
    const author = announcement.author || { name: 'Unknown', role: 'doctor' };
    const item = make('li', 'post');

    // Who wrote it and when
    const head = make('div', 'post-head');
    head.appendChild(make('span', 'avatar', initials(author.name)));
    const who = make('div', 'post-author');
    who.append(make('strong', '', author.name), make('span', '', roleName(author.role) + ', ' + formatDate(announcement.createdAt)));
    head.appendChild(who);
    if (canManage) head.appendChild(deleteButton(() => removeAnnouncement(announcement)));
    item.appendChild(head);

    const title = make('h3', 'post-title', announcement.title);
    title.dir = 'auto';
    const body = make('p', 'post-text', announcement.body);
    body.dir = 'auto'; // Arabic text is shown right-to-left
    item.append(title, body);
    announcementList.appendChild(item);
  }
}

announcementForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const announcement = {
    title: document.getElementById('announcementTitle').value.trim(),
    body: document.getElementById('announcementBody').value.trim(),
  };
  if (announcement.title.length < 3) return (announcementError.textContent = 'Enter a title (at least 3 letters).');
  if (!announcement.body) return (announcementError.textContent = 'Write or speak the message.');
  announcementError.textContent = '';

  try {
    await api('/courses/' + courseId + '/announcements', 'POST', announcement);
    announcementForm.reset();
    document.getElementById('voiceStatus').textContent = '';
    document.getElementById('announcementBox').open = false;
    showToast('Announcement posted');
    loadAnnouncements();
  } catch (error) {
    announcementError.textContent = error.message;
  }
});

async function removeAnnouncement(announcement) {
  if (!confirm('Delete the announcement "' + announcement.title + '"?')) return;
  try {
    await api('/announcements/' + announcement._id, 'DELETE');
    showToast('Announcement deleted');
    loadAnnouncements();
  } catch (error) {
    showToast(error.message);
  }
}

// Voice typing for the announcement message (js/voice.js)
setUpVoiceTyping({
  button: document.getElementById('micButton'),
  label: document.getElementById('micLabel'),
  language: document.getElementById('voiceLanguage'),
  status: document.getElementById('voiceStatus'),
  textBox: document.getElementById('announcementBody'),
});

// ---------- Start ----------
async function start() {
  try {
    Object.assign(user, await refreshUser());
    setUpTopbar(user);
    if (!courseId) throw new Error('No subject was chosen');
    await loadCourse();
    await Promise.all([loadLectures(), loadAnnouncements(), loadAssignments(), loadAttendance(), loadGrades()]);
    // course.html?id=...#grades opens the Grades tab
    const tabFromAddress = location.hash.slice(1);
    if (document.querySelector('[data-tab="' + tabFromAddress + '"]')) showTab(tabFromAddress);
  } catch (error) {
    document.getElementById('courseName').textContent = error.message;
  }
}

if (user) start();
