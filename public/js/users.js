// js/users.js - the admin page: approve students, create staff accounts and choose their subjects

// Only an admin can be here (the server checks this too)
const user = getUser();
if (!user) window.location.href = 'index.html';
else if (user.role !== 'admin') window.location.href = homePage(user);

let courses = [];    // every subject, to build the check boxes
let editing = null;  // the account open in the edit pop-up

const pendingRows = document.getElementById('pendingRows');
const pendingEmpty = document.getElementById('pendingEmpty');
const userRows = document.getElementById('userRows');
const staffForm = document.getElementById('staffForm');
const staffError = document.getElementById('staffError');
const staffSubjects = document.getElementById('staffSubjects');

const editDialog = document.getElementById('editDialog');
const editForm = document.getElementById('editForm');
const editSubjects = document.getElementById('editSubjects');
const editError = document.getElementById('editError');

setUpTopbar(user);

// ---------- Small helpers ----------

// Make a <td> with text (textContent is safe against HTML inside names)
function cell(text) {
  const td = document.createElement('td');
  td.textContent = text;
  return td;
}

// A <td> holding buttons. Each button is { label, danger, onClick }.
function buttonCell(buttons) {
  const td = document.createElement('td');
  td.className = 'actions';
  for (const item of buttons) {
    const button = document.createElement('button');
    button.type = 'button';
    button.className = 'btn btn-small' + (item.danger ? ' btn-danger' : '');
    button.textContent = item.label;
    button.addEventListener('click', item.onClick);
    td.appendChild(button);
  }
  return td;
}

function subjectCodes(ids) {
  return courses
    .filter((course) => ids.includes(course._id))
    .map((course) => course.code)
    .join(', ');
}

// ---------- Load and draw ----------
async function loadUsers() {
  try {
    const users = await api('/users');
    pendingRows.innerHTML = '';
    userRows.innerHTML = '';

    const waiting = users.filter((u) => !u.approved);
    pendingEmpty.hidden = waiting.length > 0;

    for (const u of waiting) {
      const row = document.createElement('tr');
      row.appendChild(cell(u.name));
      row.appendChild(cell(u.email));
      row.appendChild(cell(u.level ? 'Year ' + u.level : '-'));
      row.appendChild(
        buttonCell([
          { label: 'Approve', onClick: () => approve(u) },
          { label: 'Reject', danger: true, onClick: () => remove(u) },
        ])
      );
      pendingRows.appendChild(row);
    }

    for (const u of users) {
      const isStaff = u.role === 'doctor' || u.role === 'instructor';
      const row = document.createElement('tr');
      row.appendChild(cell(u.name));
      row.appendChild(cell(u.email));
      row.appendChild(cell(roleName(u.role)));
      row.appendChild(
        cell(isStaff ? subjectCodes(u.courses || []) || 'No subjects' : u.level ? 'Year ' + u.level : '-')
      );
      row.appendChild(cell(u.approved ? 'Approved' : 'Waiting'));
      // The admin account cannot be deleted. Only doctors and instructors have subjects to edit
      // (a student's subjects are chosen on the Students page).
      const buttons = [];
      if (isStaff) buttons.push({ label: 'Subjects', onClick: () => openEdit(u) });
      if (u.role !== 'admin') buttons.push({ label: 'Delete', danger: true, onClick: () => remove(u) });
      row.appendChild(buttons.length ? buttonCell(buttons) : cell(''));
      userRows.appendChild(row);
    }
  } catch (error) {
    showToast(error.message);
  }
}

// ---------- Approve / delete ----------
async function approve(u) {
  try {
    await api('/users/' + u._id + '/approve', 'PUT');
    showToast(u.name + ' approved and added to Students');
    loadUsers();
  } catch (error) {
    showToast(error.message);
  }
}

async function remove(u) {
  const extra = u.role === 'student' && u.approved ? '\nTheir record on the Students page is deleted too.' : '';
  if (!confirm('Delete the account of ' + u.name + '?' + extra)) return;
  try {
    await api('/users/' + u._id, 'DELETE');
    showToast('Account deleted');
    loadUsers();
  } catch (error) {
    showToast(error.message);
  }
}

// ---------- Create a doctor or instructor account ----------

staffForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const newUser = {
    name: document.getElementById('staffName').value.trim(),
    email: document.getElementById('staffEmail').value.trim(),
    password: document.getElementById('staffPassword').value,
    role: document.getElementById('staffRole').value,
    courses: tickedSubjects(staffSubjects),
  };

  if (newUser.name.length < 3) return (staffError.textContent = 'Enter the full name (at least 3 letters).');
  if (!isEmail(newUser.email)) return (staffError.textContent = 'Enter a valid email address.');
  if (newUser.password.length < 6) return (staffError.textContent = 'The password needs at least 6 characters.');
  if (newUser.courses.length === 0) return (staffError.textContent = 'Tick at least one subject they teach.');
  staffError.textContent = '';

  try {
    await api('/users', 'POST', newUser);
    staffForm.reset();
    showToast(roleName(newUser.role) + ' account created');
    loadUsers();
  } catch (error) {
    staffError.textContent = error.message;
  }
});

// ---------- Edit the subjects a doctor / instructor teaches ----------

function openEdit(u) {
  editing = u;
  document.getElementById('editTitle').textContent = 'Subjects of ' + u.name;
  drawSubjectChecklist(editSubjects, courses, u.courses || []);
  editError.textContent = '';
  editDialog.showModal();
}

document.getElementById('editCancel').addEventListener('click', () => editDialog.close());

editForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const changes = { courses: tickedSubjects(editSubjects) };
  try {
    await api('/users/' + editing._id, 'PUT', changes);
    editDialog.close();
    showToast('Changes saved');
    loadUsers();
  } catch (error) {
    editError.textContent = error.message;
  }
});

// ---------- Start: subjects first (the table shows their codes), then the users ----------
api('/courses')
  .then((list) => {
    courses = list;
    drawSubjectChecklist(staffSubjects, courses);
    loadUsers();
  })
  .catch((error) => showToast(error.message));
