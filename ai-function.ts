// Supabase Edge Function "ai": sorts pasted/photographed recipes and suggests amounts.
// Keeps your Anthropic API key on the server. Only signed-in users can call it (checked below).
// Secret needed: ANTHROPIC_API_KEY. Optional: MODEL_QUICK, MODEL_DEFAULT.
const cors = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};
const json = (body: unknown) => new Response(JSON.stringify(body), { headers: { ...cors, "Content-Type": "application/json" } });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") return new Response("ok", { headers: cors });
  try {
    // Only signed-in household members: confirm the caller's session with Supabase Auth.
    const auth = req.headers.get("authorization") ?? "";
    const apikey = req.headers.get("apikey") ?? "";
    const base = Deno.env.get("SUPABASE_URL");
    const who = await fetch(`${base}/auth/v1/user`, { headers: { authorization: auth, apikey } });
    if (!who.ok) return new Response(JSON.stringify({ error: "Sign in first.", code: "not_granted" }), { status: 401, headers: { ...cors, "Content-Type": "application/json" } });
    const { prompt, images = [], tier = "default" } = await req.json();
    if (typeof prompt !== "string" || !prompt || prompt.length > 60000) return json({ error: "Bad request", code: "invalid_request" });
    const key = Deno.env.get("ANTHROPIC_API_KEY");
    if (!key) return json({ error: "The AI key isn't set up yet.", code: "sampling_disabled" });
    const model = tier === "quick"
      ? (Deno.env.get("MODEL_QUICK") ?? "claude-haiku-5-5")
      : (Deno.env.get("MODEL_DEFAULT") ?? "claude-sonnet-5-5");
    const imgs = (Array.isArray(images) ? images : []).slice(0, 2)
      .filter((b: unknown) => typeof b === "string" && (b as string).length < 8_000_000)
      .map((data: string) => ({ type: "image", source: { type: "base64", media_type: "image/jpeg", data } }));
    const r = await fetch("https://api.anthropic.com/v1/messages", {
      method: "POST",
      headers: { "x-api-key": key, "anthropic-version": "2023-06-01", "content-type": "application/json" },
      body: JSON.stringify({ model, max_tokens: 4000, messages: [{ role: "user", content: [...imgs, { type: "text", text: prompt }] }] }),
    });
    const j = await r.json();
    if (!r.ok) return json({ error: j?.error?.message ?? "AI error", code: r.status === 429 ? "rate_limited" : "upstream_error" });
    const text = (j.content ?? []).filter((b: { type: string }) => b.type === "text").map((b: { text: string }) => b.text).join("");
    return json({ text });
  } catch (e) {
    return json({ error: String(e), code: "upstream_error" });
  }
});
