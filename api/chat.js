const SYSTEM_PROMPT =
  'You are My AI Bot, a friendly and helpful assistant. Reply in simple, clear language. If the user writes informal English, reply in easy English. Be practical and brief unless the user asks for detail.';

async function askGemini(message) {
  const model = process.env.GEMINI_MODEL || 'gemini-2.0-flash';
  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`,
    {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': process.env.GEMINI_API_KEY,
      },
      body: JSON.stringify({
        systemInstruction: { parts: [{ text: SYSTEM_PROMPT }] },
        contents: [{ role: 'user', parts: [{ text: message }] }],
      }),
    },
  );
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error?.message || 'Gemini request failed');
  }
  return data.candidates?.[0]?.content?.parts
    ?.map((part) => part.text || '')
    .join('')
    .trim();
}

async function askXai(message) {
  const response = await fetch('https://api.x.ai/v1/chat/completions', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${process.env.XAI_API_KEY}`,
    },
    body: JSON.stringify({
      model: process.env.XAI_MODEL || 'grok-4-1-fast-non-reasoning',
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: message },
      ],
    }),
  });
  const data = await response.json().catch(() => ({}));
  if (!response.ok) {
    throw new Error(data.error?.message || data.error || 'xAI request failed');
  }
  return data.choices?.[0]?.message?.content?.trim();
}

export default async function handler(req, res) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'POST only' });
  }

  const message = String(req.body?.message || '').trim().slice(0, 4000);
  if (!message) {
    return res.status(400).json({ error: 'Message is required' });
  }

  try {
    let reply = '';
    if (process.env.GEMINI_API_KEY) {
      reply = await askGemini(message);
    } else if (process.env.XAI_API_KEY) {
      reply = await askXai(message);
    } else {
      return res.status(500).json({
        error: 'AI key is not set in Vercel. Add GEMINI_API_KEY or XAI_API_KEY.',
      });
    }
    return res.status(200).json({ reply: reply || 'No reply. Please try again.' });
  } catch (error) {
    return res.status(502).json({ error: error.message || 'AI request failed' });
  }
}
