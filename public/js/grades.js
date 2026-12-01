// js/grades.js - the Grades tab of a subject page.
//   instructor -> enters coursework marks
//   doctor     -> enters coursework, midterm and final, then publishes the grades
//   student    -> sees their grade after it is published
// It uses courseId and user from js/course.js.

const gradesView = document.getElementById('gradesView');

async function loadGrades() {
  const data = await api('/courses/' + courseId + '/grades');
  gradesView.innerHTML = '';
  if (user.role === 'student') showMyGrade(data);
  else showGradeSheet(data);
}

// "Coursework 20 + midterm 20 + final 60 = 100"
function partsText(parts) {
  return 'Coursework ' + parts.coursework + ' + midterm ' + parts.midterm + ' + final ' + parts.final + ' = 100.';
}

// ---------- Student: my grade ----------
function showMyGrade({ published, parts, grade }) {
  if (!published) {
    gradesView.appendChild(make('p', 'empty', 'Your grade in this subject is not published yet.'));
    return;
  }
  if (!grade) {
    gradesView.appendChild(make('p', 'empty', 'You have no marks in this subject.'));
    return;
  }

  const card = make('div', 'grade-card');
  card.appendChild(make('span', grade.passed ? 'letter' : 'letter letter-fail', grade.letter));
  const details = make('dl', 'grade-parts');
  const rows = [
    ['Coursework', grade.coursework, parts.coursework],
    ['Midterm', grade.midterm, parts.midterm],
    ['Final exam', grade.final, parts.final],
    ['Total', grade.total, 100],
  ];
  for (const [name, mark, max] of rows) {
    const row = make('div');
    row.append(make('dt', '', name), make('dd', '', (mark ?? '-') + ' / ' + max));
    details.appendChild(row);
  }
  card.appendChild(details);
  gradesView.appendChild(card);
  gradesView.appendChild(make('p', 'item-meta', partsText(parts) + ' You pass with 60 or more.'));
}

// ---------- Staff: the grade sheet ----------
function showGradeSheet({ published, parts, canEnterExams, rows }) {
  // Top line: how marks add up, whether students can see them, and the Publish button
  const bar = make('div', 'grade-bar');
  bar.appendChild(make('p', '', partsText(parts)));
  bar.appendChild(make('span', published ? 'tag tag-open' : 'tag', published ? 'Published to students' : 'Not published'));
  if (canEnterExams) {
    const publish = make('button', published ? 'btn btn-quiet' : 'btn btn-primary', published ? 'Hide from students' : 'Publish grades');
    publish.type = 'button';
    publish.addEventListener('click', () => setPublished(!published));
    bar.appendChild(publish);
  }
  gradesView.appendChild(bar);

  if (!canEnterExams) {
    gradesView.appendChild(
      make('p', 'item-meta', 'As an instructor you enter coursework. The doctor enters the exam marks and publishes.')
    );
  }
  if (rows.length === 0) {
    gradesView.appendChild(make('p', 'empty', 'No students take this subject yet.'));
    return;
  }

  const table = make('table', 'mark-table grade-sheet');
  table.innerHTML =
    '<thead><tr><th scope="col">Student</th>' +
    '<th scope="col">Coursework / ' + parts.coursework + '</th>' +
    '<th scope="col">Midterm / ' + parts.midterm + '</th>' +
    '<th scope="col">Final / ' + parts.final + '</th>' +
    '<th scope="col">Total</th><th scope="col">Grade</th><th scope="col"></th></tr></thead>';
  const body = document.createElement('tbody');

  for (const row of rows) {
    const tr = document.createElement('tr');
    tr.appendChild(make('td', '', row.student.name));

    // One number box for each part. The instructor cannot change the exam marks.
    const inputs = {};
    for (const part of ['coursework', 'midterm', 'final']) {
      const input = document.createElement('input');
      input.type = 'number';
      input.min = 0;
      input.max = parts[part];
      input.value = row[part] ?? '';
      input.className = 'mark-input';
      input.disabled = part !== 'coursework' && !canEnterExams;
      input.setAttribute('aria-label', part + ' of ' + row.student.name);
      inputs[part] = input;
      const td = make('td');
      td.appendChild(input);
      tr.appendChild(td);
    }

    const totalCell = make('td', '', row.complete ? String(row.total) : '-');
    const letterCell = make('td', row.complete && !row.passed ? 'status-missing' : '', row.complete ? row.letter : '-');
    tr.append(totalCell, letterCell);

    const save = make('button', 'btn btn-small', 'Save');
    save.type = 'button';
    save.addEventListener('click', async () => {
      try {
        const result = await api('/courses/' + courseId + '/grades/' + row.student._id, 'PUT', {
          coursework: inputs.coursework.value,
          midterm: inputs.midterm.value,
          final: inputs.final.value,
        });
        totalCell.textContent = result.complete ? result.total : '-';
        letterCell.textContent = result.complete ? result.letter : '-';
        letterCell.className = result.complete && !result.passed ? 'status-missing' : '';
        showToast('Saved ' + row.student.name);
      } catch (error) {
        showToast(error.message);
      }
    });
    const saveCell = make('td');
    saveCell.appendChild(save);
    tr.appendChild(saveCell);
    body.appendChild(tr);
  }

  table.appendChild(body);
  const wrap = make('div', 'table-wrap');
  wrap.appendChild(table);
  gradesView.appendChild(wrap);
}

async function setPublished(published) {
  const question = published
    ? 'Publish the grades? Every student of this subject will see their grade, and their GPA will be updated.'
    : 'Hide the grades from the students?';
  if (!confirm(question)) return;
  try {
    const answer = await api('/courses/' + courseId + '/publish', 'PUT', { published });
    showToast(answer.message);
    loadGrades();
  } catch (error) {
    showToast(error.message);
  }
}
