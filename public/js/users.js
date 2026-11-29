// js/users.js - the admin page: approve students, add staff, delete accounts

// Only an admin can be here (the server checks this too)
const user = getUser();
if (!user) window.location.href = 'index.html';
else if (user.role !== 'admin') window.location.href = homePage(user);

const pendingRows = document.getElementById('pendingRows');
const pendingEmpty = document.getElementById('pendingEmpty');
const userRows = document.getElementById('userRows');
const staffForm = document.getElementById('staffForm');
const staffError = document.getElementById('staffError');
const toast = document.getElementById('toast');

document.getElementById('logoutButton').addEventListener('click', logout);

// ---------- Small helper: make a <td> with text ----------
function cell(text) {
  const td = document.createElement('td');
  td.textContent = text; // textContent is safe against HTML inside names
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
      row.appendChild(
        buttonCell([
          { label: 'Approve', onClick: () => approve(u) },
          { label: 'Reject', danger: true, onClick: () => remove(u) },
        ])
      );
      pendingRows.appendChild(row);
    }

    for (const u of users) {
      const row = document.createElement('tr');
      row.appendChild(cell(u.name));
      row.appendChild(cell(u.email));
      row.appendChild(cell(u.role[0].toUpperCase() + u.role.slice(1)));
      row.appendChild(cell(u.approved ? 'Approved' : 'Waiting'));
      // The admin account cannot be deleted
      row.appendChild(
        u.role === 'admin' ? cell('') : buttonCell([{ label: 'Delete', danger: true, onClick: () => remove(u) }])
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

// ---------- Add an instructor or a doctor ----------
staffForm.addEventListener('submit', async (event) => {
  event.preventDefault();

  const newUser = {
    name: document.getElementById('staffName').value.trim(),
    email: document.getElementById('staffEmail').value.trim(),
    password: document.getElementById('staffPassword').value,
    role: document.getElementById('staffRole').value,
  };

  if (newUser.name.length < 3) return (staffError.textContent = 'Enter the full name (at least 3 letters).');
  if (!isEmail(newUser.email)) return (staffError.textContent = 'Enter a valid email address.');
  if (newUser.password.length < 6) return (staffError.textContent = 'The password needs at least 6 characters.');
  staffError.textContent = '';

  try {
    await api('/users', 'POST', newUser);
    staffForm.reset();
    showToast(newUser.role + ' added');
    loadUsers();
  } catch (error) {
    staffError.textContent = error.message;
  }
});

// ---------- Toast ----------
function showToast(message) {
  toast.textContent = message;
  toast.classList.add('show');
  setTimeout(() => toast.classList.remove('show'), 2500);
}

loadUsers();
