const Anthropic = require("@anthropic-ai/sdk");
const { env } = require("../config/env");

let client = null;
function getClient() {
  if (!env.ANTHROPIC_API_KEY) {
    const err = new Error("AI features are not configured on this server.");
    err.statusCode = 503;
    err.code = "AI_NOT_CONFIGURED";
    throw err;
  }
  if (!client) client = new Anthropic({ apiKey: env.ANTHROPIC_API_KEY });
  return client;
}

const MODEL = "claude-opus-5";

function mapError(e) {
  if (e instanceof Anthropic.AuthenticationError) {
    const err = new Error("AI provider authentication failed.");
    err.statusCode = 503;
    err.code = "AI_NOT_CONFIGURED";
    return err;
  }
  if (e instanceof Anthropic.RateLimitError) {
    const err = new Error("The AI provider is rate-limiting requests. Try again shortly.");
    err.statusCode = 429;
    err.code = "AI_PROVIDER_RATE_LIMITED";
    return err;
  }
  if (e instanceof Anthropic.APIError) {
    const err = new Error("The AI service failed to respond. Try again.");
    err.statusCode = 502;
    err.code = "AI_PROVIDER_ERROR";
    return err;
  }
  return e;
}

async function chat({ system, messages, maxTokens = 1500 }) {
  const anthropic = getClient();
  try {
    const response = await anthropic.messages.create({
      model: MODEL,
      max_tokens: maxTokens,
      system,
      messages,
    });
    const textBlock = response.content.find((b) => b.type === "text");
    return textBlock ? textBlock.text : "";
  } catch (e) {
    throw mapError(e);
  }
}

async function complete({ system, prompt, maxTokens = 1500 }) {
  return chat({ system, messages: [{ role: "user", content: prompt }], maxTokens });
}

module.exports = { complete, chat };
