// js/subjects.js - drawing subjects, shared by several pages
//
//   yearTerm(course)                         -> "Year 2, first term"
//   drawSubjectGroups(container, courses)    -> subject cards in groups (one group per term)
//   drawSubjectChecklist(container, courses) -> check boxes to choose subjects
//   tickedIds(container)                -> the ids of the ticked check boxes

// { level: 2, term: 1 } -> "Year 2, first term"
function yearTerm(course) {
  return 'Year ' + course.level + ', ' + (course.term === 2 ? 'second' : 'first') + ' term';
}

// Sorts subjects by year, then term, then code
function sortCourses(courses) {
  return [...courses].sort(
    (a, b) => a.level - b.level || (a.term || 1) - (b.term || 1) || a.code.localeCompare(b.code)
  );
}

// 3 -> "3 lectures", 1 -> "1 lecture"
function plural(count, word) {
  return count + ' ' + word + (count === 1 ? '' : 's');
}

// "3 lectures, 1 announcement, 2 assignments" (or "Nothing posted yet")
function countsText(course) {
  const parts = [];
  if (course.lectureCount) parts.push(plural(course.lectureCount, 'lecture'));
  if (course.announcementCount) parts.push(plural(course.announcementCount, 'announcement'));
  if (course.assignmentCount) parts.push(plural(course.assignmentCount, 'assignment'));
  return parts.length ? parts.join(', ') : 'Nothing posted yet';
}

// One subject card: a colored cover (one color for each year) with the code, then the details.
//   options.studentLevel -> mark subjects from an earlier year as "Carried over"
//   options.staff -> show how much handed-in work is waiting for a mark
//   options.onEdit / options.onDelete -> show Edit / Delete buttons (admin)
function subjectCard(course, options = {}) {
  const card = make('article', 'subject-card year-' + course.level);

  const link = make('a', 'subject-link');
  link.href = 'course.html?id=' + course._id;

  const cover = make('div', 'subject-cover');
  cover.appendChild(make('span', 'subject-code', course.code));
  if (options.studentLevel && course.level < options.studentLevel) {
    cover.appendChild(make('span', 'carried', 'Carried over'));
  }

  const body = make('div', 'subject-body');
  body.appendChild(make('h3', 'subject-name', course.name));
  const staffNames = course.staff.map((person) => person.name).join(', ');
  body.appendChild(make('p', 'subject-staff', staffNames || 'No doctor yet'));
  body.appendChild(make('p', 'subject-counts', countsText(course)));
  if (options.staff && course.toMarkCount) {
    body.appendChild(make('p', 'to-mark', plural(course.toMarkCount, 'handed-in file') + ' to mark'));
  }

  link.append(cover, body);
  card.appendChild(link);

  if (options.onEdit) {
    const tools = make('div', 'subject-tools');
    const edit = make('button', 'btn btn-small', 'Edit');
    const remove = make('button', 'btn btn-small btn-danger', 'Delete');
    edit.type = remove.type = 'button';
    edit.addEventListener('click', () => options.onEdit(course));
    remove.addEventListener('click', () => options.onDelete(course));
    tools.append(edit, remove);
    card.appendChild(tools);
  }
  return card;
}

// Draws the subjects as cards, with a heading for every term: "Year 1, first term", ...
function drawSubjectGroups(container, courses, options = {}) {
  container.innerHTML = '';
  let grid = null;
  let lastTitle = '';

  for (const course of sortCourses(courses)) {
    const title = yearTerm(course);
    if (title !== lastTitle) {
      grid = make('div', 'subject-grid');
      container.append(make('h2', 'group-title', title), grid);
      lastTitle = title;
    }
    grid.appendChild(subjectCard(course, options));
  }
}

// Draws one check box for every subject, in groups (one group for every term).
// "checked" is the list of subject ids that start ticked.
function drawSubjectChecklist(container, courses, checked = []) {
  container.innerHTML = '';
  if (courses.length === 0) {
    container.textContent = 'There are no subjects yet. Add them on the Subjects page.';
    return;
  }

  let group = null;
  let lastTitle = '';
  for (const course of sortCourses(courses)) {
    const title = yearTerm(course);
    if (title !== lastTitle) {
      group = make('div', 'check-group');
      group.dataset.level = course.level;
      group.dataset.term = course.term || 1;
      group.appendChild(make('p', 'check-group-title', title));
      container.appendChild(group);
      lastTitle = title;
    }

    const label = make('label', 'check');
    const box = document.createElement('input');
    box.type = 'checkbox';
    box.value = course._id;
    box.checked = checked.includes(course._id);
    label.append(box, make('strong', '', course.code), make('span', '', course.name));
    group.appendChild(label);
  }
}

// The ids of the ticked check boxes
function tickedIds(container) {
  return [...container.querySelectorAll('input:checked')].map((box) => box.value);
}
