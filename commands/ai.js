import axios from 'axios';

const PROVIDER = (process.env.AI_PROVIDER || 'openai').toLowerCase();

async function askOpenAI(prompt) {
  const res = await axios.post(
    'https://api.openai.com/v1/chat/completions',
    {
      model: process.env.AI_MODEL || 'gpt-4o-mini',
      messages: [{ role: 'user', content: prompt }],
    },
    {
      headers: {
        Authorization: `Bearer ${process.env.AI_API_KEY}`,
        'Content-Type': 'application/json',
      },
    }
  );
  return res.data.choices?.[0]?.message?.content;
}

async function askClaude(prompt) {
  const res = await axios.post(
    'https://api.anthropic.com/v1/messages',
    {
      model: process.env.AI_MODEL || 'claude-sonnet-4-6',
      max_tokens: 1000,
      messages: [{ role: 'user', content: prompt }],
    },
    {
      headers: {
        'x-api-key': process.env.AI_API_KEY,
        'anthropic-version': '2023-06-01',
        'Content-Type': 'application/json',
      },
    }
  );
  return res.data.content?.[0]?.text;
}

async function askGemini(prompt) {
  const model = process.env.AI_MODEL || 'gemini-2.0-flash';
  const res = await axios.post(
    `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${process.env.AI_API_KEY}`,
    {
      contents: [{ parts: [{ text: prompt }] }],
    },
    {
      headers: { 'Content-Type': 'application/json' },
    }
  );
  return res.data.candidates?.[0]?.content?.parts?.[0]?.text;
}

export async function handleAI(sock, msg, jid, prompt) {
  if (!prompt) {
    await sock.sendMessage(jid, { text: 'Uso: /ai <tu pregunta>' });
    return;
  }

  try {
    let reply;

    switch (PROVIDER) {
      case 'gemini':
        reply = await askGemini(prompt);
        break;
      case 'claude':
      case 'anthropic':
        reply = await askClaude(prompt);
        break;
      case 'openai':
      case 'chatgpt':
      default:
        reply = await askOpenAI(prompt);
        break;
    }

    await sock.sendMessage(jid, { text: reply || 'No obtuve respuesta de la IA.' });
  } catch (err) {
    console.error('Error llamando a la API de IA:', err.response?.data || err.message);
    await sock.sendMessage(jid, {
      text: '❌ Error al conectar con la IA. Revisa tu API key y AI_PROVIDER en el .env.',
    });
  }
}
