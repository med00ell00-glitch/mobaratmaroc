'use strict';

// كيقرا إعلان مباراة (نص الصفحة + PDF الرسمي) بـ Gemini، وكيرجع مباراة بالشكل ديال jobs.json.
// النص كيتكتب من جديد بكلماتنا (بالدارجة)، ما كننسخوش نص الإعلان كيف هو.
// المفتاح: GEMINI_API_KEY (و GEMINI_MODEL اختياري) فـ Vercel.

const JobFormat = require('../public/job-format');

const MODEL = () => process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const REQUEST_TIMEOUT_MS = 50000;
const MAX_TEXT = 30000;

// نفس التصنيفات اللي فلوحة الإدارة
const CATEGORIES = [
  'الداخلية والجماعات الترابية',
  'القضائية',
  'الصحة والحماية الاجتماعية',
  'التربية الوطنية والتعليم',
  'الإدارات والمؤسسات العمومية',
  'المؤسسات والمقاولات العمومية',
  'أخرى'
];

const INSTRUCTION = `أنت محرر فموقع Mobaratmaroc.com (مباريات التوظيف العمومي فالمغرب).
غادي توصلك صفحة إعلان مباراة و/أو ملف PDF ديال الإعلان الرسمي.
خرج المعلومات بدقة، وكتب الملخص والتفاصيل بالدارجة المغربية الواضحة وبكلماتك أنت (ما تنسخش جمل الإعلان كيف هي).
القواعد:
- ما تخترع والو. إلا شي معلومة ما كايناش، خلي الخانة خاوية ("" أو [] أو 0).
- التواريخ بصيغة YYYY-MM-DD، والساعة HH:MM. deadline = آخر نهار لإيداع الترشيحات.
- إلا كانو عدة آجال مختلفة، deadline = أقرب واحد، وكتبهم كاملين فـ deadlineNote.
- title بالعربية، بهاد الشكل: "<الجهة>: مباراة لتوظيف <العدد> منصب <الدرجة/التخصص>".
- specialties: كل درجة أو تخصص مع عدد المناصب ديالو (count كنص، مثال "12").
- conditions: شروط الترشيح (السن، الشهادة، الجنسية...). documents: الوثائق المطلوبة. steps: كيفاش يترشح.
- summary: 2 حتى 4 جمل بالدارجة كتشرح المباراة.
- applyUrl: رابط الترشيح الرسمي إلا كان مكتوب فالإعلان (https)، وإلا "".
- category: اختار وحدة من اللائحة.`;

const SCHEMA = {
  type: 'OBJECT',
  properties: {
    isConcours: { type: 'BOOLEAN', description: 'true إلا كان هاد الإعلان مباراة أو إعلان توظيف' },
    title: { type: 'STRING' },
    org: { type: 'STRING' },
    ministry: { type: 'STRING' },
    category: { type: 'STRING', enum: CATEGORIES },
    city: { type: 'STRING' },
    positions: { type: 'INTEGER' },
    deadline: { type: 'STRING' },
    deadlineTime: { type: 'STRING' },
    deadlineNote: { type: 'STRING' },
    examDate: { type: 'STRING' },
    applyUrl: { type: 'STRING' },
    summary: { type: 'STRING' },
    specialties: {
      type: 'ARRAY',
      items: {
        type: 'OBJECT',
        properties: { name: { type: 'STRING' }, count: { type: 'STRING' } },
        required: ['name']
      }
    },
    conditions: { type: 'ARRAY', items: { type: 'STRING' } },
    documents: { type: 'ARRAY', items: { type: 'STRING' } },
    steps: { type: 'ARRAY', items: { type: 'STRING' } }
  },
  required: ['isConcours', 'title', 'org', 'category', 'summary']
};

function str(v, max) {
  const s = typeof v === 'string' ? v.replace(/\s+/g, ' ').trim() : '';
  return max ? s.slice(0, max) : s;
}

function strList(v, maxItems) {
  return (Array.isArray(v) ? v : []).map((x) => str(x, 600)).filter(Boolean).slice(0, maxItems || 30);
}

