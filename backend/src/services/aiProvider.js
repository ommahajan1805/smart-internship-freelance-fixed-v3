const { GoogleGenAI } = require("@google/genai");
const { env } = require("../config/env");

let client = null;
function getClient() {
  if (!env.GEMINI_API_KEY) {
    const err = new Error("AI features are not configured on this server.");
    err.statusCode = 503;
    err.code = "AI_NOT_CONFIGURED";
    throw err;
  }
  if (!client) client = new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
  return client;
}

const MODEL = "gemini-3.6-flash";

function mapError(e) {
  const status = e?.status;
  if (status === 401 || status === 403) {
    const err = new Error("AI provider authentication failed.");
    err.statusCode = 503;
    err.code = "AI_NOT_CONFIGURED";
    return err;
  }
  if (status === 429) {
    const err = new Error("The AI provider is rate-limiting requests. Try again shortly.");
    err.statusCode = 429;
    err.code = "AI_PROVIDER_RATE_LIMITED";
    return err;
  }
  if (typeof status === "number") {
    const err = new Error("The AI service failed to respond. Try again.");
    err.statusCode = 502;
    err.code = "AI_PROVIDER_ERROR";
    return err;
  }
  return e;
}

// Our internal message shape is [{ role: "user" | "assistant", content: "..." }],
// matching the previous Anthropic-style provider. Gemini expects role "user" | "model"
// and a `parts` array instead of `content`.
function toGeminiContents(messages) {
  return messages.map((m) => ({
    role: m.role === "assistant" ? "model" : "user",
    parts: [{ text: m.content }],
  }));
}

async function chat({ system, messages, maxTokens = 1500 }) {
  const ai = getClient();
  const attempts = 3;
  for (let i = 0; i < attempts; i++) {
    try {
      const response = await ai.models.generateContent({
        model: MODEL,
        systemInstruction: system,
        contents: toGeminiContents(messages),
        config: { maxOutputTokens: maxTokens },
      });
      return response.text || "";
    } catch (e) {
      const transient = e?.status === 503 || e?.status === 429;
      if (transient && i < attempts - 1) {
        await new Promise((r) => setTimeout(r, 800 * (i + 1)));
        continue;
      }
      throw mapError(e);
    }
  }
}

async function complete({ system, prompt, maxTokens = 1500 }) {
  return chat({ system, messages: [{ role: "user", content: prompt }], maxTokens });
}

module.exports = { complete, chat };
