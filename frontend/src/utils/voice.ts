import { api } from "../services/api";

const LANG_LOCALE_MAP: Record<string, string> = {
  te: "te-IN",
  hi: "hi-IN",
  en: "en-IN",
};

const LANG_RATE_MAP: Record<string, number> = {
  te: 0.92,
  hi: 0.95,
  en: 0.98,
};

const CLIENT_TTS_CACHE = new Map<string, string>();

let activeAudio: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;
let activeKeepAlive: number | null = null;
let speechSeq = 0;

function clearKeepAlive() {
  if (activeKeepAlive !== null) {
    window.clearInterval(activeKeepAlive);
    activeKeepAlive = null;
  }
}

export function stopAllVoicePlayback() {
  speechSeq += 1;
  clearKeepAlive();
  if (activeAudio) {
    activeAudio.pause();
    activeAudio.src = "";
    activeAudio = null;
  }
  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl);
    activeAudioUrl = null;
  }
  if ("speechSynthesis" in window) {
    window.speechSynthesis.cancel();
  }
}

function scoreVoice(voice: SpeechSynthesisVoice, targetLang: string): number {
  const vLang = voice.lang.toLowerCase();
  const normalized = targetLang.toLowerCase();
  const prefix = normalized.split("-")[0];

  if (vLang !== normalized && !vLang.startsWith(`${prefix}-`) && !vLang.startsWith(prefix)) {
    return -1;
  }

  let score = 0;
  if (vLang === normalized) score += 100;
  else if (vLang.startsWith(`${prefix}-`)) score += 60;
  else score += 30;

  const name = voice.name.toLowerCase();
  if (name.includes("natural") || name.includes("online") || name.includes("wavenet")) score += 40;
  if (name.includes("google")) score += 30;
  if (name.includes("microsoft")) score += 25;
  if (!voice.localService) score += 10;
  return score;
}

export function pickBestSpeechVoice(targetLang: string): SpeechSynthesisVoice | null {
  if (!("speechSynthesis" in window)) return null;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return null;

  let best: SpeechSynthesisVoice | null = null;
  let bestScore = -1;
  for (const voice of voices) {
    const s = scoreVoice(voice, targetLang);
    if (s > bestScore) {
      bestScore = s;
      best = voice;
    }
  }
  return best;
}

function splitSpeechChunks(text: string): string[] {
  const cleaned = text.replace(/\s+/g, " ").trim();
  if (!cleaned) return [];
  const parts = cleaned
    .split(/(?<=[.?!।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);
  return parts.length ? parts : [cleaned];
}

export function speakBrowserTts(text: string, language = "en"): void {
  if (!("speechSynthesis" in window)) return;
  const seq = ++speechSeq;
  clearKeepAlive();
  window.speechSynthesis.cancel();

  const targetLang = LANG_LOCALE_MAP[language] || "en-IN";
  const chunks = splitSpeechChunks(text);
  if (!chunks.length) return;

  const matchedVoice = pickBestSpeechVoice(targetLang);
  // Avoid speaking Telugu/Hindi Unicode through an English-only voice (produces garbled audio).
  if (!matchedVoice && (language === "te" || language === "hi")) {
    return;
  }

  const speakNext = (index: number) => {
    if (seq !== speechSeq || index >= chunks.length) {
      clearKeepAlive();
      return;
    }
    const utter = new SpeechSynthesisUtterance(chunks[index]);
    utter.lang = targetLang;
    if (matchedVoice) {
      utter.voice = matchedVoice;
    }
    utter.volume = 1.0;
    utter.rate = LANG_RATE_MAP[language] ?? 0.98;
    utter.pitch = 1.0;
    utter.onend = () => speakNext(index + 1);
    utter.onerror = () => clearKeepAlive();
    window.speechSynthesis.speak(utter);
  };

  activeKeepAlive = window.setInterval(() => {
    if ("speechSynthesis" in window && window.speechSynthesis.speaking) {
      window.speechSynthesis.resume();
    }
  }, 4000);

  speakNext(0);
}

export function playBase64Audio(
  audioBase64: string,
  fallbackText: string,
  language = "en"
): void {
  try {
    const binary = atob(audioBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: "audio/mpeg" });
    const url = URL.createObjectURL(blob);
    activeAudioUrl = url;

    const audio = new Audio(url);
    activeAudio = audio;
    audio.onended = () => {
      if (activeAudioUrl === url) {
        URL.revokeObjectURL(url);
        activeAudioUrl = null;
      }
      if (activeAudio === audio) {
        activeAudio = null;
      }
    };
    audio.onerror = () => {
      stopAllVoicePlayback();
      speakBrowserTts(fallbackText, language);
    };
    audio.play().catch(() => {
      stopAllVoicePlayback();
      speakBrowserTts(fallbackText, language);
    });
  } catch {
    stopAllVoicePlayback();
    speakBrowserTts(fallbackText, language);
  }
}

export async function speakViaBackendOrBrowser(
  text: string,
  language: "te" | "en" | "hi" = "en"
): Promise<void> {
  stopAllVoicePlayback();
  const seq = speechSeq;
  const cacheKey = `${language}:${text}`;
  const cached = CLIENT_TTS_CACHE.get(cacheKey);
  if (cached) {
    playBase64Audio(cached, text, language);
    return;
  }

  try {
    const res = await api.post<{ audio_base64: string | null }>("/telephony/tts", {
      text,
      language,
    });
    if (seq !== speechSeq) return;
    if (res.audio_base64) {
      CLIENT_TTS_CACHE.set(cacheKey, res.audio_base64);
      playBase64Audio(res.audio_base64, text, language);
      return;
    }
  } catch {
    if (seq !== speechSeq) return;
  }

  speakBrowserTts(text, language);
}
