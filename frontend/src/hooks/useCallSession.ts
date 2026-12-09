import { useCallback, useEffect, useRef, useState } from "react";
import type { LanguageCode } from "../i18n";
import { api } from "../services/api";
import type {
  Booking,
  CallSessionState,
  CropCatalog,
  DealerInventory,
  FertilizerProduct,
  LandParcel,
} from "../types";

export const PRESET_SCENARIOS = [
  {
    label: "1st & 2nd Call Demo (Rama Rao)",
    mobile: "9876543210",
    note: "2 lands; Survey 101 has no crop yet -> declare Paddy -> book -> call again!",
  },
  {
    label: "Pre-declared Crop (Lakshmi Devi)",
    mobile: "9876543211",
    note: "Survey 301 already has Paddy recorded this season",
  },
  {
    label: "15-Day Restricted (Srinivasulu)",
    mobile: "9876543212",
    note: "Booked 5 days ago -> blocked by 15-day rule",
  },
  {
    label: "Post-15-Day Allowed (Venkateswara)",
    mobile: "9876543213",
    note: "Booked 25 days ago -> allowed to book again",
  },
  {
    label: "Shared Mobile (2 Farmers)",
    mobile: "9876543215",
    note: "Asks Farmer Reg ID suffix (e.g. 0006 or 0007)",
  },
  {
    label: "Inactive Farmer",
    mobile: "9876543214",
    note: "Rejected because status is INACTIVE",
  },
  {
    label: "Unregistered Number",
    mobile: "9999999999",
    note: "Not in local farmer registry",
  },
];

const API_BASE =
  import.meta.env.VITE_API_BASE_URL || "http://localhost:8000/api/v1";
const API_ROOT = API_BASE.replace(/\/api\/v1\/?$/, "");

