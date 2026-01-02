  export async function normalizeListWithOpenAI(raw: string): Promise<string[] | null> {
    const key = process.env.OPENAI_API_KEY;
    if (!key) return null;

    const prompt =
`Normalize this grocery list into a JSON array of item names.
Rules:
- Output ONLY valid JSON (no markdown).
- Keep items short and shopping-friendly (brand only if user included it).
Input:
${raw}`;

    const resp = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${key}`,
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || "gpt-4o-mini",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.2,
      }),
      cache: "no-store",
    });

    const j = await resp.json();
    if (!resp.ok) throw new Error(j?.error?.message || "OpenAI request failed");

    const out = j?.choices?.[0]?.message?.content || "[]";
    const parsed = JSON.parse(out);
    if (!Array.isArray(parsed)) throw new Error("OpenAI did not return a JSON array");
    return parsed.map(x=>String(x).trim()).filter(Boolean);
  }
