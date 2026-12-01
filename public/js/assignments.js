// js/assignments.js - the Assignments tab of a subject page.
//   doctor / instructor -> give assignments, see who handed in, download the work, give marks
//   student             -> download the sheet, hand in a file before the deadline, see the mark
// It uses courseId, canManage and user from js/course.js.

const assignmentList = document.getElementById('assignmentList');
const assignmentForm = document.getElementById('assignmentForm');
const assignmentError = document.getElementById('assignmentError');

// Is the deadline still ahead?
function isOpen(assignment) {
  return new Date(assignment.dueDate) > new Date();
}

async function loadAssignments() {
  const assignments = await api('/courses/' + courseId + '/assignments');
  assignmentList.innerHTML = '';
  document.getElementById('assignmentCount').textContent = assignments.length;
  document.getElementById('assignmentEmpty').hidden = assignments.length > 0;

  for (const assignment of assignments) {
    const item = make('li', 'assignment');

    // Title, deadline and full mark
    const head = make('div', 'assignment-head');
    const title = make('h3', 'lecture-title', assignment.title);
    title.dir = 'auto';
    head.appendChild(title);
    head.appendChild(make('span', isOpen(assignment) ? 'tag tag-open' : 'tag', isOpen(assignment) ? 'Open' : 'Closed'));
    item.appendChild(head);
    item.appendChild(
      make('p', 'item-meta', 'Deadline ' + formatDate(assignment.dueDate) + '. Full mark ' + assignment.maxMark + '.')
    );

    if (assignment.instructions) {
      const text = make('p', 'lecture-notes', assignment.instructions);
      text.dir = 'auto';
      item.appendChild(text);
    }

    if (assignment.fileId) {
      const sheet = make('button', 'btn btn-small', 'Download the sheet: ' + assignment.fileName);
      sheet.type = 'button';
      sheet.addEventListener('click', () =>
        downloadFile('/assignments/' + assignment._id + '/file', assignment.fileName).catch((e) => showToast(e.message))
      );
      item.appendChild(sheet);
    }

    item.appendChild(user.role === 'student' ? studentPart(assignment) : staffPart(assignment));
    assignmentList.appendChild(item);
  }
}

// ---------- What a student sees: their status, and a form to hand in ----------
function studentPart(assignment) {
  const box = make('div', 'hand-in');
  const mine = assignment.mySubmission;

  if (!mine) {
    box.appendChild(make('p', 'status status-missing', isOpen(assignment) ? 'Not handed in yet' : 'Not handed in'));
  } else {
    const when = 'Handed in ' + formatDate(mine.submittedAt) + (mine.late ? ' (late)' : '');
    box.appendChild(make('p', mine.late ? 'status status-late' : 'status status-done', when));

    const myFile = make('button', 'btn btn-small', 'My file: ' + mine.fileName);
    myFile.type = 'button';
    myFile.addEventListener('click', () =>
      downloadFile('/submissions/' + mine._id + '/file', mine.fileName).catch((e) => showToast(e.message))
    );
    box.appendChild(myFile);
  }

  // Marked: show the mark and the feedback, and no more handing in
  if (mine && mine.mark !== null) {
    box.appendChild(make('p', 'mark', 'Mark: ' + mine.mark + ' / ' + assignment.maxMark));
    if (mine.feedback) {
      const feedback = make('p', 'lecture-notes', 'Feedback: ' + mine.feedback);
      feedback.dir = 'auto';
      box.appendChild(feedback);
    }
    return box;
  }

  // The hand-in form: a file and a button (handing in again replaces the file)
  const form = make('form', 'hand-in-form');
  const input = document.createElement('input');
  input.type = 'file';
  input.setAttribute('aria-label', 'File to hand in for ' + assignment.title);
  const button = make('button', 'btn btn-primary btn-small', mine ? 'Hand in again' : 'Hand in');
  button.type = 'submit';
  form.append(input, button);
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (!input.files[0]) return showToast('Choose the file to hand in');
    const formData = new FormData();
    formData.append('file', input.files[0]);
    button.disabled = true;
    try {
      const answer = await apiUpload('/assignments/' + assignment._id + '/submit', formData);
      showToast(answer.message);
      loadAssignments();
    } catch (error) {
      showToast(error.message);
      button.disabled = false;
    }
  });
  box.appendChild(form);
  if (!isOpen(assignment)) box.appendChild(make('p', 'item-meta', 'The deadline has passed: your work will be marked late.'));
  return box;
}

