// js/transcript.js - a student's transcript: published grades by term, and the GPA

const user = getUser();
if (!user) window.location.href = 'index.html';
else if (user.role !== 'student') window.location.href = homePage(user);

async function start() {
  try {
    Object.assign(user, await refreshUser());
    setUpTopbar(user);

    const { rows, gpa, creditsEarned } = await api('/grades/me');
    document.getElementById('gpa').textContent = gpa === null ? '-' : gpa.toFixed(2);
    document.getElementById('creditsEarned').textContent = creditsEarned;
    document.getElementById('subjectsGraded').textContent = rows.length;
    document.getElementById('transcriptEmpty').hidden = rows.length > 0;

    // One table for every term: "Year 1, first term", ...
    const container = document.getElementById('transcriptGroups');
    const sorted = [...rows].sort(
      (a, b) => a.course.level - b.course.level || a.course.term - b.course.term || a.course.code.localeCompare(b.course.code)
    );
    let body = null;
    let lastTitle = '';

    for (const row of sorted) {
      const title = yearTerm(row.course);
      if (title !== lastTitle) {
        const table = make('table', 'mark-table');
        table.innerHTML =
          '<thead><tr><th scope="col">Code</th><th scope="col">Subject</th><th scope="col">Credit hours</th>' +
          '<th scope="col">Total</th><th scope="col">Grade</th><th scope="col">Points</th></tr></thead>';
        body = document.createElement('tbody');
        table.appendChild(body);
        const wrap = make('div', 'table-wrap');
        wrap.appendChild(table);
        container.append(make('h2', 'group-title', title), wrap);
        lastTitle = title;
      }

      const tr = document.createElement('tr');
      const link = make('a', '', row.course.name);
      link.href = 'course.html?id=' + row.course._id + '#grades';
      const nameCell = make('td');
      nameCell.appendChild(link);
      tr.append(
        make('td', '', row.course.code),
        nameCell,
        make('td', '', String(row.course.credits)),
        make('td', '', String(row.total)),
        make('td', row.passed ? '' : 'status-missing', row.letter + (row.passed ? '' : ' (failed)')),
        make('td', '', row.points.toFixed(1))
      );
      body.appendChild(tr);
    }
  } catch (error) {
    showToast(error.message);
  }
}

if (user) start();
