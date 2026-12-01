// js/course.js - one subject: its lectures and its announcements.
// Students read and download. The subject's doctor / instructor (and the admin) also add and delete.

const user = getUser();
if (!user) window.location.href = 'index.html';

// The subject id comes from the address: course.html?id=...
const courseId = new URLSearchParams(location.search).get('id');
let canManage = false;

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

// ---------- Small helper: make an element with a class and text ----------
function make(tag, className, text) {
  const element = document.createElement(tag);
  if (className) element.className = className;
  if (text) element.textContent = text; // textContent is safe against HTML
  return element;
}

function deleteButton(onClick) {
  const button = make('button', 'btn btn-small btn-danger', 'Delete');
  button.type = 'button';
  button.addEventListener('click', onClick);
  return button;
}

// ---------- The subject ----------
async function loadCourse() {
  const course = await api('/courses/' + courseId);
  canManage = course.canManage;

  document.title = 'Roster - ' + course.code + ' ' + course.name;
  document.getElementById('courseCode').textContent = course.code;
  document.getElementById('courseName').textContent = course.name;
  document.getElementById('courseMeta').textContent = course.department + ' · Year ' + course.level;
  document.getElementById('courseStaff').textContent =
    course.staff.length > 0
      ? course.staff.map((person) => person.name + ' (' + roleName(person.role) + ')').join(' · ')
      : 'No doctor assigned yet';

  lectureForm.hidden = !canManage;
  announcementForm.hidden = !canManage;
}

// ---------- Lectures ----------
async function loadLectures() {
  const lectures = await api('/courses/' + courseId + '/lectures');
  lectureList.innerHTML = '';
  document.getElementById('lectureEmpty').hidden = lectures.length > 0;

  for (const lecture of lectures) {
    const item = make('li', 'item');
    const head = make('div', 'item-head');
    head.appendChild(make('strong', 'item-title', lecture.title));
    if (canManage) head.appendChild(deleteButton(() => removeLecture(lecture)));
    item.appendChild(head);

    if (lecture.description) {
      const text = make('p', 'item-text', lecture.description);
      text.dir = 'auto';
      item.appendChild(text);
    }

    const links = make('div', 'item-links');
    if (lecture.fileId) {
      const download = make('button', 'file-chip', lecture.fileName + ' · ' + formatSize(lecture.fileSize));
      download.type = 'button';
      download.addEventListener('click', () =>
        downloadFile('/lectures/' + lecture._id + '/file', lecture.fileName).catch((error) => showToast(error.message))
      );
      links.appendChild(download);
    }
    if (lecture.link) {
      const link = make('a', 'file-chip file-chip-link', 'Open link');
      link.href = lecture.link;
      link.target = '_blank';
      link.rel = 'noopener noreferrer';
      links.appendChild(link);
    }
    item.appendChild(links);

    const by = lecture.uploadedBy ? lecture.uploadedBy.name : 'Unknown';
    item.appendChild(make('p', 'item-meta', by + ' · ' + formatDate(lecture.createdAt)));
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
    showToast('Lecture uploaded');
    loadLectures();
  } catch (error) {
    lectureError.textContent = error.message;
  }
  button.disabled = false;
  button.textContent = 'Upload';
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
  document.getElementById('announcementEmpty').hidden = announcements.length > 0;

  for (const announcement of announcements) {
    const item = make('li', 'item item-announcement');
    const head = make('div', 'item-head');
    const title = make('strong', 'item-title', announcement.title);
    title.dir = 'auto';
    head.appendChild(title);
    if (canManage) head.appendChild(deleteButton(() => removeAnnouncement(announcement)));
    item.appendChild(head);

    const body = make('p', 'item-text', announcement.body);
    body.dir = 'auto'; // Arabic text is shown right-to-left
    item.appendChild(body);

    const by = announcement.author ? announcement.author.name + ' (' + roleName(announcement.author.role) + ')' : 'Unknown';
    item.appendChild(make('p', 'item-meta', by + ' · ' + formatDate(announcement.createdAt)));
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
    await Promise.all([loadLectures(), loadAnnouncements()]);
  } catch (error) {
    document.getElementById('courseName').textContent = error.message;
  }
}

if (user) start();
