// tests/demo-data.js - fills a NEW, EMPTY database with realistic demo data through the real API:
// doctors, instructors, students, lectures, announcements, assignments, attendance and grades.
//
//   1. Start the server on an empty database (no MONGO_URI in .env starts a demo database):  npm start
//   2. In a second terminal:                                                                 npm run demo-data
//
// Every demo account has the password demo1234 (the admin: admin@roster.edu / admin123).
// Never run this against the real database: it adds sample people.
const B = (process.env.ROSTER_URL || 'http://localhost:3000') + '/api/v1';

async function call(method, path, token, body) {
  const res = await fetch(B + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(token ? { Authorization: 'Bearer ' + token } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  const data = await res.json();
  if (!res.ok) throw new Error(method + ' ' + path + ': ' + data.message);
  return data;
}
async function upload(path, token, fields, file) {
  const form = new FormData();
  for (const [k, v] of Object.entries(fields)) form.append(k, v);
  if (file) form.append('file', new Blob([file.content], { type: file.type }), file.name);
  const res = await fetch(B + path, { method: 'POST', headers: { Authorization: 'Bearer ' + token }, body: form });
  const data = await res.json();
  if (!res.ok) throw new Error('UPLOAD ' + path + ': ' + data.message);
  return data;
}
const login = async (email, password) => (await call('POST', '/auth/login', null, { email, password })).token;
const daysFromNow = (d, h = 23, m = 59) => {
  const t = new Date();
  t.setDate(t.getDate() + d);
  t.setHours(h, m, 0, 0);
  return t.toISOString();
};
const pdf = (name, text) => ({ name, type: 'application/pdf', content: '%PDF-1.4\n% ' + text + '\n' + 'x'.repeat(180000) });
const pptx = (name) => ({ name, type: 'application/vnd.openxmlformats-officedocument.presentationml.presentation', content: 'PK' + 'y'.repeat(2400000) });
const zip = (name) => ({ name, type: 'application/zip', content: 'PK' + 'z'.repeat(64000) });

(async () => {
  const admin = await login('admin@roster.edu', 'admin123');
  const courses = await call('GET', '/courses', admin);
  const id = (code) => courses.find((c) => c.code === code)._id;

  // ---------- Staff ----------
  const staff = [
    ['Dr. Sara Ahmed', 'sara.ahmed@roster.edu', 'doctor', ['CS301', 'CS211', 'CS304']],
    ['Dr. Khaled Mansour', 'khaled.mansour@roster.edu', 'doctor', ['CS302', 'CS303', 'CS305', 'CS306']],
    ['Eng. Omar Nabil', 'omar.nabil@roster.edu', 'instructor', ['CS301', 'CS302']],
    ['Eng. Nour Adel', 'nour.adel@roster.edu', 'instructor', ['CS211', 'CS304']],
  ];
  for (const [name, email, role, codes] of staff) {
    await call('POST', '/users', admin, { name, email, password: 'demo1234', role, courses: codes.map(id) });
  }

  // ---------- Students who sign up ----------
  const signups = [
    ['Mona Hany', 'mona.hany@roster.edu', 3],
    ['Ali Omar', 'ali.omar@roster.edu', 3],
    ['Youssef Samir', 'youssef.samir@roster.edu', 2],
    ['Laila Fathy', 'laila.fathy@roster.edu', 1], // stays waiting for approval
    ['Hassan Tarek', 'hassan.tarek@roster.edu', 2], // stays waiting for approval
  ];
  for (const [name, email, level] of signups) {
    await call('POST', '/auth/register', null, { name, email, password: 'demo1234', level });
  }
  let users = await call('GET', '/users', admin);
  for (const email of ['mona.hany@roster.edu', 'ali.omar@roster.edu', 'youssef.samir@roster.edu']) {
    await call('PUT', '/users/' + users.find((u) => u.email === email)._id + '/approve', admin);
  }
  let students = await call('GET', '/students', admin);
  const rec = (email) => students.find((s) => s.email === email)._id;
  const y3t1 = courses.filter((c) => c.level === 3 && c.term === 1).map((c) => c._id);

  // ---------- History: Mona and Ali took Year 2 subjects last year (published grades) ----------
  const history = {
    'mona.hany@roster.edu': { CS201: [18, 17, 55], CS202: [19, 18, 54], CS203: [16, 15, 48], CS204: [20, 19, 57], CS211: [17, 16, 51], CS212: [18, 17, 52] },
    'ali.omar@roster.edu': { CS201: [14, 12, 40], CS202: [15, 13, 42], CS203: [13, 12, 38], CS204: [16, 14, 44], CS211: [9, 8, 30], CS212: [14, 13, 41] },
  };
  for (const [email, subjects] of Object.entries(history)) {
    await call('PUT', '/students/' + rec(email) + '/courses', admin, { courses: Object.keys(subjects).map(id) });
    for (const [code, [cw, mid, fin]] of Object.entries(subjects)) {
      await call('PUT', '/courses/' + id(code) + '/grades/' + rec(email), admin, { coursework: cw, midterm: mid, final: fin });
    }
  }
  for (const code of ['CS201', 'CS202', 'CS203', 'CS204', 'CS211', 'CS212']) {
    await call('PUT', '/courses/' + id(code) + '/publish', admin, { published: true });
  }
  // This year: Year 3 first term; Ali also takes CS211 again (failed last year)
  await call('PUT', '/students/' + rec('mona.hany@roster.edu') + '/courses', admin, { courses: y3t1 });
  await call('PUT', '/students/' + rec('ali.omar@roster.edu') + '/courses', admin, { courses: [...y3t1, id('CS211')] });
  await call('PUT', '/students/' + rec('youssef.samir@roster.edu') + '/courses', admin, {
    courses: courses.filter((c) => c.level === 2 && c.term === 1).map((c) => c._id),
  });
  // CS211 stays published: a subject keeps one grade per student, so hiding it now would also
  // hide last year's results (Ali's F, Mona's B) from their transcripts. Ali's F stays on his
  // transcript until his new marks replace it.

  // ---------- CS301 Computer Networks: the showcase subject ----------
  const sara = await login('sara.ahmed@roster.edu', 'demo1234');
  const omar = await login('omar.nabil@roster.edu', 'demo1234');
  const cs301 = id('CS301');

  await upload('/courses/' + cs301 + '/lectures', sara, { title: 'Lecture 1: What is a computer network?', description: 'Read chapter 1 of the textbook before the section.' }, pdf('Lecture 1 - Introduction.pdf', 'intro'));
  await upload('/courses/' + cs301 + '/lectures', sara, { title: 'Lecture 2: The OSI and TCP/IP models' }, pptx('Lecture 2 - OSI and TCP-IP.pptx'));
  await upload('/courses/' + cs301 + '/lectures', omar, { title: 'Section 1: Subnetting step by step', description: 'Solve the examples at home, we will check them next week.' }, pdf('Section 1 - Subnetting.pdf', 'sec1'));
  await upload('/courses/' + cs301 + '/lectures', sara, { title: 'Lecture 3: IP addressing (recorded)', link: 'https://www.youtube.com/watch?v=roster-demo' });
  await upload('/courses/' + cs301 + '/lectures', sara, { title: 'Lecture 4: Routing basics' }, pdf('Lecture 4 - Routing.pdf', 'routing'));

  await call('POST', '/courses/' + cs301 + '/announcements', sara, { title: 'Welcome to Computer Networks', body: 'Lectures are on Sunday at 10:00 in Hall 3. Sections start next week.' });
  await call('POST', '/courses/' + cs301 + '/announcements', omar, { title: 'Section groups', body: 'Group A: Monday 12:00 in Lab 2.\nGroup B: Tuesday 10:00 in Lab 2.' });
  await call('POST', '/courses/' + cs301 + '/announcements', sara, { title: 'Quiz next week', body: 'الكويز يوم الأحد القادم في أول المحاضرة، من المحاضرة 1 إلى 3.\nBring your student ID.' });

  const sheet = await upload('/courses/' + cs301 + '/assignments', omar, { title: 'Sheet 1: Subnetting', instructions: 'Solve all five questions and hand in one PDF or ZIP file.', dueDate: daysFromNow(5), maxMark: 10 }, pdf('Sheet 1 - Subnetting.pdf', 'sheet1'));
  const report = await upload('/courses/' + cs301 + '/assignments', sara, { title: 'Report: Compare the OSI and TCP/IP models', instructions: 'Two pages at most. Use your own words.', dueDate: daysFromNow(-2, 23, 59), maxMark: 5 });
  await upload('/courses/' + cs301 + '/assignments', sara, { title: 'Mini project: Design a campus network', instructions: 'Teams of three. Hand in the design as a ZIP with a short report.', dueDate: daysFromNow(14), maxMark: 20 });

  // Students hand in work
  const mona = await login('mona.hany@roster.edu', 'demo1234');
  const ali = await login('ali.omar@roster.edu', 'demo1234');
  await upload('/assignments/' + report._id + '/submit', ali, {}, pdf('Ali Omar - Report.pdf', 'ali'));
  await upload('/assignments/' + sheet._id + '/submit', mona, {}, zip('Mona Hany - Sheet 1.zip'));
  await upload('/assignments/' + sheet._id + '/submit', ali, {}, zip('Ali Omar - Sheet 1.zip'));

  // Mark Mona's sheet and Ali's (late) report
  const sheetSubs = await call('GET', '/assignments/' + sheet._id + '/submissions', omar);
  const monaSheet = sheetSubs.find((r) => r.student.name === 'Mona Hany').submission;
  await call('PUT', '/submissions/' + monaSheet._id, omar, { mark: 9, feedback: 'Very good. Check the broadcast address in question 4.' });
  const reportSubs = await call('GET', '/assignments/' + report._id + '/submissions', sara);
  const aliReport = reportSubs.find((r) => r.student.name === 'Ali Omar').submission;
  await call('PUT', '/submissions/' + aliReport._id, sara, { mark: 4, feedback: 'Good comparison, but it was handed in late.' });

  // Attendance: four sessions
  students = await call('GET', '/students', admin);
  const roster = students.filter((s) => s.courses.includes(cs301)).map((s) => s._id);
  const pick = (n) => roster.filter((_, i) => (i + n) % 4 !== 0);
  await call('POST', '/courses/' + cs301 + '/attendance', sara, { title: 'Lecture 1', date: daysFromNow(-21).slice(0, 10), present: roster });
  await call('POST', '/courses/' + cs301 + '/attendance', omar, { title: 'Section 1', date: daysFromNow(-19).slice(0, 10), present: pick(1) });
  await call('POST', '/courses/' + cs301 + '/attendance', sara, { title: 'Lecture 2', date: daysFromNow(-14).slice(0, 10), present: pick(2) });
  await call('POST', '/courses/' + cs301 + '/attendance', sara, { title: 'Lecture 3', date: daysFromNow(-7).slice(0, 10), present: pick(3) });

  // Grades for CS301: coursework + midterm for everyone, final not yet for some
  const marks = [[18, 17, 52], [16, 15, 47], [19, 18, 56], [12, 11, 38], [17, 14, 49], [15, 16, 45], [20, 19, 58]];
  let k = 0;
  for (const sid of roster) {
    const [cw, mid, fin] = marks[k++ % marks.length];
    await call('PUT', '/courses/' + cs301 + '/grades/' + sid, sara, { coursework: cw, midterm: mid, final: fin });
  }
  await call('PUT', '/courses/' + cs301 + '/publish', sara, { published: true });

  // A little content in other subjects so the cards look alive
  const khaled = await login('khaled.mansour@roster.edu', 'demo1234');
  await upload('/courses/' + id('CS302') + '/lectures', khaled, { title: 'Lecture 1: The software life cycle' }, pdf('SE Lecture 1.pdf', 'se1'));
  await upload('/courses/' + id('CS302') + '/lectures', khaled, { title: 'Lecture 2: Requirements' }, pdf('SE Lecture 2.pdf', 'se2'));
  await call('POST', '/courses/' + id('CS302') + '/announcements', khaled, { title: 'Project teams', body: 'Send your team names (4 students) before Thursday.' });
  await upload('/courses/' + id('CS304') + '/lectures', sara, { title: 'Lecture 1: What is AI?' }, pdf('AI Lecture 1.pdf', 'ai1'));
  const nour = await login('nour.adel@roster.edu', 'demo1234');
  await upload('/courses/' + id('CS211') + '/lectures', nour, { title: 'Section 1: Big-O practice' }, pdf('Algorithms Section 1.pdf', 'algo'));
  await upload('/courses/' + id('CS211') + '/assignments', nour, { title: 'Sheet 1: Sorting', dueDate: daysFromNow(3), maxMark: 10 });

  console.log('Demo data ready:', JSON.stringify({ cs301, sheet: sheet._id }));
})().catch((e) => {
  console.error(e);
  process.exit(1);
});
