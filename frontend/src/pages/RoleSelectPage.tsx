import React, { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { Logo } from "../components/Logo";
import { AdminArt } from "../components/illustrations/AdminArt";
import { FarmerArt } from "../components/illustrations/FarmerArt";
import { RoleCard } from "../components/ui";
import { UI_STRINGS } from "../i18n";

export const RoleSelectPage: React.FC<{ animateReveal?: boolean }> = ({
  animateReveal = false,
}) => {
  const navigate = useNavigate();

  useEffect(() => {
    document.documentElement.lang = "en";
  }, []);

  const t = UI_STRINGS.en;

  const speakRole = (role: "farmer" | "admin") => {
    if (!("speechSynthesis" in window)) return;
    window.speechSynthesis.cancel();
    const text = role === "farmer" ? "Farmer" : "Administrator";
    const utter = new SpeechSynthesisUtterance(text);
    utter.lang = "en-IN";
    utter.rate = 0.95;
    window.speechSynthesis.speak(utter);
  };

  return (
    <div
      className={`theme-farmer min-h-dvh w-full bg-bg text-ink flex flex-col justify-between ${
        animateReveal ? "kc-role-reveal" : ""
      }`}
    >
      <header className="w-full px-4 sm:px-8 py-4 flex items-center justify-between gap-3">
        <Logo size={40} withWordmark />
      </header>

      <main className="flex-1 w-full max-w-5xl mx-auto px-4 sm:px-8 py-6 flex flex-col justify-center gap-8">
        <div className="text-center space-y-2">
          <h1 className="font-display text-[28px] sm:text-[36px] font-bold text-ink leading-tight">
            {t.roleSelect.heading}
          </h1>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          <RoleCard
            dominant
            illustration={<FarmerArt label={t.roleSelect.farmerArtLabel} />}
            primaryTitle="Farmer"
            secondaryTitles={["రైతు", "किसान"]}
            helperText={t.roleSelect.farmerHelper}
            speakLabel={t.roleSelect.speakFarmer}
            onSpeak={() => speakRole("farmer")}
            onSelect={() => navigate("/farmer")}
          />

          <RoleCard
            illustration={<AdminArt label={t.roleSelect.adminArtLabel} />}
            primaryTitle="Administrator"
            secondaryTitles={["అడ్మినిస్ట్రేటర్", "प्रशासक"]}
            helperText={t.roleSelect.adminHelper}
            speakLabel={t.roleSelect.speakAdmin}
            onSpeak={() => speakRole("admin")}
            onSelect={() => navigate("/admin/overview")}
          />
        </div>
      </main>

      <footer className="w-full px-4 sm:px-8 py-4 text-center text-[14px] text-ink-2">
        {t.roleSelect.footerNote}
      </footer>
    </div>
  );
};
