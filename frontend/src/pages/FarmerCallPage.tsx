import React, { useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import {
  ArrowLeftRight,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Globe,
  MapPin,
  MessageSquare,
  Mic,
  Package,
  PhoneCall,
  PhoneOff,
  RotateCcw,
  Send,
  ShieldCheck,
  Sprout,
  Store,
  UserCheck,
  Wheat,
} from "lucide-react";
import { Logo } from "../components/Logo";
import {
  Button,
  Card,
  ChoiceButton,
  Dialpad,
  DigitReadout,
  Notice,
  PromptCard,
  StatusPill,
  StepStrip,
} from "../components/ui";
import { PRESET_SCENARIOS, useCallSession } from "../hooks/useCallSession";
import {
  UI_STRINGS,
  getLocalizedFertilizerName,
  loadStoredLanguage,
  saveStoredLanguage,
  type LanguageCode,
} from "../i18n";

interface LandOption {
  option: number;
  land_id: number;
  survey_number: string;
  acreage: number;
  village: string;
}

const DIGIT_ENTRY_STATES = new Set([
  "MANUAL_MOBILE_INPUT",
  "SELECT_FARMER_RECORD",
  "OTP_VERIFICATION",
  "QUANTITY_INPUT",
]);

const QUICK_QTY_OPTIONS = [1, 2, 5, 10];

export const FarmerCallPage: React.FC = () => {
  const navigate = useNavigate();
  const location = useLocation();
  const stateLang = (location.state as { language?: LanguageCode } | null)?.language;

  const {
    callerMobile,
    setCallerMobile,
    digits,
    setDigits,
    callState,
    loading,
    error,
    backendUnreachable,
    bookingDetail,
    crops,
    fertilizers,
    speechEndpointSupported,
    speakPrompt,
    startCall,
    endCall,
    submitDigits,
    resetToIdle,
    retryLastAction,
  } = useCallSession();

  const [uiLang, setUiLang] = useState<LanguageCode>(() => stateLang || loadStoredLanguage());
  const [keypadOverride, setKeypadOverride] = useState<{
    stateKey: string;
    open: boolean;
  } | null>(null);

  useEffect(() => {
    if (stateLang && !callState) {
      setUiLang(stateLang);
    }
  }, [stateLang, callState]);

  useEffect(() => {
    document.documentElement.lang = uiLang;
    saveStoredLanguage(uiLang);
  }, [uiLang]);

  useEffect(() => {
    if (!callState) return;
    if (callState.state !== "LANGUAGE_SELECTION") {
      const apiLang = callState.language as LanguageCode;
      if (apiLang === "en" || apiLang === "te" || apiLang === "hi") {
        setUiLang(apiLang);
      }
    }
  }, [callState?.state, callState?.language]);

  const currentStateKey = `${callState?.id ?? "idle"}:${callState?.state ?? "idle"}:${callState?.status ?? "idle"}`;
  const defaultMobileKeypadOpen = Boolean(
    callState && DIGIT_ENTRY_STATES.has(callState.state) && callState.status === "ACTIVE"
  );
  const mobileKeypadOpen =
    keypadOverride?.stateKey === currentStateKey
      ? keypadOverride.open
      : defaultMobileKeypadOpen;

  const t = UI_STRINGS[uiLang];

  const isIdle = !callState;
  const isActive = callState?.status === "ACTIVE";
  const isSuccess = callState?.state === "CALL_COMPLETED" && callState?.status === "COMPLETED";
  const isTerminalOther = Boolean(callState && !isActive && !isSuccess);

  const activeStep: 1 | 2 | 3 = useMemo(() => {
    if (!callState) return 1;
    if (callState.state === "CALL_COMPLETED") return 3;
    if (
      callState.state === "LANGUAGE_SELECTION" ||
      callState.state === "MANUAL_MOBILE_INPUT" ||
      callState.state === "SELECT_FARMER_RECORD" ||
      callState.state === "OTP_VERIFICATION"
    ) {
      return 1;
    }
    return 2;
  }, [callState]);

  const handleStartFarmerCall = () => {
    void startCall({ speak: true, initialLanguage: uiLang });
  };

  const handleDialKeyPress = (key: string) => {
    if (loading) return;
    if (isIdle) {
      if (key === "*") {
        setCallerMobile("");
        return;
      }
      if (key === "#") {
        handleStartFarmerCall();
        return;
      }
      if (callerMobile.length < 10) {
        setCallerMobile((prev) => prev + key);
      }
      return;
    }

    if (!isActive) return;

    if (key === "#") {
      if (digits.trim()) {
        const payload = callState?.state === "QUANTITY_INPUT" ? `${digits}#` : digits;
        void submitDigits(payload, { speak: true });
      }
      return;
    }
    if (key === "*") {
      setDigits("");
      return;
    }
    if (callState?.state === "OTP_VERIFICATION" && digits.length >= 6) {
      return;
    }
    setDigits((prev) => prev + key);
  };

  const handleBackspace = () => {
    if (loading) return;
    if (isIdle) {
      setCallerMobile((prev) => prev.slice(0, -1));
    } else if (isActive) {
      setDigits((prev) => prev.slice(0, -1));
    }
  };

  const handleClear = () => {
    if (loading) return;
    if (isIdle) {
      setCallerMobile("");
    } else {
      setDigits("");
    }
  };

  const handleSubmitCurrent = () => {
    if (loading) return;
    if (isIdle) {
      handleStartFarmerCall();
      return;
    }
    if (isActive && digits) {
      const payload = callState?.state === "QUANTITY_INPUT" ? `${digits}#` : digits;
      void submitDigits(payload, { speak: true });
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === "INPUT" ||
          target.tagName === "TEXTAREA" ||
          target.tagName === "SELECT" ||
          target.isContentEditable)
      ) {
        return;
      }

      if (/^[0-9]$/.test(e.key) || e.key === "*" || e.key === "#") {
        e.preventDefault();
        handleDialKeyPress(e.key);
      } else if (e.key === "Backspace") {
        e.preventDefault();
        handleBackspace();
      } else if (e.key === "Enter") {
        if ((isIdle && callerMobile.trim()) || (isActive && digits.trim())) {
          e.preventDefault();
          handleSubmitCurrent();
        }
      }
    };

    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  const ctx = callState?.context_json || {};
  const landOptions = (ctx.land_options as LandOption[] | undefined) || [];
  const eligibility = ctx.eligibility as
    | { eligible_bags: number; confirmed_booked_bags: number; remaining_bags: number }
    | undefined;
  const selectedLand = ctx.selected_land as LandOption | undefined;
  const isRestricted = Boolean(ctx.restriction?.active);

  const hasQuantityRetryPrompt = Boolean(
    callState?.state === "QUANTITY_INPUT" &&
      callState.transcript_json?.some(
        (entry) => entry.speaker === "FARMER" && entry.state === "QUANTITY_INPUT"
      )
  );

  const readoutLabel = isIdle
    ? t.phoneNumber
    : callState?.state === "OTP_VERIFICATION"
    ? t.otpLabel
    : t.digitsLabel;

  const readoutValue = isIdle ? callerMobile : digits;

  const statusMeta = useMemo(() => {
    if (!callState) {
      return {
        label: t.readyStatus,
        tone: "neutral" as const,
        icon: <PhoneCall className="w-4 h-4" />,
      };
    }
    if (isSuccess) {
      return {
        label: t.bookedStatus,
        tone: "brand" as const,
        icon: <CheckCircle2 className="w-4 h-4" />,
      };
    }
    if (isActive) {
      return {
        label: t.activeStatus,
        tone: "brand" as const,
        icon: <Mic className="w-4 h-4" />,
      };
    }
    return {
      label: t.endedStatus,
      tone: isRestricted ? ("warn" as const) : ("danger" as const),
      icon: <PhoneOff className="w-4 h-4" />,
    };
  }, [callState, isActive, isRestricted, isSuccess, t]);

  const remainingBags = eligibility?.remaining_bags ?? 0;
  const quickPickQuantities = QUICK_QTY_OPTIONS.filter((q) => q <= remainingBags);

  const farmerSms = bookingDetail?.notifications.find((n) => n.recipient_type === "FARMER");
  const smsStatusText = !farmerSms
    ? t.smsPending
    : farmerSms.status === "SENT"
    ? t.smsSent
    : farmerSms.status === "FAILED"
    ? t.smsFailed
    : t.smsPending;

  const qtyText =
    callState?.requested_quantity || bookingDetail?.quantity_bags || ctx.booked_quantity;

  const bookingRailItems = [
    {
      label: t.phoneNumber,
      value:
        callState?.otp_verified && ctx.farmer_name
          ? `${String(ctx.farmer_name)} (${callState.caller_mobile || callerMobile})`
          : callState?.caller_mobile || callerMobile || null,
      icon: <UserCheck className="w-4 h-4 text-brand" aria-hidden="true" />,
    },
    {
      label: t.landLabel,
      value: selectedLand
        ? `${t.surveyPrefix} ${selectedLand.survey_number} (${selectedLand.acreage} ${t.acresUnit})`
        : null,
      icon: <MapPin className="w-4 h-4 text-earth" aria-hidden="true" />,
    },
    {
      label: t.cropLabel,
      value: ctx.crop_name ? String(ctx.crop_name) : null,
      icon: <Wheat className="w-4 h-4 text-earth" aria-hidden="true" />,
    },
    {
      label: t.fertilizerLabel,
      value: ctx.fertilizer_name ? String(ctx.fertilizer_name) : null,
      icon: <Package className="w-4 h-4 text-brand" aria-hidden="true" />,
    },
    {
      label: t.quantityLabel,
      value: qtyText ? `${qtyText} ${t.bagsUnit}` : null,
      icon: <Sprout className="w-4 h-4 text-brand" aria-hidden="true" />,
    },
    {
      label: t.dealerLabel,
      value: ctx.assigned_dealer_name
        ? `${String(ctx.assigned_dealer_name)}${
            ctx.assigned_dealer_distance_km !== undefined
              ? ` (${ctx.assigned_dealer_distance_km} ${t.distanceUnit})`
              : ""
          }`
        : null,
      icon: <Store className="w-4 h-4 text-earth" aria-hidden="true" />,
    },
  ];

  const compactSummaryParts = bookingRailItems
    .filter((item) => item.value)
    .map((item) => `${item.label}: ${item.value}`);

  const renderDialpadBlock = (options: {
    showReadout: boolean;
    showSubmitButton: boolean;
    largeKeys: boolean;
  }) => (
    <div className="space-y-3">
      {options.showReadout && (
        <DigitReadout
          label={readoutLabel}
          value={readoutValue}
          onBackspace={handleBackspace}
          backspaceLabel={t.backspaceLabel}
          otpLength={callState?.state === "OTP_VERIFICATION" ? 6 : undefined}
        />
      )}

      <div className="flex items-start gap-2">
        <div className="flex-1 min-w-0">
          <Dialpad
            largeKeys={options.largeKeys}
            onKeyPress={handleDialKeyPress}
            onBackspace={options.showReadout ? undefined : handleBackspace}
            onClear={handleClear}
            onSubmit={options.showSubmitButton ? handleSubmitCurrent : undefined}
            disabled={(!isIdle && !isActive) || loading}
            canClear={Boolean(readoutValue)}
            canSubmit={isIdle ? Boolean(callerMobile.trim()) : Boolean(digits.trim())}
            loading={loading}
            hintText={t.keypadHint}
            clearLabel={t.clearLabel}
            sendLabel={t.sendLabel}
            backspaceLabel={t.backspaceLabel}
          />
        </div>
        {speechEndpointSupported ? (
          <Button
            variant="secondary"
            size="lg"
            aria-label="Speak input"
            disabled={!isActive || loading}
            className="shrink-0"
          >
            <Mic className="w-5 h-5 text-brand" aria-hidden="true" />
          </Button>
        ) : (
          // TODO speech input
          null
        )}
      </div>
    </div>
  );

  return (
    <div className="theme-farmer min-h-dvh lg:h-dvh lg:w-screen lg:overflow-hidden bg-bg text-ink flex flex-col pb-24 md:pb-0">
      {/* Header (64px) */}
      <header className="min-h-[64px] bg-surface border-b border-line px-3 sm:px-6 flex items-center justify-between gap-2 shrink-0 py-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Logo size={32} withWordmark />
          <StatusPill tone="brand" icon={<UserCheck className="w-3.5 h-3.5" />} className="hidden sm:inline-flex">
            {t.farmerRoleBadge}
          </StatusPill>
        </div>

        <Button variant="secondary" size="md" onClick={() => navigate("/")} className="whitespace-nowrap shrink-0">
          <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{t.changeRole}</span>
        </Button>
      </header>

      {/* Main Full-Viewport Grid */}
      <main className="flex-1 min-h-0 w-full px-4 sm:px-6 py-3 flex flex-col gap-3 lg:overflow-hidden">
        {backendUnreachable && (
          <Notice
            tone="warn"
            action={
              <Button variant="secondary" size="md" onClick={() => void retryLastAction()}>
                {t.retry}
              </Button>
            }
          >
            {t.serverWaking}
          </Notice>
        )}

        {error && !backendUnreachable && (
          <Notice
            tone="error"
            action={
              <Button variant="secondary" size="md" onClick={() => void retryLastAction()}>
                {t.retry}
              </Button>
            }
          >
            {error}
          </Notice>
        )}

        <div className="flex-1 min-h-0 grid grid-cols-1 md:grid-cols-[minmax(0,1fr)_360px] xl:grid-cols-[320px_minmax(0,1fr)_400px] gap-5 items-stretch">
          {/* LEFT RAIL (>= 1280px): Your Booking live summary */}
          <aside className="hidden xl:flex flex-col min-h-0 overflow-y-auto">
            <Card padding="md" className="space-y-3 h-full">
              <h2 className="font-display text-[18px] font-bold text-ink border-b border-line pb-2.5">
                {t.yourBooking}
              </h2>
              <div className="space-y-2.5">
                {bookingRailItems.map((item) => (
                  <div
                    key={item.label}
                    className={`rounded-[var(--radius-control)] border p-3 ${
                      item.value
                        ? "bg-surface border-line"
                        : "bg-surface-2/60 border-dashed border-line"
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[13px] font-semibold text-ink-2">
                      {item.icon}
                      <span>{item.label}</span>
                    </div>
                    <div
                      className={`text-[15px] mt-1 break-words ${
                        item.value ? "font-semibold text-ink" : "text-ink-2"
                      }`}
                    >
                      {item.value || t.notSelectedYet}
                    </div>
                  </div>
                ))}
              </div>
            </Card>
          </aside>

          {/* CENTER COLUMN: StepStrip + Tablet Summary + PromptCard + Single-Question Area */}
          <section className="min-w-0 min-h-0 flex flex-col gap-4 lg:overflow-y-auto lg:pr-1">
            <StepStrip activeStep={activeStep} labels={t.steps} />

            {/* Tablet-only (768px..1279px) collapsed one-line summary */}
            {compactSummaryParts.length > 0 && (
              <div className="hidden md:block xl:hidden bg-surface border border-line rounded-[var(--radius-control)] px-4 py-2.5 text-[14px] text-ink-2 break-words">
                <strong className="text-ink">{t.yourBooking}: </strong>
                {compactSummaryParts.join(" · ")}
              </div>
            )}

            <PromptCard
              promptText={callState?.prompt_text || t.idlePrompt}
              hidePromptBody={isTerminalOther}
              statusLabel={statusMeta.label}
              statusTone={statusMeta.tone}
              statusIcon={statusMeta.icon}
              voiceModeCaption={
                callState ? `${t.voiceModeLabel}: ${callState.voice_mode}` : undefined
              }
              listenLabel={t.listen}
              canListen={Boolean(callState?.prompt_text)}
              onListen={() => {
                if (callState?.prompt_text) {
                  speakPrompt(callState.prompt_text, callState.audio_base64, callState.language);
                }
              }}
            >
              {/* IDLE STATE (after language chosen on /farmer) */}
              {isIdle && (
                <div className="space-y-4 pt-2 border-t border-line">
                  <div className="flex items-center justify-between gap-2">
                    <StatusPill tone="neutral" icon={<Globe className="w-3.5 h-3.5" />}>
                      {t.languages[uiLang]}
                    </StatusPill>
                    <Button
                      variant="ghost"
                      size="md"
                      onClick={() => navigate("/farmer")}
                      className="text-brand"
                    >
                      <Globe className="w-4 h-4" aria-hidden="true" />
                      <span>{t.changeLanguage}</span>
                    </Button>
                  </div>

                  <div className="md:hidden">
                    <DigitReadout
                      label={t.phoneNumber}
                      value={callerMobile}
                      onBackspace={handleBackspace}
                      backspaceLabel={t.backspaceLabel}
                    />
                  </div>

                  <div className="space-y-2">
                    <div className="text-[14px] font-semibold text-ink-2">{t.quickProfiles}</div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      {PRESET_SCENARIOS.map((sc) => {
                        const selected = callerMobile === sc.mobile;
                        return (
                          <button
                            key={sc.mobile}
                            type="button"
                            onClick={() => setCallerMobile(sc.mobile)}
                            className={`min-h-[56px] p-3 rounded-[var(--radius-control)] border text-left transition-transform duration-100 ease-out active:scale-[0.97] cursor-pointer ${
                              selected
                                ? "bg-brand-soft border-brand text-ink"
                                : "bg-surface border-line text-ink hover:bg-surface-2"
                            }`}
                          >
                            <div className="text-[16px] font-semibold leading-snug break-words">
                              {sc.label}
                            </div>
                            <div className="font-mono text-[15px] text-ink-2 tabular-nums mt-0.5">
                              {sc.mobile}
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>
              )}

              {/* LANGUAGE_SELECTION (fallback if backend enters it) */}
              {isActive && callState?.state === "LANGUAGE_SELECTION" && (
                <div className="space-y-2.5 pt-2 border-t border-line">
                  <ChoiceButton
                    badge={1}
                    icon={<Globe className="w-5 h-5" />}
                    label="తెలుగు"
                    disabled={loading}
                    onClick={() => {
                      setUiLang("te");
                      void submitDigits("1", { speak: true });
                    }}
                  />
                  <ChoiceButton
                    badge={2}
                    icon={<Globe className="w-5 h-5" />}
                    label="English"
                    disabled={loading}
                    onClick={() => {
                      setUiLang("en");
                      void submitDigits("2", { speak: true });
                    }}
                  />
                  <ChoiceButton
                    badge={3}
                    icon={<Globe className="w-5 h-5" />}
                    label="हिन्दी"
                    disabled={loading}
                    onClick={() => {
                      setUiLang("hi");
                      void submitDigits("3", { speak: true });
                    }}
                  />
                </div>
              )}

              {/* MANUAL_MOBILE_INPUT / SELECT_FARMER_RECORD */}
              {isActive &&
                (callState?.state === "MANUAL_MOBILE_INPUT" ||
                  callState?.state === "SELECT_FARMER_RECORD") && (
                  <div className="md:hidden pt-2 border-t border-line">
                    <DigitReadout
                      label={t.digitsLabel}
                      value={digits}
                      onBackspace={handleBackspace}
                      backspaceLabel={t.backspaceLabel}
                    />
                  </div>
                )}

              {/* OTP_VERIFICATION */}
              {isActive && callState?.state === "OTP_VERIFICATION" && (
                <div className="space-y-3 pt-2 border-t border-line">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <StatusPill tone="neutral" icon={<ShieldCheck className="w-4 h-4" />}>
                      {t.attemptsLeft}: {Math.max(0, 3 - (callState.otp_attempts ?? 0))}/3
                    </StatusPill>
                  </div>

                  <DigitReadout
                    label={t.otpLabel}
                    value={digits}
                    onBackspace={handleBackspace}
                    backspaceLabel={t.backspaceLabel}
                    otpLength={6}
                  />

                  {callState.dev_otp_hint && !callState.otp_verified && (
                    <Notice
                      tone="warn"
                      action={
                        <Button
                          variant="primary"
                          size="lg"
                          loading={loading}
                          onClick={() =>
                            void submitDigits(callState.dev_otp_hint || "", { speak: true })
                          }
                        >
                          {t.useIt}
                        </Button>
                      }
                    >
                      {t.demoCode}:{" "}
                      <span className="font-mono font-semibold">{callState.dev_otp_hint}</span>
                    </Notice>
                  )}
                </div>
              )}

              {/* LAND_SELECTION */}
              {isActive && callState?.state === "LAND_SELECTION" && (
                <div className="space-y-2.5 pt-2 border-t border-line">
                  {landOptions.map((land) => (
                    <ChoiceButton
                      key={land.land_id}
                      badge={land.option}
                      icon={<MapPin className="w-5 h-5" />}
                      label={`${t.surveyPrefix} ${land.survey_number}`}
                      subLabel={`${land.acreage} ${t.acresUnit}, ${land.village}`}
                      disabled={loading}
                      onClick={() => void submitDigits(String(land.option), { speak: true })}
                    />
                  ))}
                </div>
              )}

              {/* CROP_CONFIRM_OR_CORRECT */}
              {isActive && callState?.state === "CROP_CONFIRM_OR_CORRECT" && (
                <div className="space-y-2.5 pt-2 border-t border-line">
                  <ChoiceButton
                    badge={1}
                    icon={<Wheat className="w-5 h-5" />}
                    label={`${t.keepCrop} ${String(ctx.crop_name || "")}`}
                    tone="brand"
                    disabled={loading}
                    onClick={() => void submitDigits("1", { speak: true })}
                  />
                  <ChoiceButton
                    badge={2}
                    icon={<Sprout className="w-5 h-5" />}
                    label={t.changeCrop}
                    disabled={loading}
                    onClick={() => void submitDigits("2", { speak: true })}
                  />
                </div>
              )}

              {/* CROP_DECLARATION / CROP_CORRECTION */}
              {isActive &&
                (callState?.state === "CROP_DECLARATION" ||
                  callState?.state === "CROP_CORRECTION") && (
                  <div className="space-y-2.5 pt-2 border-t border-line">
                    {crops.map((crop) => {
                      const cropLabel =
                        uiLang === "te"
                          ? crop.name_te
                          : uiLang === "hi"
                          ? crop.name_hi
                          : crop.name_en;
                      return (
                        <ChoiceButton
                          key={crop.id}
                          badge={crop.dtmf_option}
                          icon={<Wheat className="w-5 h-5" />}
                          label={cropLabel}
                          disabled={loading}
                          onClick={() =>
                            void submitDigits(String(crop.dtmf_option), { speak: true })
                          }
                        />
                      );
                    })}
                  </div>
                )}

              {/* FERTILIZER_SELECTION */}
              {isActive && callState?.state === "FERTILIZER_SELECTION" && (
                <div className="space-y-2.5 pt-2 border-t border-line">
                  {fertilizers.map((fert) => (
                    <ChoiceButton
                      key={fert.id}
                      badge={fert.dtmf_option}
                      icon={<Package className="w-5 h-5" />}
                      label={getLocalizedFertilizerName(fert.code, fert.name, uiLang)}
                      disabled={loading}
                      onClick={() =>
                        void submitDigits(String(fert.dtmf_option), { speak: true })
                      }
                    />
                  ))}
                </div>
              )}

              {/* QUANTITY_INPUT */}
              {isActive && callState?.state === "QUANTITY_INPUT" && (
                <div className="space-y-4 pt-2 border-t border-line">
                  {hasQuantityRetryPrompt && (
                    <Notice tone="warn">{callState.prompt_text}</Notice>
                  )}

                  {eligibility && (
                    <div className="grid grid-cols-3 gap-2">
                      <div className="bg-surface-2 border border-line rounded-[var(--radius-control)] p-3 text-center">
                        <div className="text-[14px] text-ink-2">{t.quotaLabel}</div>
                        <div className="font-mono text-[24px] font-semibold text-ink tabular-nums">
                          {eligibility.eligible_bags}
                        </div>
                      </div>
                      <div className="bg-surface-2 border border-line rounded-[var(--radius-control)] p-3 text-center">
                        <div className="text-[14px] text-ink-2">{t.bookedLabel}</div>
                        <div className="font-mono text-[24px] font-semibold text-ink tabular-nums">
                          {eligibility.confirmed_booked_bags}
                        </div>
                      </div>
                      <div className="bg-brand-soft border border-brand/30 rounded-[var(--radius-control)] p-3 text-center">
                        <div className="text-[14px] font-semibold text-brand">{t.leftLabel}</div>
                        <div className="font-mono text-[24px] font-semibold text-brand tabular-nums">
                          {eligibility.remaining_bags}
                        </div>
                      </div>
                    </div>
                  )}

                  <div className="md:hidden">
                    <DigitReadout
                      label={`${t.digitsLabel} (${t.bagsUnit})`}
                      value={digits}
                      onBackspace={handleBackspace}
                      backspaceLabel={t.backspaceLabel}
                    />
                  </div>

                  {quickPickQuantities.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {quickPickQuantities.map((qty) => (
                        <button
                          key={qty}
                          type="button"
                          disabled={loading}
                          onClick={() => setDigits(String(qty))}
                          className={`min-h-[56px] min-w-[72px] px-4 rounded-[var(--radius-control)] border font-mono text-[20px] font-semibold transition-transform duration-100 ease-out active:scale-[0.97] cursor-pointer ${
                            digits === String(qty)
                              ? "bg-brand-soft border-brand text-brand"
                              : "bg-surface border-line text-ink hover:bg-surface-2"
                          }`}
                        >
                          {qty}
                        </button>
                      ))}
                    </div>
                  )}

                  <Button
                    variant="primary"
                    size="lg"
                    className="w-full"
                    loading={loading}
                    disabled={!digits || loading}
                    onClick={() => void submitDigits(`${digits}#`, { speak: true })}
                  >
                    {!loading && <Send className="w-5 h-5" aria-hidden="true" />}
                    <span>{t.sendLabel}</span>
                  </Button>
                </div>
              )}

              {/* BOOKING_CONFIRMATION */}
              {isActive && callState?.state === "BOOKING_CONFIRMATION" && (
                <div className="space-y-4 pt-2 border-t border-line">
                  <Card tone="surface2" padding="md" className="space-y-2.5">
                    <div className="flex items-center justify-between gap-2 text-[17px]">
                      <span className="text-ink-2">{String(ctx.fertilizer_name || "")}</span>
                      <span className="font-mono font-semibold text-ink">
                        {callState.requested_quantity} {t.bagsUnit}
                      </span>
                    </div>
                    {selectedLand && (
                      <div className="flex items-center justify-between gap-2 text-[17px]">
                        <span className="text-ink-2">{t.surveyPrefix}</span>
                        <span className="font-semibold text-ink">
                          {selectedLand.survey_number}
                        </span>
                      </div>
                    )}
                    {ctx.crop_name && (
                      <div className="flex items-center justify-between gap-2 text-[17px]">
                        <span className="text-ink-2">{String(ctx.crop_name)}</span>
                        <Wheat className="w-4 h-4 text-earth" aria-hidden="true" />
                      </div>
                    )}
                    {ctx.assigned_dealer_name && (
                      <div className="pt-2 border-t border-line flex items-start justify-between gap-2 text-[17px]">
                        <span className="text-ink-2 inline-flex items-center gap-1.5">
                          <Store className="w-4 h-4 text-earth shrink-0" aria-hidden="true" />
                          <span>{t.dealerLabel}</span>
                        </span>
                        <span className="font-semibold text-ink text-right break-words">
                          {String(ctx.assigned_dealer_name)}
                          {ctx.assigned_dealer_distance_km !== undefined
                            ? ` (${ctx.assigned_dealer_distance_km} ${t.distanceUnit})`
                            : ""}
                        </span>
                      </div>
                    )}
                  </Card>

                  <div className="space-y-2.5">
                    <ChoiceButton
                      badge={1}
                      icon={<CheckCircle2 className="w-5 h-5" />}
                      label={t.confirmOrder}
                      tone="brand"
                      disabled={loading}
                      onClick={() => void submitDigits("1", { speak: true })}
                    />
                    <ChoiceButton
                      badge={2}
                      icon={<PhoneOff className="w-5 h-5" />}
                      label={t.cancelOrder}
                      tone="danger"
                      disabled={loading}
                      onClick={() => void submitDigits("2", { speak: true })}
                    />
                  </div>
                </div>
              )}

              {/* CALL_COMPLETED */}
              {isSuccess && (
                <div className="space-y-4 pt-2 border-t border-line">
                  <Card tone="brandSoft" padding="md" className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[15px] font-semibold text-brand">
                        {t.bookingRefLabel}
                      </span>
                      <span className="font-mono text-[20px] font-semibold text-brand">
                        {bookingDetail?.booking_reference || String(ctx.booking_reference || "—")}
                      </span>
                    </div>

                    <div className="flex items-center justify-between gap-2 text-[17px] text-ink">
                      <span>
                        {String(ctx.fertilizer_name || bookingDetail?.fertilizer_name || "")}
                      </span>
                      <span className="font-mono font-semibold">
                        {bookingDetail?.quantity_bags ?? Number(ctx.booked_quantity || 0)}{" "}
                        {t.bagsUnit}
                      </span>
                    </div>

                    <div className="flex items-start justify-between gap-2 text-[17px] text-ink">
                      <span className="text-ink-2">{t.dealerLabel}</span>
                      <span className="font-semibold text-right break-words">
                        {bookingDetail?.dealer_name || String(ctx.assigned_dealer_name || "—")}
                      </span>
                    </div>

                    <div className="pt-2 border-t border-brand/20 flex items-center justify-between gap-2">
                      <span className="text-[15px] text-ink-2 inline-flex items-center gap-1.5">
                        <MessageSquare className="w-4 h-4 text-brand" aria-hidden="true" />
                        <span>{t.smsLabel}</span>
                      </span>
                      <StatusPill
                        tone={farmerSms?.status === "FAILED" ? "danger" : "brand"}
                        icon={<CheckCircle2 className="w-3.5 h-3.5" />}
                      >
                        {smsStatusText}
                      </StatusPill>
                    </div>
                  </Card>

                  <div className="hidden md:block">
                    <Button variant="primary" size="lg" className="w-full" onClick={resetToIdle}>
                      <RotateCcw className="w-5 h-5" aria-hidden="true" />
                      <span>{t.bookAgain}</span>
                    </Button>
                  </div>
                </div>
              )}

              {/* TERMINAL NON-SUCCESS STATES */}
              {isTerminalOther && callState && (
                <div role="status" aria-live="polite" className="space-y-4">
                  <Notice tone={isRestricted ? "warn" : "error"}>
                    {callState.prompt_text}
                  </Notice>

                  <div className="hidden md:block">
                    <Button variant="primary" size="lg" className="w-full" onClick={resetToIdle}>
                      <RotateCcw className="w-5 h-5" aria-hidden="true" />
                      <span>{t.startAgain}</span>
                    </Button>
                  </div>
                </div>
              )}
            </PromptCard>

            {/* Mobile (< 768px) collapsible Dialpad */}
            {(isIdle || isActive) && (
              <div className="md:hidden space-y-2">
                <Button
                  variant="secondary"
                  size="lg"
                  className="w-full justify-between"
                  aria-expanded={mobileKeypadOpen}
                  onClick={() =>
                    setKeypadOverride({ stateKey: currentStateKey, open: !mobileKeypadOpen })
                  }
                >
                  <span>{mobileKeypadOpen ? t.hideKeypad : t.useKeypad}</span>
                  {mobileKeypadOpen ? (
                    <ChevronUp className="w-5 h-5" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-5 h-5" aria-hidden="true" />
                  )}
                </Button>

                {mobileKeypadOpen &&
                  renderDialpadBlock({
                    showReadout: false,
                    showSubmitButton: callState?.state !== "QUANTITY_INPUT",
                    largeKeys: true,
                  })}
              </div>
            )}
          </section>

          {/* RIGHT COLUMN (>= 768px): Readout + Dialpad + Call Action */}
          <aside className="hidden md:flex flex-col justify-between gap-3 min-h-0 overflow-y-auto">
            {renderDialpadBlock({
              showReadout: callState?.state !== "OTP_VERIFICATION",
              showSubmitButton: callState?.state !== "QUANTITY_INPUT",
              largeKeys: true,
            })}

            {isIdle && (
              <Button
                variant="primary"
                size="lg"
                className="w-full"
                loading={loading}
                onClick={handleStartFarmerCall}
              >
                {!loading && <PhoneCall className="w-5 h-5" aria-hidden="true" />}
                <span>{t.startCall}</span>
              </Button>
            )}

            {isActive && (
              <Button
                variant="danger"
                size="lg"
                className="w-full"
                loading={loading}
                onClick={() => void endCall()}
              >
                {!loading && <PhoneOff className="w-5 h-5" aria-hidden="true" />}
                <span>{t.endCall}</span>
              </Button>
            )}
          </aside>
        </div>
      </main>

      {/* Mobile (< 768px) Sticky Bottom Call Bar */}
      <div
        className="md:hidden fixed bottom-0 inset-x-0 bg-surface border-t border-line px-4 pt-3 z-30"
        style={{ paddingBottom: "max(0.75rem, env(safe-area-inset-bottom))" }}
      >
        {isIdle && (
          <Button
            variant="primary"
            size="lg"
            className="w-full"
            loading={loading}
            onClick={handleStartFarmerCall}
          >
            {!loading && <PhoneCall className="w-5 h-5" aria-hidden="true" />}
            <span>{t.startCall}</span>
          </Button>
        )}

        {isActive && (
          <Button
            variant="danger"
            size="lg"
            className="w-full"
            loading={loading}
            onClick={() => void endCall()}
          >
            {!loading && <PhoneOff className="w-5 h-5" aria-hidden="true" />}
            <span>{t.endCall}</span>
          </Button>
        )}

        {isSuccess && (
          <Button variant="primary" size="lg" className="w-full" onClick={resetToIdle}>
            <RotateCcw className="w-5 h-5" aria-hidden="true" />
            <span>{t.bookAgain}</span>
          </Button>
        )}

        {isTerminalOther && (
          <Button variant="primary" size="lg" className="w-full" onClick={resetToIdle}>
            <RotateCcw className="w-5 h-5" aria-hidden="true" />
            <span>{t.startAgain}</span>
          </Button>
        )}
      </div>
    </div>
  );
};
