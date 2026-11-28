import { NextRequest, NextResponse } from "next/server";
import { parseVoiceIntent, type ParsedVoiceIntent, type VoiceIntentType } from "@/lib/voice/intents";
import type { VoiceLanguage } from "@/lib/store";

interface SpeechProviderAdapter {
  name: string;
  transcribeAudio?: (audioBase64: string, language: VoiceLanguage) => Promise<string>;
  synthesizeSpeech?: (
    text: string,
    language: VoiceLanguage
  ) => Promise<{ audioBase64: string; mimeType: string } | null>;
}

interface NLUIntentAdapter {
  name: string;
  parseIntent: (
    transcript: string,
    language?: VoiceLanguage,
    shopContext?: { productNames?: string[]; customerNames?: string[] }
  ) => Promise<ParsedVoiceIntent>;
}

class SarvamAIAdapter implements SpeechProviderAdapter {
  name = "sarvam-ai";
  private apiKey: string | undefined;

  constructor(apiKey = process.env.SARVAM_API_KEY) {
    this.apiKey = apiKey;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  async transcribeAudio(audioBase64: string, language: VoiceLanguage): Promise<string> {
    if (!this.apiKey) {
      throw new Error("SARVAM_API_KEY is not configured; using browser Web Speech API.");
    }
    const response = await fetch("https://api.sarvam.ai/speech-to-text", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": this.apiKey,
      },
      body: JSON.stringify({
        model: "saaras:v2",
        language_code: language,
        audio: audioBase64,
      }),
    });
    if (!response.ok) {
      throw new Error(`Sarvam STT failed with status ${response.status}`);
    }
    const data = (await response.json()) as { transcript?: string };
    return data.transcript ?? "";
  }

  async synthesizeSpeech(
    text: string,
    language: VoiceLanguage
  ): Promise<{ audioBase64: string; mimeType: string } | null> {
    if (!this.apiKey) return null;
    const response = await fetch("https://api.sarvam.ai/text-to-speech", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": this.apiKey,
      },
      body: JSON.stringify({
        model: "bulbul:v2",
        target_language_code: language,
        inputs: [text],
        speaker: language === "te-IN" ? "anushka" : "abhilash",
      }),
    });
    if (!response.ok) return null;
    const data = (await response.json()) as { audios?: string[] };
    const audioBase64 = data.audios?.[0];
    return audioBase64 ? { audioBase64, mimeType: "audio/wav" } : null;
  }
}

class GeminiNLUAdapter implements NLUIntentAdapter {
  name = "gemini-2.5-flash";
  private apiKey: string | undefined;

  constructor(apiKey = process.env.GEMINI_API_KEY) {
    this.apiKey = apiKey;
  }

  isConfigured(): boolean {
    return Boolean(this.apiKey);
  }

  async parseIntent(
    transcript: string,
    language: VoiceLanguage = "en-IN",
    shopContext?: { productNames?: string[]; customerNames?: string[] }
  ): Promise<ParsedVoiceIntent> {
    const localParsed = parseVoiceIntent(transcript);
    if (!this.apiKey) {
      return localParsed;
    }

    try {
      const systemPrompt = `You are NYEE, an AI retail shop operating system assistant.
Parse the user's command (English, Telugu, or Tenglish) into JSON ONLY with keys:
{
  "intent": one of ["get_stock","add_stock","get_daily_sales","get_best_sellers","get_low_stock","create_bill","get_pending_udhar","record_expense","get_tailoring_status","record_udhar_payment","create_purchase_order","get_tomorrow_plan","unknown"],
  "label": short title,
  "confidence": number 0..1,
  "params": {
    "productQuery": string or null,
    "color": string or null,
    "size": string or null,
    "quantity": number or null,
    "amount": number or null,
    "customerName": string or null,
    "category": string or null,
    "description": string or null
  },
  "displayText": concise summary
}
Known products: ${(shopContext?.productNames ?? []).slice(0, 20).join(", ")}.
Known customers: ${(shopContext?.customerNames ?? []).slice(0, 15).join(", ")}.
Language hint: ${language}. Never invent quantities, prices, or product names not in the transcript.`;

      const res = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${this.apiKey}`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            contents: [
              {
                role: "user",
                parts: [{ text: `${systemPrompt}\n\nUser command: "${transcript}"` }],
              },
            ],
            generationConfig: {
              temperature: 0.1,
              responseMimeType: "application/json",
            },
          }),
        }
      );

      if (!res.ok) return localParsed;
      const payload = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      const rawJson = payload.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawJson) return localParsed;

      const parsedJson = JSON.parse(rawJson) as {
        intent?: VoiceIntentType;
        label?: string;
        confidence?: number;
        params?: Record<string, unknown>;
        displayText?: string;
      };

      if (!parsedJson.intent) return localParsed;

      const writeIntents: VoiceIntentType[] = [
        "add_stock",
        "create_bill",
        "record_expense",
        "record_udhar_payment",
        "create_purchase_order",
      ];

      return {
        intent: parsedJson.intent,
        label: parsedJson.label ?? localParsed.label,
        confidence: parsedJson.confidence ?? 0.9,
        params: {
          ...(parsedJson.params ?? {}),
        },
        requiresConfirmation: writeIntents.includes(parsedJson.intent),
        displayText: parsedJson.displayText ?? localParsed.displayText,
        rawText: transcript,
      };
    } catch {
      return localParsed;
    }
  }
}

interface VoiceCommandRequestBody {
  transcript?: string;
  language?: VoiceLanguage;
  shopContext?: {
    productNames?: string[];
    customerNames?: string[];
  };
}

export async function POST(request: NextRequest) {
  try {
    const body = (await request.json()) as VoiceCommandRequestBody;
    const language: VoiceLanguage =
      body.language === "te-IN" ? "te-IN" : "en-IN";
    const transcript = (body.transcript ?? "").trim();

    if (!transcript) {
      return NextResponse.json(
        { error: "Transcript is required." },
        { status: 400 }
      );
    }

    const nluAdapter = new GeminiNLUAdapter();
    const sarvamAdapter = new SarvamAIAdapter();
    const parsed = await nluAdapter.parseIntent(
      transcript,
      language,
      body.shopContext
    );

    // Execution runs against the authenticated client/Supabase state rather than
    // an isolated server-side Zustand singleton.
    return NextResponse.json({
      intent: parsed.intent,
      parsed,
      requiresConfirmation: parsed.requiresConfirmation,
      providers: {
        nlu: nluAdapter.isConfigured() ? nluAdapter.name : "local-deterministic-nlp",
        speech: sarvamAdapter.isConfigured() ? sarvamAdapter.name : "web-speech-api",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to process voice command.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
