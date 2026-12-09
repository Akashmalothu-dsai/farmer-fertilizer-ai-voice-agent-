import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowLeftRight, Globe, UserCheck, Volume2 } from "lucide-react";
import { Logo } from "../components/Logo";
import { Button, StatusPill } from "../components/ui";
import { saveStoredLanguage, type LanguageCode } from "../i18n";

interface LanguageOption {
  code: LanguageCode;
  digit: string;
  nativeLabel: string;
  englishLabel: string;
  helper: string;
  speechLang: string;
  speechPrompt: string;
}

const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: "te",
    digit: "1",
    nativeLabel: "తెలుగు",
    englishLabel: "Telugu",
    helper: "తెలుగులో కొనసాగండి",
    speechLang: "te-IN",
    speechPrompt: "తెలుగు కోసం 1 నొక్కండి",
  },
  {
    code: "en",
    digit: "2",
    nativeLabel: "English",
    englishLabel: "English",
    helper: "Continue in English",
    speechLang: "en-IN",
    speechPrompt: "Press 2 for English",
  },
  {
    code: "hi",
    digit: "3",
    nativeLabel: "हिन्दी",
    englishLabel: "Hindi",
    helper: "हिन्दी में आगे बढ़ें",
    speechLang: "hi-IN",
    speechPrompt: "हिन्दी के लिए 3 दबाएं",
  },
];

export const FarmerLanguagePage: React.FC = () => {
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.lang = "en";
  }, []);

  const chooseLanguage = (code: LanguageCode) => {
    saveStoredLanguage(code);
    navigate("/farmer/call", { state: { language: code } });
  };

  const speakOption = (opt: LanguageOption) => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const utter = new SpeechSynthesisUtterance(opt.speechPrompt);
    utter.lang = opt.speechLang;
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "1") chooseLanguage("te");
      else if (e.key === "2") chooseLanguage("en");
      else if (e.key === "3") chooseLanguage("hi");
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  });

  return (
    <div className="theme-farmer min-h-dvh w-full bg-bg text-ink flex flex-col justify-between">
      <header className="min-h-[64px] bg-surface border-b border-line px-3 sm:px-8 py-2 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 sm:gap-3 min-w-0">
          <Logo size={32} withWordmark />
          <StatusPill tone="brand" icon={<UserCheck className="w-3.5 h-3.5" />} className="hidden sm:inline-flex">
            Farmer
          </StatusPill>
        </div>

        <Button variant="secondary" size="md" onClick={() => navigate("/")} className="whitespace-nowrap shrink-0">
          <ArrowLeftRight className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>Change role</span>
        </Button>
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 py-8 flex flex-col justify-center gap-8">
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-2xl bg-brand-soft text-brand mx-auto">
            <Globe className="w-6 h-6" aria-hidden="true" />
          </div>
          <h1 className="font-display text-[26px] sm:text-[34px] font-bold text-ink leading-[1.35]">
            Choose your language
          </h1>
          <p className="text-[18px] sm:text-[20px] text-ink-2 leading-[1.7]">
            మీ భాషను ఎంచుకోండి · अपनी भाषा चुनें
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {LANGUAGE_OPTIONS.map((opt) => (
            <div key={opt.code} className="relative">
              <button
                type="button"
                onClick={() => chooseLanguage(opt.code)}
                className="w-full min-h-[140px] md:min-h-[210px] p-6 rounded-[var(--radius-card)] border border-line bg-surface hover:bg-brand-soft/50 hover:border-brand text-left flex flex-col justify-between gap-4 transition-transform duration-100 ease-out active:scale-[0.97] cursor-pointer"
              >
                <span className="w-10 h-10 rounded-full bg-brand text-white font-mono text-[18px] font-semibold flex items-center justify-center">
                  {opt.digit}
                </span>

                <div className="space-y-1">
                  <div className="font-display text-[28px] sm:text-[32px] font-bold text-ink leading-[1.35]">
                    {opt.nativeLabel}
                  </div>
                  <div className="text-[15px] font-medium text-ink-2">
                    {opt.helper}
                  </div>
                </div>
              </button>

              <button
                type="button"
                onClick={() => speakOption(opt)}
                aria-label={`Listen: ${opt.englishLabel}`}
                title={`Listen: ${opt.englishLabel}`}
                className="absolute top-5 right-5 w-11 h-11 rounded-full bg-surface-2 border border-line text-brand hover:bg-brand-soft inline-flex items-center justify-center transition-transform duration-100 ease-out active:scale-[0.97] cursor-pointer"
              >
                <Volume2 className="w-5 h-5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </main>

      <footer className="w-full px-4 sm:px-8 py-4 text-center text-[14px] text-ink-2">
        Press 1 for Telugu · Press 2 for English · Press 3 for Hindi
      </footer>
    </div>
  );
};