export function useCallSession() {
  const [callerMobile, setCallerMobile] = useState("9876543210");
  const [digits, setDigits] = useState("");
  const [callState, setCallState] = useState<CallSessionState | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [backendUnreachable, setBackendUnreachable] = useState(false);
  const [recentCalls, setRecentCalls] = useState<CallSessionState[]>([]);

  const [lands, setLands] = useState<LandParcel[]>([]);
  const [bookingDetail, setBookingDetail] = useState<Booking | null>(null);
  const [dealerInventory, setDealerInventory] = useState<DealerInventory[]>([]);
  const [crops, setCrops] = useState<CropCatalog[]>([]);
  const [fertilizers, setFertilizers] = useState<FertilizerProduct[]>([]);
  const [speechEndpointSupported, setSpeechEndpointSupported] = useState(false);

  const lastRetryRef = useRef<(() => Promise<void>) | null>(null);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);
  const ttsKeepAliveRef = useRef<number | null>(null);
  const speechSeqRef = useRef(0);

  const clearTtsKeepAlive = useCallback(() => {
    if (ttsKeepAliveRef.current !== null) {
      window.clearInterval(ttsKeepAliveRef.current);
      ttsKeepAliveRef.current = null;
    }
  }, []);

  const stopPlayback = useCallback(() => {
    speechSeqRef.current += 1;
    clearTtsKeepAlive();
    utterRef.current = null;
    if (audioRef.current) {
      audioRef.current.onended = null;
      audioRef.current.onerror = null;
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (audioUrlRef.current) {
      URL.revokeObjectURL(audioUrlRef.current);
      audioUrlRef.current = null;
    }
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
  }, [clearTtsKeepAlive]);

  const loadCatalogsAndCheckHealth = useCallback(async () => {
    try {
      const [cropList, fertList] = await Promise.all([
        api.get<CropCatalog[]>("/crops"),
        api.get<FertilizerProduct[]>("/fertilizers"),
      ]);
      setCrops(cropList);
      setFertilizers(fertList);
      setBackendUnreachable(false);
    } catch {
      setBackendUnreachable(true);
    }
  }, []);

  const loadRecentCalls = useCallback(async () => {
    try {
      const list = await api.get<CallSessionState[]>("/demo/calls");
      setRecentCalls(list.slice(0, 8));
      setBackendUnreachable(false);
    } catch {
      // ignore initial errors if backend is waking up
    }
  }, []);

  useEffect(() => {
    loadCatalogsAndCheckHealth();
    loadRecentCalls();

    fetch(`${API_ROOT}/openapi.json`)
      .then((res) => (res.ok ? res.json() : null))
      .then((spec) => {
        if (!spec || !spec.paths) return;
        const hasSpeech = Object.keys(spec.paths).some((p) =>
          /\/demo\/calls\/.*\/speech$/.test(p)
        );
        setSpeechEndpointSupported(hasSpeech);
      })
      .catch(() => {
        setSpeechEndpointSupported(false);
      });

    let removeVoicesListener: (() => void) | undefined;
    if ("speechSynthesis" in window) {
      const loadVoices = () => window.speechSynthesis.getVoices();
      loadVoices();
      window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
      removeVoicesListener = () => {
        window.speechSynthesis.removeEventListener?.("voiceschanged", loadVoices);
      };
    }

    return () => {
      removeVoicesListener?.();
      stopPlayback();
    };
  }, [loadCatalogsAndCheckHealth, loadRecentCalls, stopPlayback]);

  useEffect(() => {
    if (!callState) return;
    if (callState.authenticated_farmer_id) {
      api
        .get<LandParcel[]>(`/farmers/${callState.authenticated_farmer_id}/lands`)
        .then(setLands)
        .catch(() => setLands([]));
    } else {
      setLands([]);
    }

    if (callState.booking_id) {
      api
        .get<Booking>(`/bookings/${callState.booking_id}`)
        .then((b) => {
          setBookingDetail(b);
          return api.get<DealerInventory[]>(`/dealers/${b.dealer_id}/inventory`);
        })
        .then(setDealerInventory)
        .catch(() => {});
    } else {
      setBookingDetail(null);
      setDealerInventory([]);
    }
  }, [callState?.authenticated_farmer_id, callState?.booking_id]);

  const pickSpeechVoice = useCallback((targetLang: string): SpeechSynthesisVoice | null => {
    if (!("speechSynthesis" in window)) return null;
    const voices = window.speechSynthesis.getVoices();
    if (!voices.length) return null;
    const normalized = targetLang.toLowerCase();
    const prefix = normalized.split("-")[0];
    return (
      voices.find((v) => v.lang.toLowerCase() === normalized) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(`${prefix}-`)) ||
      voices.find((v) => v.lang.toLowerCase().startsWith(prefix)) ||
      null
    );
  }, []);

  const splitSpeechChunks = useCallback((text: string): string[] => {
    const cleaned = text.replace(/\s+/g, " ").trim();
    if (!cleaned) return [];
    const parts = cleaned
      .split(/(?<=[.?!।])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    return parts.length ? parts : [cleaned];
  }, []);

  const speakBrowserTts = useCallback(
    (text: string, language?: string) => {
      if (!("speechSynthesis" in window)) return;
      const seq = ++speechSeqRef.current;
      clearTtsKeepAlive();
      window.speechSynthesis.cancel();

      const langMap: Record<string, string> = {
        te: "te-IN",
        hi: "hi-IN",
        en: "en-IN",
      };
      const targetLang = langMap[language || "en"] || "en-IN";
      const chunks = splitSpeechChunks(text);
      if (!chunks.length) return;

      const speakNext = (index: number) => {
        if (seq !== speechSeqRef.current || index >= chunks.length) {
          clearTtsKeepAlive();
          utterRef.current = null;
          return;
        }
        const utter = new SpeechSynthesisUtterance(chunks[index]);
        utter.lang = targetLang;
        const matchedVoice = pickSpeechVoice(targetLang);
        if (matchedVoice) {
          utter.voice = matchedVoice;
        }
        utter.rate = language === "te" ? 0.92 : 0.98;
        utter.pitch = 1.0;
        utter.onend = () => speakNext(index + 1);
        utter.onerror = () => {
          clearTtsKeepAlive();
          utterRef.current = null;
        };
        utterRef.current = utter;
        window.speechSynthesis.speak(utter);
      };

      // Keep Chromium speechSynthesis alive across long prompts
      ttsKeepAliveRef.current = window.setInterval(() => {
        if ("speechSynthesis" in window && window.speechSynthesis.speaking) {
          window.speechSynthesis.resume();
        }
      }, 4000);

      speakNext(0);
    },
    [clearTtsKeepAlive, pickSpeechVoice, splitSpeechChunks]
  );

  const speakPrompt = useCallback(
    (text: string, audioBase64?: string | null, language?: string) => {
      stopPlayback();
      if (!text) return;
      if (audioBase64) {
        try {
          const binary = atob(audioBase64);
          const bytes = new Uint8Array(binary.length);
          for (let i = 0; i < binary.length; i++) {
            bytes[i] = binary.charCodeAt(i);
          }
          const blob = new Blob([bytes], { type: "audio/mpeg" });
          const url = URL.createObjectURL(blob);
          audioUrlRef.current = url;

          const audio = new Audio(url);
          audioRef.current = audio;
          audio.onended = () => {
            if (audioUrlRef.current === url) {
              URL.revokeObjectURL(url);
              audioUrlRef.current = null;
            }
            if (audioRef.current === audio) {
              audioRef.current = null;
            }
          };
          audio.onerror = () => {
            stopPlayback();
            speakBrowserTts(text, language);
          };
          audio.play().catch(() => {
            stopPlayback();
            speakBrowserTts(text, language);
          });
          return;
        } catch {
          stopPlayback();
        }
      }
      speakBrowserTts(text, language);
    },
    [speakBrowserTts, stopPlayback]
  );

  const startCall = useCallback(
    async (options?: {
      speak?: boolean;
      mobileOverride?: string;
      initialLanguage?: LanguageCode;
    }) => {
      const mobile = (options?.mobileOverride ?? callerMobile).trim();
      const exec = async () => {
        stopPlayback();
        setError(null);
        setLoading(true);
        setDigits("");
        setBookingDetail(null);
        setDealerInventory([]);
        try {
          let res = await api.post<CallSessionState>("/demo/calls/start", {
            caller_mobile: mobile || null,
          });
          if (
            options?.initialLanguage &&
            res.status === "ACTIVE" &&
            res.state === "LANGUAGE_SELECTION"
          ) {
            const langDigits: Record<LanguageCode, string> = {
              te: "1",
              en: "2",
              hi: "3",
            };
            res = await api.post<CallSessionState>(`/demo/calls/${res.id}/input`, {
              digits: langDigits[options.initialLanguage],
            });
          }
          setCallState(res);
          setBackendUnreachable(false);
          loadRecentCalls();
          if (options?.speak) {
            speakPrompt(res.prompt_text, res.audio_base64, res.language);
          }
          return res;
        } catch (err: unknown) {
          const message =
            err instanceof Error ? err.message : "Failed to start call";
          if (err instanceof TypeError) {
            setBackendUnreachable(true);
          }
          setError(message);
          return null;
        } finally {
          setLoading(false);
        }
      };
      lastRetryRef.current = async () => {
        await exec();
      };
      return exec();
    },
    [callerMobile, loadRecentCalls, speakPrompt, stopPlayback]
  );

  const endCall = useCallback(
    async (options?: { speak?: boolean }) => {
      if (!callState) return null;
      const targetId = callState.id;
      const exec = async () => {
        stopPlayback();
        setError(null);
        setLoading(true);
        try {
          const res = await api.post<CallSessionState>(
            `/demo/calls/${targetId}/end`
          );
          setCallState(res);
          setBackendUnreachable(false);
          loadRecentCalls();
          if (options?.speak && res.prompt_text) {
            speakPrompt(res.prompt_text, res.audio_base64, res.language);
          }
          return res;
        } catch (err: unknown) {
          const message =
            err instanceof Error ? err.message : "Failed to end call";
          setError(message);
          return null;
        } finally {
          setLoading(false);
        }
      };
      lastRetryRef.current = async () => {
        await exec();
      };
      return exec();
    },
    [callState, loadRecentCalls, speakPrompt, stopPlayback]
  );

  const submitDigits = useCallback(
    async (inputDigits?: string, options?: { speak?: boolean }) => {
      if (!callState || callState.status !== "ACTIVE") return null;
      const toSend = (inputDigits ?? digits).trim();
      if (!toSend) return null;
      const targetId = callState.id;

      const exec = async () => {
        stopPlayback();
        setError(null);
        setLoading(true);
        try {
          const res = await api.post<CallSessionState>(
            `/demo/calls/${targetId}/input`,
            { digits: toSend }
          );
          setCallState(res);
          setDigits("");
          setBackendUnreachable(false);
          loadRecentCalls();
          if (options?.speak) {
            speakPrompt(res.prompt_text, res.audio_base64, res.language);
          }
          return res;
        } catch (err: unknown) {
          const message =
            err instanceof Error ? err.message : "Failed to send keypad input";
          if (err instanceof TypeError) {
            setBackendUnreachable(true);
          }
          setError(message);
          return null;
        } finally {
          setLoading(false);
        }
      };
      lastRetryRef.current = async () => {
        await exec();
      };
      return exec();
    },
    [callState, digits, loadRecentCalls, speakPrompt]
  );

  const resetToIdle = useCallback(() => {
    stopPlayback();
    setCallState(null);
    setDigits("");
    setError(null);
    setBookingDetail(null);
    setDealerInventory([]);
    setLands([]);
    lastRetryRef.current = null;
  }, [stopPlayback]);

  const retryLastAction = useCallback(async () => {
    if (lastRetryRef.current) {
      await lastRetryRef.current();
    } else {
      await loadCatalogsAndCheckHealth();
    }
  }, [loadCatalogsAndCheckHealth]);

  return {
    callerMobile,
    setCallerMobile,
    digits,
    setDigits,
    callState,
    setCallState,
    loading,
    error,
    setError,
    backendUnreachable,
    recentCalls,
    loadRecentCalls,
    lands,
    bookingDetail,
    dealerInventory,
    crops,
    fertilizers,
    speechEndpointSupported,
    speakPrompt,
    stopPlayback,
    startCall,
    endCall,
    submitDigits,
    resetToIdle,
    retryLastAction,
    loadCatalogsAndCheckHealth,
  };
}
