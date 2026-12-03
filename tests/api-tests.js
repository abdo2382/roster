// tests/api-tests.js - 53 automated end-to-end tests of the REST API.
// It signs in as every role and tries what should work and what should be refused,
// then checks the HTTP status code (or the result) of each action.
//
//   1. npm start            (on an empty database)
//   2. npm run demo-data    (fills it with the demo accounts the tests use)
//   3. npm test             (prints PASS / FAIL for each test and the total)
const B = (process.env.ROSTER_URL || 'http://localhost:3000') + '/api/v1';
const run = Date.now().toString(36);

async function req(method, path, token, body, form) {
  const headers = token ? { Authorization: 'Bearer ' + token } : {};
  let payload;
  if (form) payload = form;
  else if (body !== undefined) { headers['Content-Type'] = 'application/json'; payload = JSON.stringify(body); }
  const res = await fetch(B + path, { method, headers, body: payload });
  let data = null;
  try { data = await res.json(); } catch (e) { /* file download */ }
  return { status: res.status, data, headers: res.headers };
}
const file = (name, type, size = 2000) => {
  const f = new FormData();
  f.append('file', new Blob(['x'.repeat(size)], { type }), name);
  return f;
};

const results = [];
async function check(area, name, expected, fn) {
  let status, note = '';
  try { const r = await fn(); status = r.status; note = r.data && r.data.message ? r.data.message : ''; }
  catch (e) { status = 'ERR'; note = e.message; }
  results.push({ area, name, expected, status, pass: status === expected, note });
}

