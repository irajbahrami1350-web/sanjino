// Sanjino AI server-side proxy for GapGPT.
// Keep GAPGPT_API_KEY in Vercel Environment Variables only.
const GAPGPT_BASE_URL = "https://api.gapgpt.ir/v1";
const ALLOWED_ORIGINS = new Set([
  "https://irajbahrami1350-web.github.io",
]);

export default async function handler(req, res) {
  const origin = req.headers.origin || "";
  if (origin && !ALLOWED_ORIGINS.has(origin)) {
    return res.status(403).json({ error: "Origin not allowed" });
  }

  res.setHeader("Access-Control-Allow-Origin", origin || "https://irajbahrami1350-web.github.io");
  res.setHeader("Vary", "Origin");
  res.setHeader("Access-Control-Allow-Methods", "POST, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.status(204).end();
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });

  const apiKey = process.env.GAPGPT_API_KEY;
  if (!apiKey) return res.status(503).json({ error: "API key is not configured on the server yet." });

  const body = req.body || {};
  const messages = Array.isArray(body.messages) ? body.messages : [];
  if (!messages.length || messages.length > 30) {
    return res.status(400).json({ error: "messages must contain between 1 and 30 items." });
  }

  const safeMessages = messages.map((m) => ({
    role: ["system", "user", "assistant"].includes(m.role) ? m.role : "user",
    content: String(m.content || "").slice(0, 8000),
  }));

  try {
    const upstream = await fetch(`${GAPGPT_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        "Authorization": `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model: String(body.model || "gpt-4o-mini"),
        messages: safeMessages,
        temperature: 0.7,
      }),
    });

    const data = await upstream.json().catch(() => ({}));
    return res.status(upstream.status).json(data);
  } catch {
    return res.status(502).json({ error: "Could not reach the AI provider." });
  }
}