// ---------- What the staff see: counts, the handed-in work, and marking ----------
function staffPart(assignment) {
  const box = make('div', 'hand-in');
  box.appendChild(
    make('p', 'item-meta', 'Handed in: ' + assignment.submissionCount + ' of ' + assignment.studentCount +
      ' students. Waiting for a mark: ' + assignment.ungradedCount + '.')
  );

  // <details>: the table of handed-in work loads when the box is opened
  const details = make('details', 'submissions');
  details.appendChild(make('summary', '', 'See the handed-in work'));
  const tableBox = make('div', 'table-wrap');
  details.appendChild(tableBox);
  details.addEventListener('toggle', () => {
    if (details.open) loadSubmissions(assignment, tableBox);
  });
  box.appendChild(details);

  const remove = make('button', 'btn btn-small btn-danger', 'Delete assignment');
  remove.type = 'button';
  remove.addEventListener('click', () => removeAssignment(assignment));
  box.appendChild(remove);
  return box;
}

// One row per student: did they hand in, their file, and a mark + feedback to save
async function loadSubmissions(assignment, tableBox) {
  const rows = await api('/assignments/' + assignment._id + '/submissions');
  const table = make('table', 'mark-table');
  table.innerHTML =
    '<thead><tr><th scope="col">Student</th><th scope="col">Handed in</th><th scope="col">File</th>' +
    '<th scope="col">Mark / ' + assignment.maxMark + '</th><th scope="col">Feedback</th><th scope="col"></th></tr></thead>';
  const body = document.createElement('tbody');

  for (const { student, submission } of rows) {
    const row = document.createElement('tr');
    row.appendChild(make('td', '', student.name));

    if (!submission) {
      row.appendChild(make('td', 'status-missing', 'No'));
      row.append(make('td'), make('td'), make('td'), make('td'));
      body.appendChild(row);
      continue;
    }

    row.appendChild(make('td', submission.late ? 'status-late' : '', formatDate(submission.submittedAt) + (submission.late ? ' (late)' : '')));

    const fileCell = make('td');
    const download = make('button', 'btn btn-small', 'Download');
    download.type = 'button';
    download.addEventListener('click', () =>
      downloadFile('/submissions/' + submission._id + '/file', submission.fileName).catch((e) => showToast(e.message))
    );
    fileCell.appendChild(download);
    row.appendChild(fileCell);

    const markInput = document.createElement('input');
    markInput.type = 'number';
    markInput.min = 0;
    markInput.max = assignment.maxMark;
    markInput.value = submission.mark ?? '';
    markInput.className = 'mark-input';
    markInput.setAttribute('aria-label', 'Mark for ' + student.name);
    const markCell = make('td');
    markCell.appendChild(markInput);
    row.appendChild(markCell);

    const feedbackInput = document.createElement('input');
    feedbackInput.type = 'text';
    feedbackInput.value = submission.feedback || '';
    feedbackInput.setAttribute('aria-label', 'Feedback for ' + student.name);
    const feedbackCell = make('td');
    feedbackCell.appendChild(feedbackInput);
    row.appendChild(feedbackCell);

    const save = make('button', 'btn btn-small', 'Save');
    save.type = 'button';
    save.addEventListener('click', async () => {
      try {
        await api('/submissions/' + submission._id, 'PUT', { mark: markInput.value, feedback: feedbackInput.value });
        showToast('Mark saved for ' + student.name);
      } catch (error) {
        showToast(error.message);
      }
    });
    const saveCell = make('td');
    saveCell.appendChild(save);
    row.appendChild(saveCell);
    body.appendChild(row);
  }

  table.appendChild(body);
  tableBox.innerHTML = '';
  tableBox.appendChild(table);
}

// ---------- Give a new assignment ----------
assignmentForm.addEventListener('submit', async (event) => {
  event.preventDefault();
  const title = document.getElementById('assignmentTitle').value.trim();
  const due = document.getElementById('assignmentDue').value;
  const maxMark = document.getElementById('assignmentMax').value;
  const file = document.getElementById('assignmentFile').files[0];

  if (title.length < 3) return (assignmentError.textContent = 'Enter a title (at least 3 letters).');
  if (!due) return (assignmentError.textContent = 'Choose the deadline.');
  assignmentError.textContent = '';

  const formData = new FormData();
  formData.append('title', title);
  formData.append('instructions', document.getElementById('assignmentInstructions').value.trim());
  formData.append('dueDate', new Date(due).toISOString()); // the local time the doctor chose
  formData.append('maxMark', maxMark);
  if (file) formData.append('file', file);

  try {
    await apiUpload('/courses/' + courseId + '/assignments', formData);
    assignmentForm.reset();
    document.getElementById('assignmentBox').open = false;
    showToast('Assignment given');
    loadAssignments();
  } catch (error) {
    assignmentError.textContent = error.message;
  }
});

async function removeAssignment(assignment) {
  if (!confirm('Delete "' + assignment.title + '" and all the work students handed in for it?')) return;
  try {
    await api('/assignments/' + assignment._id, 'DELETE');
    showToast('Assignment deleted');
    loadAssignments();
  } catch (error) {
    showToast(error.message);
  }
}
