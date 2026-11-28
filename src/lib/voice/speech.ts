import type { VoiceLanguage } from "@/lib/store";

export interface SpeechRecognitionAlternativeLike {
  transcript: string;
  confidence: number;
}

export interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

export interface SpeechRecognitionEventLike extends Event {
  resultIndex: number;
  results: {
    length: number;
    [index: number]: SpeechRecognitionResultLike;
  };
}

export interface SpeechRecognitionErrorEventLike extends Event {
  error: string;
  message?: string;
}

export interface SpeechRecognitionInstance extends EventTarget {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onend: ((this: SpeechRecognitionInstance, ev: Event) => void) | null;
  onresult: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionEventLike) => void) | null;
  onerror: ((this: SpeechRecognitionInstance, ev: SpeechRecognitionErrorEventLike) => void) | null;
}

type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

interface WindowWithSpeech extends Window {
  SpeechRecognition?: SpeechRecognitionConstructor;
  webkitSpeechRecognition?: SpeechRecognitionConstructor;
}

export interface SpeechCapabilities {
  recognitionSupported: boolean;
  synthesisSupported: boolean;
  audioInputSupported: boolean;
  fallbackMode: "voice" | "text-only";
}

export interface StartListeningOptions {
  language?: VoiceLanguage;
  continuous?: boolean;
  interimResults?: boolean;
  onResult: (transcript: string, isFinal: boolean, confidence: number) => void;
  onError?: (message: string, code: string) => void;
  onStart?: () => void;
  onEnd?: () => void;
}

export interface SpeakOptions {
  language?: VoiceLanguage;
  rate?: number;
  pitch?: number;
  onStart?: () => void;
  onEnd?: () => void;
  onError?: (message: string) => void;
}

let activeRecognition: SpeechRecognitionInstance | null = null;

function getSpeechRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const w = window as WindowWithSpeech;
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function isSpeechRecognitionSupported(): boolean {
  return getSpeechRecognitionConstructor() !== null;
}

export function isSpeechSynthesisSupported(): boolean {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function getSpeechCapabilities(): SpeechCapabilities {
  const recognitionSupported = isSpeechRecognitionSupported();
  const synthesisSupported = isSpeechSynthesisSupported();
  const audioInputSupported =
    typeof navigator !== "undefined" &&
    Boolean(navigator.mediaDevices?.getUserMedia);

  return {
    recognitionSupported,
    synthesisSupported,
    audioInputSupported,
    fallbackMode: recognitionSupported ? "voice" : "text-only",
  };
}

function mapSpeechError(code: string): string {
  switch (code) {
    case "not-allowed":
    case "service-not-allowed":
      return "Microphone access was denied. Please allow mic permission or type your command below.";
    case "no-speech":
      return "No speech detected. Try speaking again or use the text input.";
    case "audio-capture":
      return "No microphone found. You can still type commands below.";
    case "network":
      return "Speech service network error. Use text input fallback or retry.";
    case "aborted":
      return "Listening stopped.";
    default:
      return "Voice recognition unavailable in this browser. Please use text input fallback.";
  }
}

export function startListening(options: StartListeningOptions): {
  started: boolean;
  stop: () => void;
} {
  const RecognitionCtor = getSpeechRecognitionConstructor();
  if (!RecognitionCtor) {
    options.onError?.(
      "Web Speech API is not supported in this browser. Please use the text command input below.",
      "unsupported"
    );
    return { started: false, stop: () => {} };
  }

  stopListening();

  try {
    const recognition = new RecognitionCtor();
    recognition.lang = options.language ?? "en-IN";
    recognition.continuous = options.continuous ?? false;
    recognition.interimResults = options.interimResults ?? true;
    recognition.maxAlternatives = 1;

    recognition.onstart = () => {
      options.onStart?.();
    };

    recognition.onresult = (event) => {
      let interimTranscript = "";
      let finalTranscript = "";
      let bestConfidence = 0.9;

      for (let i = event.resultIndex; i < event.results.length; i++) {
        const result = event.results[i];
        const alt = result[0];
        if (!alt) continue;
        if (result.isFinal) {
          finalTranscript += alt.transcript;
          bestConfidence = alt.confidence || 0.92;
        } else {
          interimTranscript += alt.transcript;
          bestConfidence = alt.confidence || 0.7;
        }
      }

      if (finalTranscript.trim()) {
        options.onResult(finalTranscript.trim(), true, bestConfidence);
      } else if (interimTranscript.trim()) {
        options.onResult(interimTranscript.trim(), false, bestConfidence);
      }
    };

    recognition.onerror = (event) => {
      if (event.error === "aborted") {
        options.onEnd?.();
        return;
      }
      options.onError?.(mapSpeechError(event.error), event.error);
    };

    recognition.onend = () => {
      if (activeRecognition === recognition) {
        activeRecognition = null;
      }
      options.onEnd?.();
    };

    activeRecognition = recognition;
    recognition.start();

    return {
      started: true,
      stop: () => stopListening(),
    };
  } catch (err) {
    const message =
      err instanceof Error
        ? err.message
        : "Unable to start speech recognition. Use text input instead.";
    options.onError?.(message, "init-failed");
    return { started: false, stop: () => {} };
  }
}

export function stopListening(): void {
  if (!activeRecognition) return;
  try {
    activeRecognition.stop();
  } catch {
    try {
      activeRecognition.abort();
    } catch {
      // ignore cleanup error
    }
  } finally {
    activeRecognition = null;
  }
}

export function stopSpeaking(): void {
  if (!isSpeechSynthesisSupported()) return;
  try {
    window.speechSynthesis.cancel();
  } catch {
    // ignore
  }
}

export function speakText(text: string, options: SpeakOptions = {}): boolean {
  if (!isSpeechSynthesisSupported() || !text.trim()) {
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const targetLang = options.language ?? "en-IN";
    utterance.lang = targetLang;
    utterance.rate = options.rate ?? 1.02;
    utterance.pitch = options.pitch ?? 1.0;

    const voices = window.speechSynthesis.getVoices();
    const exactVoice = voices.find(
      (v) => v.lang.toLowerCase() === targetLang.toLowerCase()
    );
    const prefixVoice = voices.find((v) =>
      v.lang.toLowerCase().startsWith(targetLang.split("-")[0].toLowerCase())
    );
    const indianFallback = voices.find((v) => v.lang.includes("IN"));

    if (exactVoice) utterance.voice = exactVoice;
    else if (prefixVoice) utterance.voice = prefixVoice;
    else if (indianFallback) utterance.voice = indianFallback;

    utterance.onstart = () => options.onStart?.();
    utterance.onend = () => options.onEnd?.();
    utterance.onerror = () => options.onError?.("Speech synthesis failed.");

    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    options.onError?.("Speech synthesis unavailable.");
    return false;
  }
}
