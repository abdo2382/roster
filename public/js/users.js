// js/users.js - the admin page: approve students, create staff accounts, give them a faculty + subjects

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
const staffDepartment = document.getElementById('staffDepartment');
const staffSubjects = document.getElementById('staffSubjects');

const editDialog = document.getElementById('editDialog');
const editForm = document.getElementById('editForm');
const editDepartment = document.getElementById('editDepartment');
const editSubjects = document.getElementById('editSubjects');
const editError = document.getElementById('editError');

setUpTopbar(user);

for (const department of DEPARTMENTS) {
  staffDepartment.add(new Option(department));
  editDepartment.add(new Option(department));
}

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

// Draws one check box for every subject of a faculty.
// "checked" is the list of subject ids that start ticked.
function drawSubjectChecks(container, department, checked = []) {
  container.innerHTML = '';
  const list = courses.filter((course) => course.department === department);

  if (!department) {
    container.textContent = 'Choose a faculty first.';
    return;
  }
  if (list.length === 0) {
    container.textContent = 'This faculty has no subjects yet. Add them on the Subjects page.';
    return;
  }

  for (const course of list) {
    const label = document.createElement('label');
    label.className = 'check';
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.value = course._id;
    box.checked = checked.includes(course._id);
    const text = document.createElement('span');
    text.textContent = course.code + ' · ' + course.name + ' (Year ' + course.level + ')';
    label.append(box, text);
    container.appendChild(label);
  }
}

// The ids of the ticked check boxes
function tickedSubjects(container) {
  return [...container.querySelectorAll('input:checked')].map((box) => box.value);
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
      row.appendChild(cell(u.department || '-'));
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
      row.appendChild(cell(u.department || '-'));
      row.appendChild(
        cell(isStaff ? subjectCodes(u.courses || []) || 'No subjects' : u.level ? 'Year ' + u.level : '-')
      );
      row.appendChild(cell(u.approved ? 'Approved' : 'Waiting'));
      // The admin account cannot be edited or deleted
      row.appendChild(
        u.role === 'admin'
          ? cell('')
          : buttonCell([
              { label: 'Edit', onClick: () => openEdit(u) },
              { label: 'Delete', danger: true, onClick: () => remove(u) },
            ])
      );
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
    showToast(u.name + ' approved');
    loadUsers();
  } catch (error) {
    showToast(error.message);
  }
}

async function remove(u) {
  if (!confirm('Delete the account of ' + u.name + '?')) return;
  try {
    await api('/users/' + u._id, 'DELETE');
    showToast('Account deleted');
    loadUsers();
  } catch (error) {
    showToast(error.message);
  }
}

// ---------- Create a doctor or instructor account ----------

// When the faculty changes, show the subjects of that faculty
staffDepartment.addEventListener('change', () => drawSubjectChecks(staffSubjects, staffDepartment.value));

staffForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const newUser = {
    name: document.getElementById('staffName').value.trim(),
    email: document.getElementById('staffEmail').value.trim(),
    password: document.getElementById('staffPassword').value,
    role: document.getElementById('staffRole').value,
    department: staffDepartment.value,
    courses: tickedSubjects(staffSubjects),
  };

  if (newUser.name.length < 3) return (staffError.textContent = 'Enter the full name (at least 3 letters).');
  if (!isEmail(newUser.email)) return (staffError.textContent = 'Enter a valid email address.');
  if (newUser.password.length < 6) return (staffError.textContent = 'The password needs at least 6 characters.');
  if (!newUser.department) return (staffError.textContent = 'Choose the faculty they work in.');
  if (newUser.courses.length === 0) return (staffError.textContent = 'Tick at least one subject they teach.');
  staffError.textContent = '';

  try {
    await api('/users', 'POST', newUser);
    staffForm.reset();
    drawSubjectChecks(staffSubjects, '');
    showToast(roleName(newUser.role) + ' account created');
    loadUsers();
  } catch (error) {
    staffError.textContent = error.message;
  }
});

// ---------- Edit: faculty + subjects (staff) or faculty + year (student) ----------

function openEdit(u) {
  editing = u;
  const isStaff = u.role !== 'student';
  document.getElementById('editTitle').textContent = 'Edit ' + u.name;
  document.getElementById('editLevelField').hidden = isStaff;
  document.getElementById('editSubjectsField').hidden = !isStaff;

  editDepartment.value = u.department || DEPARTMENTS[0];
  document.getElementById('editLevel').value = u.level || 1;
  drawSubjectChecks(editSubjects, editDepartment.value, u.courses || []);
  editError.textContent = '';
  editDialog.showModal();
}

editDepartment.addEventListener('change', () => drawSubjectChecks(editSubjects, editDepartment.value));
document.getElementById('editCancel').addEventListener('click', () => editDialog.close());

editForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const changes = {
    department: editDepartment.value,
    courses: tickedSubjects(editSubjects),
    level: Number(document.getElementById('editLevel').value),
  };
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
    drawSubjectChecks(staffSubjects, '');
    loadUsers();
  })
  .catch((error) => showToast(error.message));
