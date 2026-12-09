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
  }, [loadCatalogsAndCheckHealth, loadRecentCalls]);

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

  const speakPrompt = useCallback(
    (text: string, audioBase64?: string | null, language?: string) => {
      if (!text) return;
      if (audioBase64) {
        const audio = new Audio(`data:audio/mpeg;base64,${audioBase64}`);
        audio.play().catch(() => {});
        return;
      }
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
        const utter = new SpeechSynthesisUtterance(text);
        const langMap: Record<string, string> = {
          te: "te-IN",
          hi: "hi-IN",
          en: "en-IN",
        };
        utter.lang = langMap[language || "en"] || "en-IN";
        utter.rate = 0.95;
        window.speechSynthesis.speak(utter);
      }
    },
    []
  );

  const startCall = useCallback(
    async (options?: {
      speak?: boolean;
      mobileOverride?: string;
      initialLanguage?: LanguageCode;
    }) => {
      const mobile = (options?.mobileOverride ?? callerMobile).trim();
      const exec = async () => {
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
    [callerMobile, loadRecentCalls, speakPrompt]
  );

  const endCall = useCallback(async () => {
    if (!callState) return null;
    const targetId = callState.id;
    const exec = async () => {
      setError(null);
      setLoading(true);
      try {
        const res = await api.post<CallSessionState>(
          `/demo/calls/${targetId}/end`
        );
        setCallState(res);
        setBackendUnreachable(false);
        loadRecentCalls();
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
  }, [callState, loadRecentCalls]);

  const submitDigits = useCallback(
    async (inputDigits?: string, options?: { speak?: boolean }) => {
      if (!callState || callState.status !== "ACTIVE") return null;
      const toSend = (inputDigits ?? digits).trim();
      if (!toSend) return null;
      const targetId = callState.id;

      const exec = async () => {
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
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setCallState(null);
    setDigits("");
    setError(null);
    setBookingDetail(null);
    setDealerInventory([]);
    setLands([]);
    lastRetryRef.current = null;
  }, []);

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
    startCall,
    endCall,
    submitDigits,
    resetToIdle,
    retryLastAction,
    loadCatalogsAndCheckHealth,
  };
}
