'use strict';

// الاستيراد التلقائي: Gemini ➜ مباراة، الروبو ➜ مسودة فـ jobs.json، والمسودات ما كتبانش للزوار
const test = require('node:test');
const assert = require('node:assert/strict');
const extractor = require('../api/_extract');
const importHandler = require('../api/import');
const seo = require('../seo');
const robot = require('../robot/robot');

const RAW = {
  isConcours: true,
  title: 'وزارة الصحة: مباراة لتوظيف 20 منصب ممرض',
  org: 'وزارة الصحة والحماية الاجتماعية',
  ministry: '',
  category: 'الصحة والحماية الاجتماعية',
  city: 'الرباط',
  positions: 20,
  deadline: '2027-01-15',
  deadlineTime: '16:30',
  deadlineNote: '',
  examDate: '',
  applyUrl: 'javascript:alert(1)',
  summary: 'الوزارة فتحات مباراة لتوظيف ممرضين.',
  specialties: [{ name: 'ممرض متعدد الاختصاصات', count: '20' }, { name: '' }],
  conditions: ['الجنسية المغربية.', 'السن من 18 حتى 45 سنة.'],
  documents: ['نسخة من البطاقة الوطنية.'],
  steps: []
};

test('toJob builds a clean job in the canonical format', () => {
  const job = extractor.toJob(RAW, {
    sourceUrl: 'https://www.emploi-public.ma/ar/concours/details/11111111-2222-3333-4444-555555555555',
    pdfUrl: 'https://www.emploi-public.ma/files/annonce.pdf',
    source: 'robot',
    now: Date.parse('2026-12-14T10:00:00Z')
  });
  assert.match(job.id, /^job-20261214-[a-z0-9]{4}$/);
  assert.equal(job.date, '2026-12-14');
  assert.equal(job.org, RAW.org);
  assert.equal(job.positions, 20);
  assert.equal(job.deadline, '2027-01-15');
  assert.equal(job.deadlineTime, '16:30');
  // رابط غالط من Gemini ➜ كنرجعو للرابط الرسمي ديال الإعلان
  assert.equal(job.applyUrl, 'https://www.emploi-public.ma/ar/concours/details/11111111-2222-3333-4444-555555555555');
  assert.deepEqual(job.pdfs, [{ label: 'الإعلان الرسمي (PDF)', url: 'https://www.emploi-public.ma/files/annonce.pdf' }]);
  assert.deepEqual(job.specialties, [{ name: 'ممرض متعدد الاختصاصات', count: '20' }]);
  assert.match(job.details, /✅ الشروط\n- الجنسية المغربية\./);
  assert.match(job.details, /📁 الوثائق المطلوبة/);
  assert.doesNotMatch(job.details, /📍 كيفية الترشيح/); // steps خاوية
  assert.equal(job.source, 'robot');
  assert.ok(!('ministry' in job));
});

test('toJob drops bad dates and unknown categories', () => {
  const job = extractor.toJob(Object.assign({}, RAW, { deadline: '15/01/2027', category: 'xxx', positions: -3 }), {});
  assert.ok(!('deadline' in job));
  assert.ok(!('deadlineTime' in job));
  assert.ok(!('positions' in job));
  assert.equal(job.category, 'أخرى');
});

test('only public https URLs are fetched by the server', () => {
  assert.equal(importHandler.isPublicHttpsUrl('https://www.sante.gov.ma/a.pdf'), true);
  assert.equal(importHandler.isPublicHttpsUrl('http://www.sante.gov.ma/a.pdf'), false);
  assert.equal(importHandler.isPublicHttpsUrl('https://localhost/a.pdf'), false);
  assert.equal(importHandler.isPublicHttpsUrl('https://127.0.0.1/a.pdf'), false);
  assert.equal(importHandler.isPublicHttpsUrl('https://169.254.169.254/latest'), false);
  assert.equal(importHandler.isPublicHttpsUrl('https://example.com:8443/x'), false);
});

test('drafts are hidden from the public site', () => {
  const list = seo.publicJobs([
    { id: 'a', title: 'A' },
    { id: 'b', title: 'B', draft: true },
    { id: 'c', title: 'C', draft: false }
  ]);
  assert.deepEqual(list.map((j) => j.id), ['a', 'c']);
});

test('robot finds concours links and PDFs in a page', () => {
  const html = '<a href="/ar/concours/details/AAAAAAAA-1111-2222-3333-444444444444">x</a>' +
    '<a href="https://www.emploi-public.ma/fr/concours/details/aaaaaaaa-1111-2222-3333-444444444444">dup</a>' +
    '<a href="/fr/concours/details/bbbbbbbb-1111-2222-3333-444444444444">y</a>' +
    '<a href="/uploads/avis.pdf">pdf</a><a href="/contact">c</a>';
  const links = robot.detailLinks(html);
  assert.deepEqual(links.map((l) => l.id), ['aaaaaaaa-1111-2222-3333-444444444444', 'bbbbbbbb-1111-2222-3333-444444444444']);
  assert.deepEqual(robot.pdfLinks(html, 'https://www.emploi-public.ma/ar/x'), ['https://www.emploi-public.ma/uploads/avis.pdf']);
  assert.equal(robot.htmlToText('<script>x()</script><p>مرحبا&nbsp;بكم</p><p>B</p>'), 'مرحبا بكم\nB');
});

