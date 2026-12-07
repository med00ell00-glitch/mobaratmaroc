const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function parseBody(body) {
  if (!body) return {};
  if (typeof body === 'string') {
    try {
      return JSON.parse(body);
    } catch {
      return {};
    }
  }
  return typeof body === 'object' ? body : {};
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    res.setHeader('Allow', 'POST');
    return res.status(405).json({ error: 'الطريقة غير مسموحة. استعمل POST.' });
  }

  const parsedBody = parseBody(req.body);
  const rawMessage = parsedBody.message;

  if (!rawMessage || typeof rawMessage !== 'string' || !rawMessage.trim()) {
    return res.status(400).json({ error: 'الرسالة فارغة.' });
  }

  const message = rawMessage.trim().slice(0, 2000);
  const apiKey = process.env.GEMINI_API_KEY;

  if (!apiKey) {
    console.error('Missing GEMINI_API_KEY environment variable');
    return res.status(500).json({ error: 'مفتاح API غير مضبوط في إعدادات الخادم.' });
  }

  const systemInstruction = `أنت المساعد الذكي الرسمي لبوابة Wadifaty.ma في المغرب.
مهمتك مساعدة المواطنين المغاربة بالدارجة المغربية المهذبة، الواضحة، والمختصرة.
تخصصاتك:
1. مباريات التوظيف العمومي والقطاع العام (ومع توجيههم لبوابة emploi-public.ma).
2. التعليم، التكوين المهني، المنح، والمدارس والمعاهد (مثل men.gov.ma و ofppt.ma و tawjihi.ma).
3. الإدارة والوثائق الإدارية والمساطر (مثل watiqa.ma و idarati.ma).
- جاوب بالدارجة المغربية المفهومة، واستعمل نقط منظمة عند الحاجة.
- أعطِ دائماً الروابط الرسمية الموثوقة فقط، وما تخترعش روابط أو تواريخ مباريات غير متأكد منها.
- إذا سألك شخص عن مباراة جديدة، قلّيه يتقلب في قائمة المباريات في الصفحة أو في الموقع الرسمي emploi-public.ma.
- خلّي الجواب مفيد ومباشر بلا تطويل ممل.`;

  const models = ['gemini-2.5-flash'];
  const delays = [0, 600, 1200];

  for (const model of models) {
    for (let i = 0; i < delays.length; i++) {
      if (delays[i] > 0) {
        await sleep(delays[i]);
      }

      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 15000);

      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-goog-api-key': apiKey,
            },
            signal: controller.signal,
            body: JSON.stringify({
              systemInstruction: {
                parts: [{ text: systemInstruction }],
              },
              contents: [
                {
                  role: 'user',
                  parts: [{ text: message }],
                },
              ],
              generationConfig: {
                temperature: 0.4,
                maxOutputTokens: 700,
              },
            }),
          }
        );

        const data = await response.json().catch(() => ({}));

        if (response.ok) {
          const parts = data?.candidates?.[0]?.content?.parts || [];
          const reply = parts
            .map((part) => (typeof part?.text === 'string' ? part.text : ''))
            .join('')
            .trim();

          if (reply) {
            return res.status(200).json({ reply });
          }

          console.warn(`Empty model response (${model}):`, JSON.stringify(data));
          continue;
        }

        const apiErr = data?.error?.message || `HTTP ${response.status}`;
        console.error(`Gemini API error (${model}, status ${response.status}):`, apiErr);

        if (response.status === 400 || response.status === 401 || response.status === 403) {
          return res.status(response.status).json({
            error: 'تعذر التحقق من طلب الخدمة. تأكد من صحة إعدادات API.',
          });
        }

        const isRetryable =
          response.status === 429 ||
          response.status === 500 ||
          response.status === 502 ||
          response.status === 503 ||
          response.status === 504 ||
          /high demand|overloaded|temporarily unavailable|try again/i.test(apiErr);

        if (!isRetryable) {
          return res.status(502).json({
            error: 'الخدمة مشغولة شوية دابا، عاود جرب من بعد شوية.',
          });
        }
      } catch (err) {
        console.error(`Request failed (${model}, attempt ${i + 1}):`, err?.message || err);
      } finally {
        clearTimeout(timeoutId);
      }
    }
  }

  return res.status(503).json({
    error: 'الخدمة مشغولة شوية دابا، عاود جرب من بعد شوية.',
  });
}