(async () => {
  const login = async (email, password) => (await req('POST', '/auth/login', null, { email, password })).data.token;
  const admin = await login('admin@roster.edu', 'admin123');
  const sara = await login('sara.ahmed@roster.edu', 'demo1234');
  const omar = await login('omar.nabil@roster.edu', 'demo1234');
  const mona = await login('mona.hany@roster.edu', 'demo1234');
  const ali = await login('ali.omar@roster.edu', 'demo1234');
  const courses = (await req('GET', '/courses', admin)).data;
  const id = (c) => courses.find((x) => x.code === c)._id;
  const cs301 = id('CS301'), cs302 = id('CS302');
  const email = 'test.' + run + '@roster.edu';

  // ---------- Accounts and login ----------
  await check('Accounts', 'Sign up as a student (year 2)', 201, () => req('POST', '/auth/register', null, { name: 'Test Student', email, password: 'secret1', level: 2 }));
  await check('Accounts', 'Sign up with the same email again', 409, () => req('POST', '/auth/register', null, { name: 'Test Student', email, password: 'secret1', level: 2 }));
  await check('Accounts', 'Sign up with a 3-letter password', 400, () => req('POST', '/auth/register', null, { name: 'Short Pass', email: 'p' + email, password: 'abc', level: 1 }));
  await check('Accounts', 'Sign in before the admin approves', 403, () => req('POST', '/auth/login', null, { email, password: 'secret1' }));
  await check('Accounts', 'Sign in with a wrong password', 401, () => req('POST', '/auth/login', null, { email: 'admin@roster.edu', password: 'wrong-pass' }));
  await check('Accounts', 'NoSQL injection in the email field', 401, () => req('POST', '/auth/login', null, { email: { $ne: null }, password: 'x' }));
  const users = (await req('GET', '/users', admin)).data;
  const newUser = users.find((u) => u.email === email);
  await check('Accounts', 'Admin approves the new student', 200, () => req('PUT', '/users/' + newUser._id + '/approve', admin));
  await check('Accounts', 'Approved student signs in', 200, () => req('POST', '/auth/login', null, { email, password: 'secret1' }));
  await check('Accounts', 'A doctor opens the admin Users list', 403, () => req('GET', '/users', sara));
  await check('Accounts', 'Request with no token', 401, () => req('GET', '/courses'));
  await check('Accounts', 'Request with a fake token', 401, () => req('GET', '/courses', 'fake.token.value'));

  // ---------- Students and subjects ----------
  const students = (await req('GET', '/students', admin)).data;
  const rec = students.find((s) => s.email === email);
  await check('Students', 'Approval added the student to the Students list', 200, async () => ({ status: rec ? 200 : 404 }));
  await check('Students', 'Doctor gives the student a Year 2 + a Year 1 subject', 200, () => req('PUT', '/students/' + rec._id + '/courses', sara, { courses: [id('CS201'), id('CS111')] }));
  await check('Students', 'Give a subject that does not exist', 400, () => req('PUT', '/students/' + rec._id + '/courses', sara, { courses: ['6b0000000000000000000000'] }));
  await check('Students', 'A student opens the Students list', 403, () => req('GET', '/students', mona));
  await check('Students', 'A doctor deletes a student (admin only)', 403, () => req('DELETE', '/students/' + rec._id, sara));
  await check('Subjects', 'Admin adds a new subject', 201, () => req('POST', '/courses', admin, { code: 'CS9' + String(Date.now()).slice(-2), name: 'Test Subject', level: 4, term: 2, credits: 3 }));
  await check('Subjects', 'Admin adds a subject with a used code', 409, () => req('POST', '/courses', admin, { code: 'CS301', name: 'Copy', level: 3, term: 1 }));
  await check('Subjects', 'A doctor adds a subject (admin only)', 403, () => req('POST', '/courses', sara, { code: 'CS998', name: 'Nope', level: 1 }));
  await check('Subjects', 'Student sees only their own subjects', 200, async () => {
    const mine = (await req('GET', '/courses', mona)).data;
    return { status: mine.every((c) => c.level === 3 && c.term === 1) ? 200 : 500 };
  });
  await check('Subjects', 'Student opens a subject that is not theirs', 403, () => req('GET', '/courses/' + id('CS101') + '/lectures', mona));

  // ---------- Lectures and announcements ----------
  const pdfForm = () => { const f = file('test.pdf', 'application/pdf'); f.append('title', 'Test lecture'); return f; };
  await check('Lectures', 'Doctor uploads a PDF lecture in their subject', 201, () => req('POST', '/courses/' + cs301 + '/lectures', sara, undefined, pdfForm()));
  await check('Lectures', 'Doctor uploads to a subject that is not theirs', 403, () => req('POST', '/courses/' + cs302 + '/lectures', sara, undefined, pdfForm()));
  await check('Lectures', 'Upload an .exe file', 400, () => { const f = file('virus.exe', 'application/x-msdownload'); f.append('title', 'Bad file'); return req('POST', '/courses/' + cs301 + '/lectures', sara, undefined, f); });
  await check('Lectures', 'Upload a file bigger than 20 MB', 400, () => { const f = file('big.pdf', 'application/pdf', 21 * 1024 * 1024); f.append('title', 'Too big'); return req('POST', '/courses/' + cs301 + '/lectures', sara, undefined, f); });
  await check('Lectures', 'Lecture with no file and no link', 400, () => { const f = new FormData(); f.append('title', 'Empty'); return req('POST', '/courses/' + cs301 + '/lectures', sara, undefined, f); });
  const lectures = (await req('GET', '/courses/' + cs301 + '/lectures', mona)).data;
  const withFile = lectures.find((l) => l.fileId);
  await check('Lectures', 'Student downloads a lecture file', 200, () => req('GET', '/lectures/' + withFile._id + '/file', mona));
  await check('Announcements', 'Instructor posts an announcement', 201, () => req('POST', '/courses/' + cs301 + '/announcements', omar, { title: 'Test notice', body: 'Arabic and English: مرحبا' }));
  await check('Announcements', 'Student tries to post an announcement', 403, () => req('POST', '/courses/' + cs301 + '/announcements', mona, { title: 'Hack', body: 'x' }));

  // ---------- Assignments ----------
  const due = new Date(Date.now() + 86400000).toISOString();
  const aForm = new FormData(); aForm.append('title', 'Test sheet'); aForm.append('dueDate', due); aForm.append('maxMark', '10');
  const created = await req('POST', '/courses/' + cs301 + '/assignments', omar, undefined, aForm);
  await check('Assignments', 'Instructor gives an assignment', 201, async () => created);
  const aid = created.data._id;
  await check('Assignments', 'Student hands in a ZIP before the deadline', 201, () => req('POST', '/assignments/' + aid + '/submit', ali, undefined, file('answer.zip', 'application/zip')));
  const subs = (await req('GET', '/assignments/' + aid + '/submissions', omar)).data;
  const sub = subs.find((r) => r.submission).submission;
  await check('Assignments', 'Another student downloads Ali\'s file', 403, () => req('GET', '/submissions/' + sub._id + '/file', mona));
  await check('Assignments', 'Mark above the full mark (12 / 10)', 400, () => req('PUT', '/submissions/' + sub._id, omar, { mark: 12 }));
  await check('Assignments', 'Instructor gives mark 8 with feedback', 200, () => req('PUT', '/submissions/' + sub._id, omar, { mark: 8, feedback: 'Good' }));
  await check('Assignments', 'Student hands in again after marking', 400, () => req('POST', '/assignments/' + aid + '/submit', ali, undefined, file('again.zip', 'application/zip')));
  const late = new FormData(); late.append('title', 'Past sheet'); late.append('dueDate', new Date(Date.now() - 3600000).toISOString());
  const past = (await req('POST', '/courses/' + cs301 + '/assignments', sara, undefined, late)).data;
  await check('Assignments', 'Hand in after the deadline is marked late', 'late', async () => {
    const r = await req('POST', '/assignments/' + past._id + '/submit', mona, undefined, file('late.pdf', 'application/pdf'));
    return { status: r.data.message === 'Handed in late' ? 'late' : r.status };
  });

  // ---------- Attendance ----------
  const roster = (await req('GET', '/students', admin)).data.filter((s) => s.courses.includes(cs301)).map((s) => s._id);
  await check('Attendance', 'Instructor takes attendance', 201, () => req('POST', '/courses/' + cs301 + '/attendance', omar, { title: 'Test section', date: '2026-12-01', present: roster.slice(0, 3) }));
  await check('Attendance', 'Student takes attendance', 403, () => req('POST', '/courses/' + cs301 + '/attendance', mona, { title: 'x', date: '2026-12-01', present: [] }));
  await check('Attendance', 'Student sees only their own attendance', 200, async () => {
    const r = await req('GET', '/courses/' + cs301 + '/attendance', mona);
    return { status: r.data.students === undefined && typeof r.data.attended === 'number' ? 200 : 500 };
  });

  // ---------- Grades ----------
  const monaRec = students.find((s) => s.email === 'mona.hany@roster.edu')._id;
  await check('Grades', 'Instructor tries to change the final exam mark', 'kept', async () => {
    const before = (await req('GET', '/courses/' + cs301 + '/grades', sara)).data.rows.find((r) => r.student._id === monaRec);
    const r = await req('PUT', '/courses/' + cs301 + '/grades/' + monaRec, omar, { coursework: before.coursework, midterm: 0, final: 0 });
    return { status: r.data.final === before.final && r.data.midterm === before.midterm ? 'kept' : 'changed' };
  });
  await check('Grades', 'Final exam mark above 60', 400, () => req('PUT', '/courses/' + cs301 + '/grades/' + monaRec, sara, { coursework: 18, midterm: 17, final: 70 }));
  await check('Grades', 'Instructor publishes grades (doctor only)', 403, () => req('PUT', '/courses/' + cs301 + '/publish', omar, { published: true }));
  await check('Grades', 'Student cannot see an unpublished grade', 'hidden', async () => {
    const r = await req('GET', '/courses/' + id('CS304') + '/grades', mona);
    return { status: r.data.published === false && !r.data.grade ? 'hidden' : 'shown' };
  });
  await check('Grades', 'GPA = sum(points x credits) / credits', 'correct', async () => {
    const t = (await req('GET', '/grades/me', mona)).data;
    const credits = t.rows.reduce((s, r) => s + r.course.credits, 0);
    const gpa = Math.round((t.rows.reduce((s, r) => s + r.points * r.course.credits, 0) / credits) * 100) / 100;
    return { status: gpa === t.gpa ? 'correct' : 'wrong ' + gpa + ' vs ' + t.gpa };
  });
  await check('Grades', 'Failed subject (F) appears on the transcript', 'F', async () => {
    const aliRec = students.find((s) => s.email === 'ali.omar@roster.edu')._id;
    const t = (await req('GET', '/students/' + aliRec + '/transcript', sara)).data;
    return { status: t.rows.some((r) => r.letter === 'F' && !r.passed) ? 'F' : 'none' };
  });

  // ---------- Errors ----------
  await check('Errors', 'Unknown API address', 404, () => req('GET', '/does-not-exist', admin));
  await check('Errors', 'Badly formed id in the address', 400, () => req('GET', '/courses/not-an-id', admin));

  // ---------- Production readiness and security ----------
  const ROOT = B.replace('/api/v1', '');
  await check('Production', 'Health check answers', 200, () => fetch(ROOT + '/api/health'));
  await check('Production', 'Health check sees the database', 'connected', async () => {
    const health = await (await fetch(ROOT + '/api/health')).json();
    return { status: health.database };
  });
  await check('Production', 'Old address without /v1 is gone', 404, () => fetch(ROOT + '/api/courses'));
  await check('Security', 'API sends the rate limit header', 'limited', async () => {
    const r = await req('GET', '/courses', admin);
    return { status: r.headers.get('ratelimit-policy') ? 'limited' : 'no header' };
  });
  await check('Security', 'Another website gets no CORS permission', 'blocked', async () => {
    const r = await fetch(B + '/courses', { headers: { Origin: 'https://evil.example', Authorization: 'Bearer ' + admin } });
    return { status: r.headers.get('access-control-allow-origin') ? 'allowed' : 'blocked' };
  });
  await check('Security', 'Security headers are sent (helmet)', 'present', async () => {
    const r = await fetch(ROOT + '/');
    const ok = r.headers.get('content-security-policy') && r.headers.get('x-content-type-options') === 'nosniff';
    return { status: ok ? 'present' : 'missing' };
  });

  // Output
  const pass = results.filter((r) => r.pass).length;
  for (const r of results) console.log((r.pass ? 'PASS' : 'FAIL') + ' | ' + r.area + ' | ' + r.name + ' | expected ' + r.expected + ' got ' + r.status + (r.pass ? '' : ' | ' + r.note));
  console.log('\n' + pass + ' / ' + results.length + ' passed');
  if (pass !== results.length) process.exitCode = 1;
})().catch((e) => { console.error(e); process.exit(1); });
