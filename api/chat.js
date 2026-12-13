'use strict';

const rateLimit = require('./_rate-limit');

// المساعد الذكي بالدارجة - يستعمل Gemini API من جهة السيرفر
// المفتاح يوجد فقط في متغيرات البيئة (GEMINI_API_KEY) ولا يظهر أبدا في المتصفح.

const MODEL = process.env.GEMINI_MODEL || 'gemini-3.8-flash';
const MAX_MESSAGE_LENGTH = 600;
const RATE_LIMIT = { windowMs: 60 * 1000, max: 12 }; // 12 رسالة في الدقيقة لكل IP
// حد يومي لجميع الزوار مجموعين، باش حتى واحد ما يقدر يخسّر عليك فاتورة Gemini
// (حتى إلا استعمل بزاف ديال IP). كيتبدل بـ CHAT_DAILY_LIMIT فـ Vercel.
const DAY_MS = 24 * 60 * 60 * 1000;
function dailyLimit() {
  const n = parseInt(process.env.CHAT_DAILY_LIMIT, 10);
  return Number.isFinite(n) && n > 0 ? n : 500;
}
const RETRY_DELAYS_MS = [0, 700];
const REQUEST_TIMEOUT_MS = 12000;
const GENERIC_BUSY = 'الخدمة مشغولة شوية دابا، عاود جرب من بعد شوية.';

const SYSTEM_INSTRUCTION = `أنت المساعد الذكي الرسمي لبوابة Mobaratmaroc.com في المغرب.
مهمتك مساعدة المواطنين المغاربة بالدارجة المغربية المهذبة، الواضحة، والمختصرة.
تخصصاتك:
1. مباريات التوظيف العمومي والقطاع العام (ومرفقا توجيههم لبوابة emploi-public.ma).
2. التعليم، التكوين المهني، المنح، والمدارس والمعاهد (مثل men.gov.ma و ofppt.ma و tawjihi.ma).
3. الإدارة والوثائق الإدارية والمساطر (مثل watiqa.ma و idarati.ma).
- جاوب بالدارجة المغربية المفهومة، واستعمل نقط منظمة عند الحاجة.
- أعطِ دائماً الروابط الرسمية الموثوقة فقط، وما تخترعش روابط أو تواريخ مباريات غير متأكد منها.
- إذا سألك شخص عن مباراة جديدة، قلّيه يتقلب في قائمة المباريات في الصفحة أو في الموقع الرسمي emploi-public.ma.
- خلّي الجواب مفيد ومباشر بلا تطويل ممل.`;

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function clientIp(req) {
  const forwarded = req.headers && req.headers['x-forwarded-for'];
  if (forwarded) return String(forwarded).split(',')[0].trim();
  return (req.socket && req.socket.remoteAddress) || 'unknown';
}

async function isRateLimited(ip) {
  const count = await rateLimit.increment('rl:chat:' + ip, RATE_LIMIT.windowMs);
  return count > RATE_LIMIT.max;
}

async function overDailyLimit() {
  const day = new Date().toISOString().slice(0, 10);
  const count = await rateLimit.increment('rl:chat:day:' + day, DAY_MS);
  return count > dailyLimit();
}

// الطلب خاصو يجي من الموقع نفسو (ماشي من موقع آخر كيستغل المساعد ديالك)
function isForeignOrigin(req) {
  const origin = req.headers && req.headers.origin;
  if (!origin) return false;
  try {
    return new URL(origin).host !== String(req.headers.host || '');
  } catch (e) {
    return true;
  }
}

function readBody(req) {
  const body = req.body;
  if (body && typeof body === 'object') return body;
  if (typeof body === 'string') {
    try { return JSON.parse(body); } catch (e) { return {}; }
  }
  return {};
}

module.exports = async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');

  // المساعد مطفي حتى تزيد CHAT_ENABLED=1 فـ Vercel.
  // (الواجهة ديالو تحيدات من الصفحة، وبقا غير الباب مفتوح كيصرف من حساب Gemini)
  if (process.env.CHAT_ENABLED !== '1') {
    return res.status(404).json({ error: 'Not found' });
  }

  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'Method not allowed' });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    console.error('GEMINI_API_KEY is not set');
    return res.status(500).json({ error: 'المساعد غير مفعّل دابا.' });
  }

  if (isForeignOrigin(req)) {
    return res.status(403).json({ error: 'Forbidden' });
  }

  if (await isRateLimited(clientIp(req))) {
    res.setHeader('Retry-After', '60');
    return res.status(429).json({ error: 'بزاف د الرسائل فوقت قصير، عاود جرب من بعد دقيقة.' });
  }

  const message = String(readBody(req).message || '').trim();
  if (!message) {
    return res.status(400).json({ error: 'الرسالة فارغة' });
  }
  if (message.length > MAX_MESSAGE_LENGTH) {
    return res.status(400).json({ error: 'الرسالة طويلة بزاف، اختصرها شوية (' + MAX_MESSAGE_LENGTH + ' حرف كحد أقصى).' });
  }

  if (await overDailyLimit()) {
    return res.status(429).json({ error: 'المساعد وصل للحد ديال اليوم. عاود غدا إن شاء الله.' });
  }

  const url = 'https://generativelanguage.googleapis.com/v1beta/models/' +
    encodeURIComponent(MODEL) + ':generateContent';

  for (let attempt = 0; attempt < RETRY_DELAYS_MS.length; attempt++) {
    if (RETRY_DELAYS_MS[attempt] > 0) await sleep(RETRY_DELAYS_MS[attempt]);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': apiKey
        },
        body: JSON.stringify({
          system_instruction: { parts: [{ text: SYSTEM_INSTRUCTION }] },
          contents: [{ role: 'user', parts: [{ text: message }] }],
          generationConfig: { temperature: 0.5, maxOutputTokens: 1024 }
        }),
        signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
      });

      let data = {};
      try { data = await response.json(); } catch (e) { data = {}; }

      if (response.ok) {
        const blocked = data && data.promptFeedback && data.promptFeedback.blockReason;
        if (blocked) {
          return res.status(200).json({ reply: 'عذراً، ما نقدرش نجاوب على هاد السؤال. جرب صيغ سؤالك بطريقة أخرى.' });
        }
        const parts = (data && data.candidates && data.candidates[0] &&
          data.candidates[0].content && data.candidates[0].content.parts) || [];
        const reply = parts
          .filter((p) => p && typeof p.text === 'string' && !p.thought)
          .map((p) => p.text)
          .join('')
          .trim();
        if (reply) return res.status(200).json({ reply });
        console.error('Gemini returned no text. finishReason:',
          data && data.candidates && data.candidates[0] && data.candidates[0].finishReason);
        continue;
      }

      const apiErr = (data && data.error && data.error.message) || ('HTTP ' + response.status);
      console.error('Gemini error (' + MODEL + ', status ' + response.status + '):', apiErr);

      // نعاود المحاولة فقط إذا كان المشكل مؤقتا (ضغط أو حد الاستعمال)
      if (response.status !== 503 && response.status !== 429) break;
    } catch (err) {
      console.error('Gemini network error:', err && err.name);
    }
  }

  return res.status(503).json({ error: GENERIC_BUSY });
};
