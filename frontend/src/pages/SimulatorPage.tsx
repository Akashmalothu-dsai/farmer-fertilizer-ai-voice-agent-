<<<<<<< HEAD
import React, { useEffect, useRef, useState } from "react";
=======
import React from "react";
>>>>>>> 1c00bcaf20deb7e8509038cd08b75dad0550f556
import {
  CheckCircle2,
  MessageSquare,
  PhoneCall,
  PhoneOff,
  Volume2,
} from "lucide-react";
import {
  Button,
  Card,
  DataTable,
  Dialpad,
  DigitReadout,
  Notice,
  StatusPill,
} from "../components/ui";
import { PRESET_SCENARIOS, useCallSession } from "../hooks/useCallSession";

export const SimulatorPage: React.FC = () => {
<<<<<<< HEAD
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
=======
  const {
    callerMobile,
    setCallerMobile,
    digits,
    setDigits,
    callState,
    setCallState,
    loading,
    error,
    recentCalls,
    lands,
    bookingDetail,
    dealerInventory,
    speakPrompt,
    startCall,
    endCall,
    submitDigits,
  } = useCallSession();
>>>>>>> 1c00bcaf20deb7e8509038cd08b75dad0550f556

  const handleKeyPress = (key: string) => {
    if (!callState || callState.status !== "ACTIVE") return;
    if (key === "#") {
<<<<<<< HEAD
      if (digits.trim()) {
        submitDigits(digits);
      }
=======
      void submitDigits(digits || "#");
>>>>>>> 1c00bcaf20deb7e8509038cd08b75dad0550f556
      return;
    }
    if (key === "*") {
      setDigits("");
      return;
    }
    setDigits((prev) => prev + key);
  };

  const selectedLand = lands.find((l) => l.id === callState?.selected_land_id);
  const eligibility = callState?.context_json?.eligibility;
  const farmerSms = bookingDetail?.notifications.find((n) => n.recipient_type === "FARMER");
  const dealerSms = bookingDetail?.notifications.find((n) => n.recipient_type === "DEALER");

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-[22px] font-bold text-ink">Call Console</h1>
          <p className="text-[14px] text-ink-2">
            Operator DTMF simulator calling the exact FastAPI CallOrchestratorService and PostgreSQL transactions.
          </p>
        </div>
        {callState && (
          <div className="flex flex-wrap items-center gap-2">
            <StatusPill
              tone={
                callState.status === "ACTIVE"
                  ? "brand"
                  : callState.status === "COMPLETED"
                  ? "neutral"
                  : "danger"
              }
              icon={
                callState.status === "ACTIVE" ? (
                  <PhoneCall className="w-3.5 h-3.5" />
                ) : (
                  <PhoneOff className="w-3.5 h-3.5" />
                )
              }
            >
              Call: {callState.status}
            </StatusPill>
            <span className="px-3 py-1 rounded-full bg-surface-2 border border-line text-ink font-mono text-[13px]">
              {callState.state}
            </span>
          </div>
        )}
      </div>

      <Card padding="md" className="space-y-2.5">
        <div className="text-[13px] font-semibold text-ink-2">Quick-Test Farmer Scenarios</div>
        <div className="flex flex-wrap gap-2">
          {PRESET_SCENARIOS.map((sc) => (
            <button
              key={sc.label}
              type="button"
              onClick={() => setCallerMobile(sc.mobile)}
              title={sc.note}
              className={`min-h-[40px] px-3 py-1.5 rounded-lg text-[13px] font-semibold border transition-colors cursor-pointer ${
                callerMobile === sc.mobile
                  ? "bg-brand-soft border-brand text-brand"
                  : "bg-surface-2 border-line text-ink hover:bg-line/40"
              }`}
            >
              {sc.label} ({sc.mobile})
            </button>
          ))}
        </div>
      </Card>

      {error && <Notice tone="error">{error}</Notice>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <Card padding="none" className="lg:col-span-7 overflow-hidden flex flex-col">
          <div className="p-4 border-b border-line bg-surface-2 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="h-10 w-10 rounded-full bg-brand-soft text-brand flex items-center justify-center shrink-0">
                <PhoneCall className="w-5 h-5" aria-hidden="true" />
              </div>
              <div>
                <label htmlFor="console-caller-mobile" className="block text-[13px] text-ink-2">
                  Incoming Caller Mobile
                </label>
                <input
                  id="console-caller-mobile"
                  value={callerMobile}
                  onChange={(e) => setCallerMobile(e.target.value)}
                  placeholder="Enter 10-digit mobile"
                  className="font-mono font-semibold text-[14px] text-ink bg-surface border border-line rounded-lg px-2.5 py-1 mt-0.5 w-48 min-h-[40px]"
                />
              </div>
            </div>
            <div className="text-right text-[13px] text-ink-2">
              <div>
                Call SID: <span className="font-mono text-ink">{callState?.call_sid || "—"}</span>
              </div>
              <div>
                Voice Adapter:{" "}
                <span className="font-semibold text-brand">{callState?.voice_mode || "mock"}</span>
              </div>
            </div>
          </div>

          <div className="p-4 bg-brand-soft/60 border-b border-line space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-brand">
                Voice Prompt ({callState?.language?.toUpperCase() || "EN"})
              </span>
<<<<<<< HEAD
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
=======
              {callState?.prompt_text && (
                <Button
                  variant="primary"
                  size="md"
                  onClick={() =>
                    speakPrompt(callState.prompt_text, callState.audio_base64, callState.language)
                  }
                >
                  <Volume2 className="w-4 h-4" aria-hidden="true" />
                  <span>Play Audio</span>
                </Button>
              )}
>>>>>>> 1c00bcaf20deb7e8509038cd08b75dad0550f556
            </div>
            <p className="text-[15px] text-ink leading-[1.7] font-medium">
              {callState?.prompt_text ||
                'Click "Start Call" on the keypad panel to simulate an incoming farmer telephone call.'}
            </p>
            <div className="flex flex-wrap items-center gap-2">
              {callState?.dev_otp_hint && !callState.otp_verified && callState.status === "ACTIVE" && (
                <StatusPill tone="warn" icon={<MessageSquare className="w-3.5 h-3.5" />}>
                  Dev Mock OTP: <span className="font-mono">{callState.dev_otp_hint}</span>
                </StatusPill>
              )}
              {callState?.state === "OTP_VERIFICATION" && callState.status === "ACTIVE" && (
                <StatusPill tone="neutral" icon={<PhoneCall className="w-3.5 h-3.5" />}>
                  OTP Attempts Left: {Math.max(0, 3 - (callState.otp_attempts ?? 0))} / 3
                </StatusPill>
              )}
            </div>
          </div>

          <div className="p-4 flex-1 max-h-80 overflow-y-auto space-y-3 bg-surface">
            {(!callState || callState.transcript_json.length === 0) && (
              <div className="text-[14px] text-ink-2 text-center py-8">
                Conversation transcript will appear here once the call starts.
              </div>
            )}
            {callState?.transcript_json.map((entry, idx) => (
              <div
                key={idx}
                className={`flex ${entry.speaker === "FARMER" ? "justify-end" : "justify-start"}`}
              >
                <div
                  className={`max-w-[85%] rounded-lg px-3.5 py-2 text-[13px] ${
                    entry.speaker === "FARMER"
                      ? "bg-brand text-white"
                      : "bg-surface-2 text-ink border border-line"
                  }`}
                >
                  <div className="text-[12px] opacity-80 mb-0.5 font-mono">
                    {entry.speaker} ({entry.state})
                  </div>
                  <div className="leading-relaxed">{entry.text}</div>
                </div>
              </div>
            ))}
          </div>
        </Card>

        <div className="lg:col-span-5 space-y-4">
          <DigitReadout
            label="DTMF Input Buffer"
            value={digits}
            onBackspace={() => setDigits((d) => d.slice(0, -1))}
            backspaceLabel="Backspace"
          />

          <Dialpad
            onKeyPress={handleKeyPress}
            onClear={() => setDigits("")}
            onSubmit={() => void submitDigits()}
            disabled={!callState || callState.status !== "ACTIVE" || loading}
            canClear={Boolean(digits)}
            canSubmit={Boolean(callState && callState.status === "ACTIVE" && digits)}
            loading={loading}
            hintText="Press digits then Submit (or #)"
            clearLabel="Clear"
            sendLabel="Submit DTMF"
          />

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <Button
              variant="primary"
              size="md"
              loading={loading}
              onClick={() => void startCall()}
              className="w-full"
            >
              {!loading && <PhoneCall className="w-4 h-4" aria-hidden="true" />}
              <span>{callState?.status === "ACTIVE" ? "New Call" : "Start Call"}</span>
            </Button>
            <Button
              variant="danger"
              size="md"
              disabled={!callState || callState.status !== "ACTIVE" || loading}
              onClick={() => void endCall()}
              className="w-full"
            >
              <PhoneOff className="w-4 h-4" aria-hidden="true" />
              <span>End Call</span>
            </Button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <Card padding="md">
          <div className="text-[13px] font-semibold text-ink-2 mb-1">Authenticated Farmer</div>
          {callState?.otp_verified && callState.context_json?.farmer_name ? (
            <div>
              <div className="font-semibold text-ink">{callState.context_json.farmer_name}</div>
              <div className="text-[13px] text-ink-2 font-mono">
                {callState.context_json.farmer_registration_id}
              </div>
            </div>
          ) : (
            <div className="text-[13px] text-ink-2">Pending OTP verification</div>
          )}
        </Card>

        <Card padding="md">
          <div className="text-[13px] font-semibold text-ink-2 mb-1">Selected Land Parcel</div>
          {selectedLand ? (
            <div>
              <div className="font-semibold text-ink">Survey #{selectedLand.survey_number}</div>
              <div className="text-[13px] text-ink-2">
                {selectedLand.acreage} acres, {selectedLand.village}
              </div>
            </div>
          ) : (
            <div className="text-[13px] text-ink-2">Not selected yet</div>
          )}
        </Card>

        <Card padding="md">
          <div className="text-[13px] font-semibold text-ink-2 mb-1">Seasonal Crop</div>
          {callState?.context_json?.crop_name ? (
            <div>
              <div className="font-semibold text-ink">{callState.context_json.crop_name}</div>
              <div className="text-[13px] text-ink-2">
                Season: {callState.context_json.season_code || "KHARIF_2026"}
              </div>
            </div>
          ) : (
            <div className="text-[13px] text-ink-2">Not declared yet</div>
          )}
        </Card>

        <Card padding="md">
          <div className="text-[13px] font-semibold text-ink-2 mb-1">Eligibility</div>
          {eligibility ? (
            <div>
              <div className="font-semibold text-brand">
                {eligibility.remaining_bags} remaining bags
              </div>
              <div className="text-[13px] text-ink-2">
                Eligible: {eligibility.eligible_bags} | Booked: {eligibility.confirmed_booked_bags}
              </div>
            </div>
          ) : (
            <div className="text-[13px] text-ink-2">Pending fertilizer selection</div>
          )}
        </Card>
      </div>

      {bookingDetail && (
        <Card tone="brandSoft" padding="lg" className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <CheckCircle2 className="w-7 h-7 text-brand shrink-0" aria-hidden="true" />
              <div>
                <h2 className="font-display text-[18px] font-bold text-ink">
                  Booking Confirmed: {bookingDetail.booking_reference}
                </h2>
                <p className="text-[14px] text-ink-2">
                  {bookingDetail.quantity_bags} bags of {bookingDetail.fertilizer_name} assigned to{" "}
                  <strong className="text-ink">{bookingDetail.dealer_name}</strong>
                </p>
              </div>
            </div>
            <div className="text-[13px] bg-surface px-4 py-2 rounded-lg border border-line">
              Remaining Eligibility:{" "}
              <strong className="text-brand">
                {Math.max(
                  0,
                  (eligibility?.remaining_bags ?? bookingDetail.quantity_bags) -
                    bookingDetail.quantity_bags
                )}{" "}
                bags
              </strong>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <Card padding="md">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-ink-2 mb-2">
                <MessageSquare className="w-4 h-4 text-brand" aria-hidden="true" />
                <span>Farmer SMS ({farmerSms?.recipient_mobile})</span>
              </div>
              <pre className="text-[13px] text-ink whitespace-pre-wrap font-sans leading-relaxed">
                {farmerSms?.message_text || "Pending"}
              </pre>
            </Card>

            <Card padding="md">
              <div className="flex items-center gap-2 text-[13px] font-semibold text-ink-2 mb-2">
                <MessageSquare className="w-4 h-4 text-earth" aria-hidden="true" />
                <span>Dealer SMS ({dealerSms?.recipient_mobile})</span>
              </div>
              <pre className="text-[13px] text-ink whitespace-pre-wrap font-sans leading-relaxed">
                {dealerSms?.message_text || "Pending"}
              </pre>
            </Card>

            <Card padding="md">
              <div className="text-[13px] font-semibold text-ink-2 mb-2">
                Dealer Inventory ({bookingDetail.dealer_name})
              </div>
              <div className="space-y-2">
                {dealerInventory.map((inv) => (
                  <div
                    key={inv.id}
                    className="flex items-center justify-between text-[13px] border-b border-line pb-1.5"
                  >
                    <span className="font-semibold text-ink">
                      {inv.fertilizer?.name || `Fertilizer #${inv.fertilizer_id}`}
                    </span>
                    <span className="text-ink-2 font-mono">
                      Avail: <strong className="text-brand">{inv.available_stock}</strong> / Total:{" "}
                      {inv.total_stock}
                    </span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </Card>
      )}

      <div className="space-y-2.5">
        <h2 className="font-display text-[17px] font-bold text-ink">Recent Simulated Calls</h2>
        <DataTable isEmpty={recentCalls.length === 0} emptyMessage="No simulated calls yet.">
          <table className="w-full text-[13px] text-left border-collapse">
            <thead className="sticky top-0 bg-surface-2 border-b border-line text-ink-2">
              <tr className="h-11">
                <th className="px-4 font-semibold">Call SID</th>
                <th className="px-4 font-semibold">Caller Mobile</th>
                <th className="px-4 font-semibold">Language</th>
                <th className="px-4 font-semibold">State</th>
                <th className="px-4 font-semibold">Status</th>
                <th className="px-4 font-semibold">Action</th>
              </tr>
            </thead>
            <tbody>
              {recentCalls.map((c) => (
<<<<<<< HEAD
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
=======
                <tr key={c.id} className="h-11 border-b border-line">
                  <td className="px-4 font-mono">{c.call_sid}</td>
                  <td className="px-4 font-mono">{c.caller_mobile || "Unavailable"}</td>
                  <td className="px-4">{c.language}</td>
                  <td className="px-4 font-mono">{c.state}</td>
                  <td className="px-4 font-semibold">{c.status}</td>
                  <td className="px-4">
                    <Button
                      variant="ghost"
                      size="md"
                      onClick={() => setCallState(c)}
                      className="text-brand min-h-[36px] text-[13px]"
>>>>>>> 1c00bcaf20deb7e8509038cd08b75dad0550f556
                    >
                      Inspect
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </DataTable>
      </div>
    </div>
  );
};
