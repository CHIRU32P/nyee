import { NextRequest, NextResponse } from "next/server";
import { parseVoiceIntent, type ParsedVoiceIntent } from "@/lib/voice/intents";
import {
  cancelVoiceAction,
  confirmVoiceAction,
  executeVoiceIntent,
  type ConfirmationCardData,
} from "@/lib/voice/executor";
import type { VoiceLanguage } from "@/lib/store";

/**
 * Pluggable Speech & NLU Adapter Interfaces
 * Ready for Sarvam AI (Saaras STT + Bulbul TTS) and OpenAI / Gemini NLU.
 */
interface SpeechProviderAdapter {
  name: string;
  transcribeAudio?: (audioBase64: string, language: VoiceLanguage) => Promise<string>;
  synthesizeSpeech?: (text: string, language: VoiceLanguage) => Promise<{ audioBase64: string; mimeType: string } | null>;
}

interface NLUIntentAdapter {
  name: string;
  parseIntent: (transcript: string) => Promise<ParsedVoiceIntent>;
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
    // Saaras v2 STT endpoint contract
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
    // Bulbul v2 TTS endpoint contract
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

class OpenAIGeminiAdapter implements NLUIntentAdapter {
  name = "openai-gemini-hybrid";

  async parseIntent(transcript: string): Promise<ParsedVoiceIntent> {
    // Deterministic rule-based + Tenglish NLP runs locally with 0ms latency;
    // when OPENAI_API_KEY or GEMINI_API_KEY is supplied, unknown/ambiguous intents
    // can be routed to an LLM classifier here.
    return parseVoiceIntent(transcript);
  }
}

interface VoiceCommandRequestBody {
  transcript?: string;
  language?: VoiceLanguage;
  parseOnly?: boolean;
  action?: "execute" | "confirm" | "cancel";
  confirmationData?: ConfirmationCardData;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as VoiceCommandRequestBody;
    const language: VoiceLanguage =
      body.language === "te-IN" ? "te-IN" : "en-IN";
    const transcript = (body.transcript ?? "").trim();

    if (body.action === "confirm" && body.confirmationData) {
      const result = confirmVoiceAction(
        body.confirmationData,
        transcript || body.confirmationData.summary,
        language,
        "api"
      );
      return NextResponse.json({
        intent: result.intent,
        response: result.responseText,
        speechText: result.speechText,
        requiresConfirmation: false,
        confirmationData: null,
        dataCards: result.dataCards,
      });
    }

    if (body.action === "cancel" && body.confirmationData) {
      const result = cancelVoiceAction(
        body.confirmationData,
        transcript || body.confirmationData.summary,
        language,
        "api"
      );
      return NextResponse.json({
        intent: result.intent,
        response: result.responseText,
        speechText: result.speechText,
        requiresConfirmation: false,
        confirmationData: null,
        dataCards: [],
      });
    }

    if (!transcript) {
      return NextResponse.json(
        { error: "Transcript is required." },
        { status: 400 }
      );
    }

    const nluAdapter = new OpenAIGeminiAdapter();
    const sarvamAdapter = new SarvamAIAdapter();
    const parsed = await nluAdapter.parseIntent(transcript);

    if (body.parseOnly) {
      return NextResponse.json({
        intent: parsed.intent,
        parsed,
        requiresConfirmation: parsed.requiresConfirmation,
        providers: {
          nlu: nluAdapter.name,
          speech: sarvamAdapter.isConfigured() ? sarvamAdapter.name : "web-speech-api",
        },
      });
    }

    const result = executeVoiceIntent(parsed, language, "api");

    return NextResponse.json({
      intent: result.intent,
      parsed,
      response: result.responseText,
      speechText: result.speechText,
      dataCards: result.dataCards,
      requiresConfirmation: result.requiresConfirmation,
      confirmationData: result.confirmationData ?? null,
      providers: {
        nlu: nluAdapter.name,
        speech: sarvamAdapter.isConfigured() ? sarvamAdapter.name : "web-speech-api",
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to process voice command.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
