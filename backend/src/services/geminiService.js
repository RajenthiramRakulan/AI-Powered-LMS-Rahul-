import { GoogleGenAI } from "@google/genai";
import { env } from "../config/env.js";
import { ApiError } from "../utils/http.js";

let geminiClient;

function getClient() {
  if (!env.geminiApiKey) {
    throw new ApiError(503, "Gemini AI is not configured. Set GEMINI_API_KEY");
  }
  if (!geminiClient) geminiClient = new GoogleGenAI({ apiKey: env.geminiApiKey });
  return geminiClient;
}

function normalizeUsage(response) {
  const usage = response.usageMetadata || {};
  return {
    prompt_tokens: usage.promptTokenCount ?? null,
    completion_tokens: usage.candidatesTokenCount ?? null,
    total_tokens: usage.totalTokenCount ?? null,
  };
}

function mapGeminiError(error) {
  if (error instanceof ApiError) return error;
  const status = error.status || error.statusCode;
  if (status === 429) return new ApiError(429, "Gemini rate limit reached. Try again shortly");
  if (status === 400) return new ApiError(422, "Gemini could not process this request");
  console.error("Gemini API error:", error);
  return new ApiError(502, "The AI service is temporarily unavailable");
}

export async function generateText({
  prompt,
  systemInstruction,
  temperature = 0.4,
  maxOutputTokens = 1600,
}) {
  try {
    const response = await getClient().models.generateContent({
      model: env.geminiModel,
      contents: prompt,
      config: {
        systemInstruction,
        temperature,
        maxOutputTokens,
      },
    });
    const text = response.text?.trim();
    if (!text) throw new ApiError(502, "Gemini returned an empty response");
    return { text, usage: normalizeUsage(response), model: env.geminiModel };
  } catch (error) {
    throw mapGeminiError(error);
  }
}

export async function generateJson({
  prompt,
  systemInstruction,
  responseJsonSchema,
  temperature = 0.3,
  maxOutputTokens = 3000,
}) {
  try {
    const response = await getClient().models.generateContent({
      model: env.geminiModel,
      contents: prompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseJsonSchema,
        temperature,
        maxOutputTokens,
      },
    });
    const text = response.text?.trim();
    if (!text) throw new ApiError(502, "Gemini returned an empty response");
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      throw new ApiError(502, "Gemini returned invalid structured data");
    }
    return { data, text, usage: normalizeUsage(response), model: env.geminiModel };
  } catch (error) {
    throw mapGeminiError(error);
  }
}
