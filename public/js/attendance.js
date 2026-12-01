// js/attendance.js - the Attendance tab of a subject page.
//   doctor / instructor -> take attendance for a lecture or section, see each student's total
//   student             -> see which sessions they came to, and their percentage
// It uses courseId, canManage and user from js/course.js.

const attendanceView = document.getElementById('attendanceView');
const attendanceForm = document.getElementById('attendanceForm');
const attendanceError = document.getElementById('attendanceError');
const rollCall = document.getElementById('rollCall');

// 7 of 9 -> "78%"
function percent(part, whole) {
  return whole > 0 ? Math.round((part / whole) * 100) + '%' : '-';
}

async function loadAttendance() {
  const data = await api('/courses/' + courseId + '/attendance');
  attendanceView.innerHTML = '';
  if (user.role === 'student') showMyAttendance(data);
  else showClassAttendance(data);
}

// ---------- Student: my sessions ----------
function showMyAttendance({ sessions, attended, total }) {
  if (total === 0) {
    attendanceView.appendChild(make('p', 'empty', 'No attendance has been taken yet.'));
    return;
  }
  attendanceView.appendChild(
    make('p', 'big-number', 'You came to ' + attended + ' of ' + total + ' sessions (' + percent(attended, total) + ').')
  );
  const list = make('ul', 'session-list');
  for (const session of sessions) {
    const item = make('li', 'session');
    item.append(
      make('span', '', session.title),
      make('span', 'item-meta', formatDate(session.date).split(',')[0]),
      make('span', session.present ? 'status status-done' : 'status status-missing', session.present ? 'Present' : 'Absent')
    );
    list.appendChild(item);
  }
  attendanceView.appendChild(list);
}

// ---------- Staff: the roll-call form, the sessions, and each student's total ----------
function showClassAttendance({ sessions, students, total }) {
  // Fill the roll call: one check box for every student of the subject
  rollCall.innerHTML = '';
  for (const student of students) {
    const label = make('label', 'check');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.value = student._id;
    label.append(box, make('span', '', student.name));
    rollCall.appendChild(label);
  }
  if (students.length === 0) rollCall.textContent = 'No students take this subject yet.';

  if (total === 0) {
    attendanceView.appendChild(make('p', 'empty', 'No attendance has been taken yet.'));
    return;
  }

  // The sessions, newest last, each with a Delete button
  attendanceView.appendChild(make('h3', 'panel-title', 'Sessions'));
  const list = make('ul', 'session-list');
  for (const session of sessions) {
    const item = make('li', 'session');
    item.append(
      make('span', '', session.title),
      make('span', 'item-meta', formatDate(session.date).split(',')[0]),
      make('span', 'item-meta', session.presentCount + ' of ' + students.length + ' came')
    );
    const remove = make('button', 'btn btn-small btn-danger', 'Delete');
    remove.type = 'button';
    remove.addEventListener('click', () => removeSession(session));
    item.appendChild(remove);
    list.appendChild(item);
  }
  attendanceView.appendChild(list);

  // Each student's total
  attendanceView.appendChild(make('h3', 'panel-title', 'Each student'));
  const table = make('table', 'mark-table');
  table.innerHTML = '<thead><tr><th scope="col">Student</th><th scope="col">Came</th><th scope="col">Rate</th></tr></thead>';
  const body = document.createElement('tbody');
  for (const student of students) {
    const row = document.createElement('tr');
    const rate = student.attended / total;
    row.append(
      make('td', '', student.name),
      make('td', '', student.attended + ' of ' + total),
      make('td', rate < 0.75 ? 'status-missing' : '', percent(student.attended, total)) // under 75% is shown in red
    );
    body.appendChild(row);
  }
  table.appendChild(body);
  const wrap = make('div', 'table-wrap');
  wrap.appendChild(table);
  attendanceView.appendChild(wrap);
}

// Quick buttons for the roll call
document.getElementById('everyonePresent').addEventListener('click', () => {
  for (const box of rollCall.querySelectorAll('input')) box.checked = true;
});
document.getElementById('nobodyPresent').addEventListener('click', () => {
  for (const box of rollCall.querySelectorAll('input')) box.checked = false;
});

// Today's date in the date box, so the doctor usually does not need to change it
document.getElementById('sessionDate').value = new Date().toISOString().slice(0, 10);

attendanceForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const session = {
    title: document.getElementById('sessionTitle').value.trim(),
    date: document.getElementById('sessionDate').value,
    present: tickedIds(rollCall), // the ids of the ticked boxes (helper from js/subjects.js)
  };
  if (!session.title) return (attendanceError.textContent = 'Name the session, for example "Lecture 4".');
  if (!session.date) return (attendanceError.textContent = 'Choose the date.');
  attendanceError.textContent = '';

  try {
    await api('/courses/' + courseId + '/attendance', 'POST', session);
    document.getElementById('sessionTitle').value = '';
    document.getElementById('attendanceBox').open = false;
    showToast('Attendance saved: ' + session.present.length + ' present');
    loadAttendance();
  } catch (error) {
    attendanceError.textContent = error.message;
  }
});

async function removeSession(session) {
  if (!confirm('Delete the attendance of "' + session.title + '"?')) return;
  try {
    await api('/attendance/' + session._id, 'DELETE');
    showToast('Session deleted');
    loadAttendance();
  } catch (error) {
    showToast(error.message);
  }
}
