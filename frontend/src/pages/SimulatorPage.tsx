import React, { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Delete,
  MessageSquare,
  PhoneCall,
  PhoneOff,
  RotateCcw,
  Send,
  Volume2,
} from "lucide-react";
import { api } from "../services/api";
import type {
  Booking,
  CallSessionState,
  DealerInventory,
  LandParcel,
} from "../types";

const PRESET_SCENARIOS = [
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

const KEYPAD_BUTTONS = ["1", "2", "3", "4", "5", "6", "7", "8", "9", "*", "0", "#"];

export const SimulatorPage: React.FC = () => {
  const [callerMobile, setCallerMobile] = useState("9876543210");
  const [digits, setDigits] = useState("");
  const [callState, setCallState] = useState<CallSessionState | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [autoSpeak, setAutoSpeak] = useState(true);
  const [recentCalls, setRecentCalls] = useState<CallSessionState[]>([]);
  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioUrlRef = useRef<string | null>(null);
  const utterRef = useRef<SpeechSynthesisUtterance | null>(null);
  const ttsKeepAliveRef = useRef<number | null>(null);
  const speechSeqRef = useRef(0);

  const [lands, setLands] = useState<LandParcel[]>([]);
  const [bookingDetail, setBookingDetail] = useState<Booking | null>(null);
  const [dealerInventory, setDealerInventory] = useState<DealerInventory[]>([]);

  const loadRecentCalls = async () => {
    try {
      const list = await api.get<CallSessionState[]>("/demo/calls");
      setRecentCalls(list.slice(0, 8));
    } catch {
      // ignore initial errors if backend is starting
    }
  };

  useEffect(() => {
    loadRecentCalls();
    if ("speechSynthesis" in window) {
      const loadVoices = () => window.speechSynthesis.getVoices();
      loadVoices();
      window.speechSynthesis.addEventListener?.("voiceschanged", loadVoices);
      return () => {
        window.speechSynthesis.removeEventListener?.("voiceschanged", loadVoices);
        stopPlayback();
      };
    }
    return () => {
      stopPlayback();
    };
  }, []);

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

  const clearTtsKeepAlive = () => {
    if (ttsKeepAliveRef.current !== null) {
      window.clearInterval(ttsKeepAliveRef.current);
      ttsKeepAliveRef.current = null;
    }
  };

  const stopPlayback = () => {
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
  };

  const pickSpeechVoice = (targetLang: string): SpeechSynthesisVoice | null => {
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
  };

  const splitSpeechChunks = (text: string): string[] => {
    const cleaned = text.replace(/\s+/g, " ").trim();
    if (!cleaned) return [];
    const parts = cleaned
      .split(/(?<=[.?!।])\s+/)
      .map((s) => s.trim())
      .filter(Boolean);
    return parts.length ? parts : [cleaned];
  };

  const speakBrowserTts = (text: string, language?: string) => {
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
  };

  const speakPrompt = (text: string, audioBase64?: string | null, language?: string) => {
    stopPlayback();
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
  };

  const handleStartCall = async () => {
    stopPlayback();
    setError(null);
    setLoading(true);
    setDigits("");
    setBookingDetail(null);
    setDealerInventory([]);
    try {
      const res = await api.post<CallSessionState>("/demo/calls/start", {
        caller_mobile: callerMobile.trim() || null,
      });
      setCallState(res);
      if (autoSpeak && res.prompt_text) {
        speakPrompt(res.prompt_text, res.audio_base64, res.language);
      }
      loadRecentCalls();
    } catch (err: any) {
      setError(err.message || "Failed to start call");
    } finally {
      setLoading(false);
    }
  };

  const handleEndCall = async () => {
    if (!callState) return;
    stopPlayback();
    setLoading(true);
    try {
      const res = await api.post<CallSessionState>(`/demo/calls/${callState.id}/end`);
      setCallState(res);
      if (autoSpeak && res.prompt_text) {
        speakPrompt(res.prompt_text, res.audio_base64, res.language);
      }
      loadRecentCalls();
    } catch (err: any) {
      setError(err.message || "Failed to end call");
    } finally {
      setLoading(false);
    }
  };

  const submitDigits = async (inputDigits?: string) => {
    if (!callState || callState.status !== "ACTIVE") return;
    const toSend = (inputDigits ?? digits).trim();
    if (!toSend) return;
    setError(null);
    setLoading(true);
    try {
      const res = await api.post<CallSessionState>(
        `/demo/calls/${callState.id}/input`,
        { digits: toSend }
      );
      setCallState(res);
      setDigits("");
      if (autoSpeak && res.prompt_text) {
        speakPrompt(res.prompt_text, res.audio_base64, res.language);
      }
      loadRecentCalls();
    } catch (err: any) {
      setError(err.message || "Failed to send keypad input");
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (key: string) => {
    if (!callState || callState.status !== "ACTIVE") return;
    if (key === "#") {
      if (digits.trim()) {
        submitDigits(digits);
      }
      return;
    }
    if (key === "*") {
      setDigits("");
      return;
    }
    const next = digits + key;
    setDigits(next);
  };

  const selectedLand = lands.find((l) => l.id === callState?.selected_land_id);
  const eligibility = callState?.context_json?.eligibility;
  const farmerSms = bookingDetail?.notifications.find((n) => n.recipient_type === "FARMER");
  const dealerSms = bookingDetail?.notifications.find((n) => n.recipient_type === "DEALER");

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold text-slate-900">
            Telephone IVR & Voice Agent Simulator
          </h2>
          <p className="text-sm text-slate-600">
            Executes the exact FastAPI CallOrchestratorService, DTMF state machine, and PostgreSQL transactions used by Exotel.
          </p>
        </div>
        {callState && (
          <div className="flex items-center gap-2">
            <span
              className={`px-3 py-1 rounded-full text-xs font-semibold ${
                callState.status === "ACTIVE"
                  ? "bg-emerald-100 text-emerald-800"
                  : callState.status === "COMPLETED"
                  ? "bg-blue-100 text-blue-800"
                  : "bg-rose-100 text-rose-800"
              }`}
            >
              Call: {callState.status}
            </span>
            <span className="px-3 py-1 rounded-full bg-slate-200 text-slate-800 text-xs font-mono">
              {callState.state}
            </span>
          </div>
        )}
      </div>

      {/* Scenario Quick Presets */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-2.5">
          Judge Quick-Test Farmer Scenarios
        </div>
        <div className="flex flex-wrap gap-2">
          {PRESET_SCENARIOS.map((sc) => (
            <button
              key={sc.label}
              type="button"
              onClick={() => setCallerMobile(sc.mobile)}
              title={sc.note}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition ${
                callerMobile === sc.mobile
                  ? "bg-emerald-50 border-emerald-500 text-emerald-800"
                  : "bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100"
              }`}
            >
              {sc.label} ({sc.mobile})
            </button>
          ))}
        </div>
      </div>

      {error && (
        <div className="p-3 rounded-lg bg-red-50 border border-red-200 text-red-700 text-sm">
          {error}
        </div>
      )}

      {/* Main Split: LEFT Conversation & Voice Response | RIGHT Keypad */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* LEFT SIDE */}
        <div className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl shadow-sm flex flex-col overflow-hidden">
          <div className="p-4 border-b border-slate-200 bg-slate-50 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center">
                <PhoneCall className="w-5 h-5" />
              </div>
              <div>
                <div className="text-xs text-slate-500">Incoming Caller Mobile</div>
                <input
                  value={callerMobile}
                  onChange={(e) => setCallerMobile(e.target.value)}
                  placeholder="Enter 10-digit mobile (or leave blank)"
                  className="font-mono font-semibold text-sm text-slate-900 bg-white border border-slate-300 rounded px-2 py-0.5 mt-0.5 w-48"
                />
              </div>
            </div>
            <div className="text-right text-xs text-slate-500">
              <div>Call SID: <span className="font-mono text-slate-800">{callState?.call_sid || "—"}</span></div>
              <div>Voice Adapter: <span className="font-semibold text-emerald-700">{callState?.voice_mode || "mock"}</span></div>
            </div>
          </div>

          {/* Current Voice Agent Response */}
          <div className="p-4 bg-emerald-50 border-b border-emerald-100">
            <div className="flex items-center justify-between mb-1.5">
              <span className="text-xs font-bold uppercase tracking-wider text-emerald-800">
                Current Voice-Agent Prompt ({callState?.language?.toUpperCase() || "EN"})
              </span>
              <div className="flex items-center gap-2">
                <label className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-900 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={autoSpeak}
                    onChange={(e) => {
                      const next = e.target.checked;
                      setAutoSpeak(next);
                      if (!next) stopPlayback();
                    }}
                    className="rounded border-emerald-400 text-emerald-600 focus:ring-emerald-500"
                  />
                  Auto-Speak
                </label>
                {callState?.prompt_text && (
                  <button
                    type="button"
                    onClick={() =>
                      speakPrompt(callState.prompt_text, callState.audio_base64, callState.language)
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-medium"
                  >
                    <Volume2 className="w-3.5 h-3.5" />
                    Play Audio
                  </button>
                )}
              </div>
            </div>
            <p className="text-sm text-emerald-950 leading-relaxed font-medium">
              {callState?.prompt_text ||
                'Click "Start Call" on the keypad panel to simulate an incoming farmer telephone call.'}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {callState?.dev_otp_hint && !callState.otp_verified && callState.status === "ACTIVE" && (
                <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded bg-amber-100 text-amber-900 text-xs font-semibold">
                  Dev Mock OTP: <span className="font-mono">{callState.dev_otp_hint}</span>
                </div>
              )}
              {callState?.state === "OTP_VERIFICATION" && callState.status === "ACTIVE" && (
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded bg-slate-100 text-slate-800 text-xs font-semibold">
                  OTP Attempts Left:{" "}
                  <span className="font-mono">
                    {Math.max(0, 3 - (callState.otp_attempts ?? 0))} / 3
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Live Conversation Transcript */}
          <div className="p-4 flex-1 max-h-80 overflow-y-auto space-y-3 bg-white">
            {(!callState || callState.transcript_json.length === 0) && (
              <div className="text-sm text-slate-400 text-center py-8">
                Conversation transcript will appear here once the call starts.
              </div>
            )}
            {callState?.transcript_json.map((entry, idx) => (
              <div
                key={idx}
                className={`flex ${
                  entry.speaker === "FARMER" ? "justify-end" : "justify-start"
                }`}
              >
                <div
                  className={`max-w-[85%] rounded-xl px-3.5 py-2 text-sm ${
                    entry.speaker === "FARMER"
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-800 border border-slate-200"
                  }`}
                >
                  <div className="text-[10px] uppercase tracking-wider opacity-70 mb-0.5">
                    {entry.speaker} • {entry.state}
                  </div>
                  <div>{entry.text}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* RIGHT SIDE: DTMF Keypad */}
        <div className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl shadow-sm p-5 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-slate-900">DTMF Telephone Keypad</span>
              <span className="text-xs text-slate-500">Press digits then Submit (or #)</span>
            </div>

            <div className="bg-slate-900 text-emerald-400 font-mono text-2xl tracking-widest rounded-xl px-4 py-3 mb-4 flex items-center justify-between min-h-[56px]">
              <span>{digits || "—"}</span>
              {digits && (
                <button
                  type="button"
                  onClick={() => setDigits((d) => d.slice(0, -1))}
                  className="text-slate-400 hover:text-white"
                  title="Backspace"
                >
                  <Delete className="w-5 h-5" />
                </button>
              )}
            </div>

            <div className="grid grid-cols-3 gap-2.5 mb-4">
              {KEYPAD_BUTTONS.map((k) => (
                <button
                  key={k}
                  type="button"
                  disabled={!callState || callState.status !== "ACTIVE" || loading}
                  onClick={() => handleKeyPress(k)}
                  className="h-14 rounded-xl border border-slate-200 bg-slate-50 hover:bg-emerald-50 hover:border-emerald-400 active:scale-95 text-lg font-bold text-slate-800 transition disabled:opacity-40"
                >
                  {k}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-2.5 mb-4">
              <button
                type="button"
                disabled={!digits || loading}
                onClick={() => setDigits("")}
                className="py-2.5 px-4 rounded-xl border border-slate-300 text-slate-700 font-semibold text-sm hover:bg-slate-100 disabled:opacity-40 flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4" />
                Clear
              </button>
              <button
                type="button"
                disabled={!callState || callState.status !== "ACTIVE" || !digits || loading}
                onClick={() => submitDigits()}
                className="py-2.5 px-4 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-semibold text-sm disabled:opacity-40 flex items-center justify-center gap-1.5"
              >
                <Send className="w-4 h-4" />
                Submit DTMF
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-slate-200 grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={loading}
              onClick={handleStartCall}
              className="py-3 px-4 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-semibold text-sm flex items-center justify-center gap-2"
            >
              <PhoneCall className="w-4 h-4" />
              {callState?.status === "ACTIVE" ? "New Call" : "Start Call"}
            </button>
            <button
              type="button"
              disabled={!callState || callState.status !== "ACTIVE" || loading}
              onClick={handleEndCall}
              className="py-3 px-4 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-semibold text-sm disabled:opacity-40 flex items-center justify-center gap-2"
            >
              <PhoneOff className="w-4 h-4" />
              End Call
            </button>
          </div>
        </div>
      </div>

      {/* BELOW: Live Authenticated Farmer, Land, Crop, Eligibility, Booking & SMS Previews */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold uppercase text-slate-500 mb-1">
            Authenticated Farmer
          </div>
          {callState?.otp_verified && callState.context_json?.farmer_name ? (
            <div>
              <div className="font-bold text-slate-900">
                {callState.context_json.farmer_name}
              </div>
              <div className="text-xs text-slate-600 font-mono">
                {callState.context_json.farmer_registration_id}
              </div>
            </div>
          ) : (
            <div className="text-sm text-slate-400">Pending OTP verification</div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold uppercase text-slate-500 mb-1">
            Selected Land Parcel
          </div>
          {selectedLand ? (
            <div>
              <div className="font-bold text-slate-900">
                Survey #{selectedLand.survey_number}
              </div>
              <div className="text-xs text-slate-600">
                {selectedLand.acreage} acres • {selectedLand.village}
              </div>
            </div>
          ) : (
            <div className="text-sm text-slate-400">Not selected yet</div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold uppercase text-slate-500 mb-1">
            Seasonal Crop
          </div>
          {callState?.context_json?.crop_name ? (
            <div>
              <div className="font-bold text-slate-900">
                {callState.context_json.crop_name}
              </div>
              <div className="text-xs text-slate-600">
                Season: {callState.context_json.season_code || "KHARIF_2026"}
              </div>
            </div>
          ) : (
            <div className="text-sm text-slate-400">Not declared/selected yet</div>
          )}
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4">
          <div className="text-xs font-semibold uppercase text-slate-500 mb-1">
            Eligibility (Illustrative)
          </div>
          {eligibility ? (
            <div>
              <div className="font-bold text-emerald-700">
                {eligibility.remaining_bags} remaining bags
              </div>
              <div className="text-xs text-slate-600">
                Eligible: {eligibility.eligible_bags} | Booked: {eligibility.confirmed_booked_bags}
              </div>
            </div>
          ) : (
            <div className="text-sm text-slate-400">Pending fertilizer selection</div>
          )}
        </div>
      </div>

      {/* Post-Booking Confirmation, Updated Dealer Inventory & SMS Previews */}
      {bookingDetail && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-6 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-7 h-7 text-emerald-600" />
              <div>
                <h3 className="text-lg font-bold text-emerald-950">
                  Booking Confirmed: {bookingDetail.booking_reference}
                </h3>
                <p className="text-sm text-emerald-800">
                  {bookingDetail.quantity_bags} bags of {bookingDetail.fertilizer_name} assigned to{" "}
                  <b>{bookingDetail.dealer_name}</b>
                </p>
              </div>
            </div>
            <div className="text-sm bg-white px-4 py-2 rounded-xl border border-emerald-200">
              Remaining Eligibility after booking:{" "}
              <b className="text-emerald-700">
                {Math.max(
                  0,
                  (eligibility?.remaining_bags ?? bookingDetail.quantity_bags) -
                    bookingDetail.quantity_bags
                )}{" "}
                bags
              </b>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div className="bg-white rounded-xl border border-emerald-200 p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase text-slate-500 mb-2">
                <MessageSquare className="w-4 h-4 text-emerald-600" />
                Farmer SMS Preview ({farmerSms?.recipient_mobile})
              </div>
              <pre className="text-xs text-slate-800 whitespace-pre-wrap font-sans leading-relaxed">
                {farmerSms?.message_text || "Pending"}
              </pre>
            </div>

            <div className="bg-white rounded-xl border border-emerald-200 p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase text-slate-500 mb-2">
                <MessageSquare className="w-4 h-4 text-blue-600" />
                Dealer SMS Preview ({dealerSms?.recipient_mobile})
              </div>
              <pre className="text-xs text-slate-800 whitespace-pre-wrap font-sans leading-relaxed">
                {dealerSms?.message_text || "Pending"}
              </pre>
            </div>

            <div className="bg-white rounded-xl border border-emerald-200 p-4">
              <div className="text-xs font-bold uppercase text-slate-500 mb-2">
                Updated Dealer Inventory ({bookingDetail.dealer_name})
              </div>
              <div className="space-y-2">
                {dealerInventory.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between text-xs border-b border-slate-100 pb-1.5"
                  >
                    <span className="font-semibold text-slate-800">
                      {inv.fertilizer?.name || `Fertilizer #${inv.fertilizer_id}`}
                    </span>
                    <span className="text-slate-600">
                      Avail: <b className="text-emerald-700">{inv.available_stock}</b> / Total:{" "}
                      {inv.total_stock} (Res: {inv.reserved_stock})
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Recent Simulator Call History */}
      <div className="bg-white border border-slate-200 rounded-xl p-4">
        <div className="text-xs font-semibold uppercase text-slate-500 mb-3">
          Recent Simulated Calls
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-xs text-left">
            <thead>
              <tr className="border-b border-slate-200 text-slate-500">
                <th className="py-2 pr-4">Call SID</th>
                <th className="py-2 pr-4">Caller Mobile</th>
                <th className="py-2 pr-4">Language</th>
                <th className="py-2 pr-4">State</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody>
              {recentCalls.map((c) => (
                <tr key={c.id} className="border-b border-slate-100">
                  <td className="py-2 pr-4 font-mono">{c.call_sid}</td>
                  <td className="py-2 pr-4">{c.caller_mobile || "Unavailable"}</td>
                  <td className="py-2 pr-4 uppercase">{c.language}</td>
                  <td className="py-2 pr-4 font-mono">{c.state}</td>
                  <td className="py-2 pr-4 font-semibold">{c.status}</td>
                  <td className="py-2">
                    <button
                      type="button"
                      onClick={() => {
                        stopPlayback();
                        setCallState(c);
                      }}
                      className="text-emerald-700 hover:underline font-medium"
                    >
                      Inspect
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
