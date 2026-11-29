// js/student.js - the page a student sees after signing in

const user = getUser();

// Not signed in, or not a student? Go back to the right place.
if (!user) window.location.href = 'index.html';
else if (user.role !== 'student') window.location.href = 'dashboard.html';

document.getElementById('userInitials').textContent = initials(user.name);
document.getElementById('userName').textContent = user.name;
document.getElementById('welcome').textContent = 'Welcome, ' + user.name;
document.getElementById('logoutButton').addEventListener('click', logout);
