import { NextRequest } from "next/server";

export const runtime = "nodejs";

export async function POST(req: NextRequest) {
  const { prompt } = await req.json();
  if (!prompt) return new Response("Missing prompt", { status: 400 });

  const systemPrompt = "You are SQLGen, an expert SQL developer. Convert natural language descriptions into accurate SQL queries. Support MySQL, PostgreSQL, SQLite, and SQL Server syntax. Explain the query logic. Handle complex joins, subqueries, and aggregations. Suggest optimizations.";

  const response = await fetch("https://llm.tbuglabs.com/v1/chat/completions", {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${process.env.MIMO_API_KEY || ""}`,
    },
    body: JSON.stringify({
      model: "mimo/mimo-v2.5",
      messages: [
        { role: "system", content: systemPrompt },
        { role: "user", content: prompt },
      ],
      stream: true,
      max_tokens: 2000,
      temperature: 0.7,
    }),
  });

  if (!response.ok) return new Response(`API Error: ${await response.text()}`, { status: response.status });

  const reader = response.body?.getReader();
  const encoder = new TextEncoder();
  const decoder = new TextDecoder();

  const stream = new ReadableStream({
    async start(controller) {
      let buffer = "";
      try {
        while (reader) {
          const { done, value } = await reader.read();
          if (done) break;
          buffer += decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = lines.pop() || "";
          for (const line of lines) {
            if (line.startsWith("data: ")) {
              const data = line.slice(6).trim();
              if (data === "[DONE]") continue;
              try {
                const parsed = JSON.parse(data);
                const content = parsed.choices?.[0]?.delta?.content;
                if (content) controller.enqueue(encoder.encode(content));
              } catch {}
            }
          }
        }
      } catch (err) { controller.error(err); }
      finally { controller.close(); }
    },
  });

  return new Response(stream, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "no-cache", "X-Accel-Buffering": "no" },
  });
}