function httpsUrl(v) {
  const s = str(v, 500);
  return /^https:\/\/[^\s<>"']+$/i.test(s) ? s : '';
}

function todayIso(now) {
  return new Date(now || Date.now()).toISOString().slice(0, 10);
}

function makeId(now) {
  const stamp = todayIso(now).replace(/-/g, '');
  return 'job-' + stamp + '-' + Math.random().toString(36).slice(2, 6).padEnd(4, '0');
}

function section(title, items) {
  return items.length ? title + '\n' + items.map((x) => '- ' + x).join('\n') : '';
}

// التفاصيل بنفس القالب ديال لوحة الإدارة
function buildDetails(x, job) {
  const dates = [];
  const dl = JobFormat.formatDeadline(job);
  if (dl) dates.push('آخر أجل لإيداع الترشيحات: ' + dl + '.');
  if (x.examDate) dates.push('تاريخ المباراة: ' + x.examDate + '.');
  return [
    x.summary ? '📌 ملخص\n' + x.summary : '',
    section('📅 التواريخ المهمة', dates),
    section('✅ الشروط', x.conditions),
    section('📁 الوثائق المطلوبة', x.documents),
    section('📍 كيفية الترشيح', x.steps),
    '⚠️ المرجع الرسمي هو الإعلان المنشور على الموقع الرسمي للجهة المنظمة. تأكد منه قبل الترشح.'
  ].filter(Boolean).join('\n\n');
}

// النتيجة ديال Gemini ➜ مباراة بالشكل الموحد
// meta: { sourceUrl, pdfUrl, source, now }
function toJob(raw, meta) {
  const m = meta || {};
  const x = {
    title: str(raw && raw.title, 250),
    org: str(raw && raw.org, 200),
    ministry: str(raw && raw.ministry, 200),
    category: CATEGORIES.indexOf(raw && raw.category) !== -1 ? raw.category : 'أخرى',
    city: str(raw && raw.city, 120),
    deadline: JobFormat.isValidIso(str(raw && raw.deadline)) ? str(raw.deadline) : '',
    deadlineTime: /^([01]\d|2[0-3]):[0-5]\d$/.test(str(raw && raw.deadlineTime)) ? str(raw.deadlineTime) : '',
    deadlineNote: str(raw && raw.deadlineNote, 300),
    examDate: str(raw && raw.examDate, 120),
    summary: str(raw && raw.summary, 1500),
    conditions: strList(raw && raw.conditions),
    documents: strList(raw && raw.documents),
    steps: strList(raw && raw.steps)
  };
  const positions = raw && Number.isInteger(raw.positions) && raw.positions > 0 && raw.positions < 100000 ? raw.positions : 0;
  const specialties = (Array.isArray(raw && raw.specialties) ? raw.specialties : [])
    .map((s) => {
      const name = str(s && s.name, 300);
      if (!name) return null;
      const count = str(s && s.count, 20);
      return count ? { name, count } : name;
    })
    .filter(Boolean)
    .slice(0, 60);

  const sourceUrl = httpsUrl(m.sourceUrl);
  const pdfUrl = httpsUrl(m.pdfUrl);
  const job = {
    id: makeId(m.now),
    title: x.title || (x.org ? x.org + ': إعلان عن مباراة للتوظيف' : 'إعلان عن مباراة للتوظيف'),
    org: x.org,
    ministry: x.ministry,
    category: x.category,
    city: x.city,
    positions: positions || undefined,
    date: todayIso(m.now),
    updatedAt: new Date(m.now || Date.now()).toISOString(),
    deadline: x.deadline,
    deadlineTime: x.deadline ? x.deadlineTime : '',
    deadlineNote: x.deadlineNote,
    examDate: x.examDate,
    applyUrl: httpsUrl(raw && raw.applyUrl) || sourceUrl,
    specialties,
    pdfs: pdfUrl ? [{ label: 'الإعلان الرسمي (PDF)', url: pdfUrl }] : []
  };
  job.details = buildDetails(x, job);
  if (sourceUrl) job.sourceUrl = sourceUrl;
  if (m.source) job.source = m.source;

  Object.keys(job).forEach((k) => {
    const v = job[k];
    if (v === '' || v === undefined || (Array.isArray(v) && !v.length)) delete job[k];
  });
  return JobFormat.normalizeJob(job);
}

// input: { text, pdfBase64, sourceUrl }
// النتيجة: { ok, raw?, error?, status? }
async function extract(input, fetchImpl) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) return { ok: false, status: 500, error: 'GEMINI_API_KEY ناقص فـ Vercel.' };
  const doFetch = fetchImpl || fetch;

  const parts = [];
  if (input.pdfBase64) parts.push({ inline_data: { mime_type: 'application/pdf', data: input.pdfBase64 } });
  const text = String(input.text || '').slice(0, MAX_TEXT);
  parts.push({
    text: 'تاريخ اليوم: ' + todayIso() + '\n' +
      (input.sourceUrl ? 'رابط الإعلان: ' + input.sourceUrl + '\n' : '') +
      (text ? '\nنص صفحة الإعلان:\n' + text : '\n(ما كاينش نص، غير PDF)')
  });

  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' + encodeURIComponent(MODEL()) + ':generateContent';
  let response;
  let data = {};
  try {
    response = await doFetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-goog-api-key': apiKey },
      body: JSON.stringify({
        system_instruction: { parts: [{ text: INSTRUCTION }] },
        contents: [{ role: 'user', parts }],
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 8192,
          responseMimeType: 'application/json',
          responseSchema: SCHEMA
        }
      }),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    });
    data = await response.json().catch(() => ({}));
  } catch (err) {
    console.error('Gemini network error:', err && err.name);
    return { ok: false, status: 503, error: 'Gemini ما جاوبش. عاود من بعد شوية.' };
  }
  if (!response.ok) {
    console.error('Gemini error', response.status, data && data.error && data.error.message);
    return { ok: false, status: 503, error: 'Gemini رفض الطلب (' + response.status + ').' };
  }
  const partsOut = (data.candidates && data.candidates[0] && data.candidates[0].content &&
    data.candidates[0].content.parts) || [];
  const out = partsOut.filter((p) => p && typeof p.text === 'string' && !p.thought).map((p) => p.text).join('');
  try {
    return { ok: true, raw: JSON.parse(out) };
  } catch (e) {
    return { ok: false, status: 502, error: 'Gemini رجع جواب ما مفهومش. عاود.' };
  }
}

module.exports = { extract, toJob, buildDetails, CATEGORIES };