/* ---------- الروبو كيزيد مسودة (GitHub و Gemini مزيفين) ---------- */

function fakeRes() {
  return {
    statusCode: 200,
    headers: {},
    body: undefined,
    setHeader(k, v) { this.headers[k.toLowerCase()] = v; },
    status(c) { this.statusCode = c; return this; },
    json(b) { this.body = b; return this; }
  };
}

function jsonResponse(obj, status) {
  return new Response(JSON.stringify(obj), { status: status || 200, headers: { 'Content-Type': 'application/json' } });
}

test('robot "add" creates a draft once, then skips the same announcement', async (t) => {
  const env = {
    ADMIN_PASSWORD: 'pw-test', GITHUB_TOKEN: 't', GITHUB_OWNER: 'o', GITHUB_REPO: 'r',
    GEMINI_API_KEY: 'g', IMPORT_ROBOT_KEY: 'k'.repeat(30), IMPORT_MODE: '', ADMIN_TOTP_SECRET: ''
  };
  const saved = {};
  Object.keys(env).forEach((k) => { saved[k] = process.env[k]; process.env[k] = env[k]; });
  const realFetch = global.fetch;

  let jobsText = JSON.stringify([{ id: 'job-old', title: 'قديمة' }]);
  let committed = null;
  let geminiCalls = 0;
  global.fetch = async (url, opts) => {
    const u = String(url);
    const method = (opts && opts.method) || 'GET';
    if (u.includes('generativelanguage.googleapis.com')) {
      geminiCalls++;
      return jsonResponse({ candidates: [{ content: { parts: [{ text: JSON.stringify(RAW) }] } }] });
    }
    if (u.includes('/contents/jobs.json')) {
      return jsonResponse({ sha: 'a'.repeat(40), encoding: 'base64', content: Buffer.from(jobsText).toString('base64') });
    }
    if (u.includes('/git/ref/')) return jsonResponse({ object: { sha: 'p'.repeat(40) } });
    if (u.includes('/git/commits/') && method === 'GET') return jsonResponse({ tree: { sha: 't'.repeat(40) } });
    if (u.endsWith('/git/trees')) {
      const body = JSON.parse(opts.body);
      committed = body.tree[0].content;
      return jsonResponse({ sha: 'n'.repeat(40), tree: [{ path: 'jobs.json', sha: 'b'.repeat(40) }] });
    }
    if (u.endsWith('/git/commits')) return jsonResponse({ sha: 'c'.repeat(40), html_url: 'https://github.com/x' });
    if (u.includes('/git/refs/')) return jsonResponse({});
    if (u.endsWith('.pdf')) return new Response('nope', { status: 403 });
    throw new Error('unexpected fetch ' + u);
  };
  t.after(() => {
    global.fetch = realFetch;
    Object.keys(saved).forEach((k) => { if (saved[k] === undefined) delete process.env[k]; else process.env[k] = saved[k]; });
  });

  const sourceUrl = 'https://www.emploi-public.ma/ar/concours/details/11111111-2222-3333-4444-555555555555';
  const req = () => ({
    method: 'POST',
    headers: { 'x-robot-key': env.IMPORT_ROBOT_KEY, 'x-forwarded-for': '10.0.0.9' },
    body: { action: 'add', sourceUrl, text: 'إعلان عن مباراة...', pdfUrl: 'https://www.emploi-public.ma/files/a.pdf' }
  });

  const res = fakeRes();
  await importHandler(req(), res);
  assert.equal(res.statusCode, 200, JSON.stringify(res.body));
  assert.equal(res.body.added, true);
  assert.equal(res.body.draft, true);
  const jobs = JSON.parse(committed);
  assert.equal(jobs.length, 2);
  assert.equal(jobs[0].draft, true);
  assert.equal(jobs[0].sourceUrl, sourceUrl);
  assert.equal(jobs[1].id, 'job-old');

  // المرة الجاية: نفس الإعلان ما يتزادش، وما كنخسروش Gemini
  jobsText = committed;
  const res2 = fakeRes();
  await importHandler(req(), res2);
  assert.equal(res2.body.skipped, 'exists');
  assert.equal(geminiCalls, 1);

  // مفتاح غالط ➜ 401
  const bad = req();
  bad.headers['x-robot-key'] = 'wrong';
  const res3 = fakeRes();
  await importHandler(bad, res3);
  assert.equal(res3.statusCode, 401);
});
