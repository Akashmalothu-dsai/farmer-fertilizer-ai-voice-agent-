export const BRAND = "KisanCall";

export type LanguageCode = "en" | "te" | "hi";

const LANG_STORAGE_KEY = "kisancall_ui_lang";

export function loadStoredLanguage(): LanguageCode {
  try {
    const raw = localStorage.getItem(LANG_STORAGE_KEY);
    if (raw === "en" || raw === "te" || raw === "hi") {
      return raw;
    }
  } catch {
    // ignore private mode / storage restrictions
  }
  return "en";
}

export function saveStoredLanguage(lang: LanguageCode): void {
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore private mode / storage restrictions
  }
}

export const FERTILIZER_LABELS: Record<string, Record<LanguageCode, string>> = {
  UREA: { en: "Urea", te: "యూరియా", hi: "यूरिया" },
  DAP: { en: "DAP", te: "డీఏపీ", hi: "डी.ए.पी" },
  MOP: { en: "MOP Potash", te: "ఎంఓపీ పొటాష్", hi: "एम.ओ.पी पोटाश" },
};

export function getLocalizedFertilizerName(
  code: string | undefined,
  fallbackName: string,
  lang: LanguageCode
): string {
  const key = (code || "").toUpperCase();
  return FERTILIZER_LABELS[key]?.[lang] || fallbackName;
}

export interface UIStrings {
  subtitle: string;
  farmerRoleBadge: string;
  changeRole: string;
  chooseLanguagePrompt: string;
  changeLanguage: string;
  roleSelect: {
    heading: string;
    farmerHelper: string;
    adminHelper: string;
    farmerArtLabel: string;
    adminArtLabel: string;
    speakFarmer: string;
    speakAdmin: string;
    footerNote: string;
  };
  yourBooking: string;
  landLabel: string;
  cropLabel: string;
  fertilizerLabel: string;
  quantityLabel: string;
  notSelectedYet: string;
  steps: {
    verify: string;
    choose: string;
    booked: string;
  };
  listen: string;
  voiceModeLabel: string;
  readyStatus: string;
  activeStatus: string;
  bookedStatus: string;
  endedStatus: string;
  idlePrompt: string;
  phoneNumber: string;
  quickProfiles: string;
  startCall: string;
  endCall: string;
  startAgain: string;
  bookAgain: string;
  useKeypad: string;
  hideKeypad: string;
  keypadHint: string;
  backspaceLabel: string;
  clearLabel: string;
  sendLabel: string;
  attemptsLeft: string;
  demoCode: string;
  useIt: string;
  otpLabel: string;
  digitsLabel: string;
  surveyPrefix: string;
  acresUnit: string;
  keepCrop: string;
  changeCrop: string;
  quotaLabel: string;
  bookedLabel: string;
  leftLabel: string;
  bagsUnit: string;
  confirmOrder: string;
  cancelOrder: string;
  bookingRefLabel: string;
  dealerLabel: string;
  distanceUnit: string;
  smsLabel: string;
  smsPending: string;
  smsSent: string;
  smsFailed: string;
  serverWaking: string;
  retry: string;
  languages: {
    te: string;
    en: string;
    hi: string;
  };
}

export const UI_STRINGS: Record<LanguageCode, UIStrings> = {
  en: {
    subtitle: "Fertilizer Booking",
    farmerRoleBadge: "Farmer",
    changeRole: "Change role",
    chooseLanguagePrompt: "Choose your language",
    changeLanguage: "Language",
    roleSelect: {
      heading: "Who are you?",
      farmerHelper: "Book fertilizer by voice",
      adminHelper: "Manage bookings, dealers, stock",
      farmerArtLabel: "Farmer standing by crops with voice bubble",
      adminArtLabel: "Administrator shield with chart and check mark",
      speakFarmer: "Listen: Farmer",
      speakAdmin: "Listen: Administrator",
      footerNote: "Demo prototype: farmer registry and dealer data are sample data.",
    },
    yourBooking: "Your booking",
    landLabel: "Land",
    cropLabel: "Crop",
    fertilizerLabel: "Fertilizer",
    quantityLabel: "Quantity",
    notSelectedYet: "Pending",
    steps: {
      verify: "Verify",
      choose: "Choose",
      booked: "Booked",
    },
    listen: "Listen",
    voiceModeLabel: "Voice",
    readyStatus: "Ready",
    activeStatus: "On Call",
    bookedStatus: "Booked",
    endedStatus: "Call Ended",
    idlePrompt: "Select your phone number and tap Start Call.",
    phoneNumber: "Phone Number",
    quickProfiles: "Test Numbers",
    startCall: "Start Call",
    endCall: "End Call",
    startAgain: "Start Again",
    bookAgain: "Book Again",
    useKeypad: "Use Keypad",
    hideKeypad: "Hide Keypad",
    keypadHint: "Press # to send",
    backspaceLabel: "Backspace",
    clearLabel: "Clear",
    sendLabel: "Send",
    attemptsLeft: "Attempts left",
    demoCode: "Demo code",
    useIt: "Use it",
    otpLabel: "6-Digit Code",
    digitsLabel: "Entered Keys",
    surveyPrefix: "Survey",
    acresUnit: "acres",
    keepCrop: "Keep",
    changeCrop: "Change crop",
    quotaLabel: "Quota",
    bookedLabel: "Booked",
    leftLabel: "Left",
    bagsUnit: "bags",
    confirmOrder: "Confirm Booking",
    cancelOrder: "Cancel",
    bookingRefLabel: "Booking ID",
    dealerLabel: "Dealer",
    distanceUnit: "km",
    smsLabel: "SMS Status",
    smsPending: "Pending",
    smsSent: "SMS Sent",
    smsFailed: "SMS Failed",
    serverWaking: "Server is waking up, retry",
    retry: "Retry",
    languages: {
      te: "తెలుగు",
      en: "English",
      hi: "हिन्दी",
    },
  },
  te: {
    subtitle: "ఎరువుల బుకింగ్",
    farmerRoleBadge: "రైతు",
    changeRole: "పాత్ర మార్చండి", // REVIEW
    chooseLanguagePrompt: "మీ భాషను ఎంచుకోండి",
    changeLanguage: "భాష మార్చు", // REVIEW
    roleSelect: {
      heading: "మీరు ఎవరు?",
      farmerHelper: "వాయిస్ ద్వారా ఎరువులు బుక్ చేయండి", // REVIEW
      adminHelper: "బుకింగ్‌లు, డీలర్లు, నిల్వను నిర్వహించండి", // REVIEW
      farmerArtLabel: "పంటల పక్కన నిలబడి ఉన్న రైతు చిత్రం", // REVIEW
      adminArtLabel: "చార్ట్ మరియు టిక్ గుర్తుతో అడ్మినిస్ట్రేటర్ షీల్డ్", // REVIEW
      speakFarmer: "వినండి: రైతు",
      speakAdmin: "వినండి: అడ్మినిస్ట్రేటర్",
      footerNote: "డెమో నమూనా: రైతు రిజిస్ట్రీ మరియు డీలర్ వివరాలు నమూనా డేటా మాత్రమే.", // REVIEW
    },
    yourBooking: "మీ బుకింగ్",
    landLabel: "భూమి",
    cropLabel: "పంట",
    fertilizerLabel: "ఎరువు",
    quantityLabel: "బస్తాలు",
    notSelectedYet: "ఇంకా ఎంచుకోలేదు", // REVIEW
    steps: {
      verify: "నిర్ధారణ",
      choose: "ఎంపిక",
      booked: "బుక్ అయింది",
    },
    listen: "వినండి",
    voiceModeLabel: "వాయిస్",
    readyStatus: "సిద్ధంగా ఉంది",
    activeStatus: "కాల్‌లో ఉన్నారు", // REVIEW
    bookedStatus: "బుక్ అయింది",
    endedStatus: "కాల్ ముగిసింది",
    idlePrompt: "మీ ఫోన్ నంబర్ ఎంచుకుని కాల్ చేయండి నొక్కండి.", // REVIEW
    phoneNumber: "ఫోన్ నంబర్",
    quickProfiles: "నమూనా నంబర్లు", // REVIEW
    startCall: "కాల్ చేయండి",
    endCall: "కాల్ ఆపండి",
    startAgain: "మళ్ళీ ప్రారంభించండి",
    bookAgain: "మళ్ళీ బుక్ చేయండి",
    useKeypad: "కీప్యాడ్ వాడండి", // REVIEW
    hideKeypad: "కీప్యాడ్ దాచండి", // REVIEW
    keypadHint: "పంపడానికి # నొక్కండి", // REVIEW
    backspaceLabel: "వెనక్కి తొలగించు", // REVIEW
    clearLabel: "తొలగించు",
    sendLabel: "పంపండి",
    attemptsLeft: "మిగిలిన ప్రయత్నాలు", // REVIEW
    demoCode: "డెమో కోడ్", // REVIEW
    useIt: "వాడండి",
    otpLabel: "6 అంకెల కోడ్",
    digitsLabel: "నొక్కిన అంకెలు",
    surveyPrefix: "సర్వే",
    acresUnit: "ఎకరాలు",
    keepCrop: "కొనసాగించు", // REVIEW
    changeCrop: "పంట మార్చు",
    quotaLabel: "కోటా",
    bookedLabel: "బుక్ అయినవి", // REVIEW
    leftLabel: "మిగిలినవి",
    bagsUnit: "బస్తాలు",
    confirmOrder: "బుకింగ్ నిర్ధారించు", // REVIEW
    cancelOrder: "రద్దు చేయి",
    bookingRefLabel: "బుకింగ్ నంబర్",
    dealerLabel: "డీలర్",
    distanceUnit: "కి.మీ",
    smsLabel: "SMS స్థితి",
    smsPending: "పెండింగ్",
    smsSent: "SMS పంపబడింది",
    smsFailed: "SMS విఫలమైంది",
    serverWaking: "సర్వర్ ప్రారంభమవుతోంది, మళ్ళీ ప్రయత్నించండి", // REVIEW
    retry: "మళ్ళీ ప్రయత్నించు",
    languages: {
      te: "తెలుగు",
      en: "English",
      hi: "हिन्दी",
    },
  },
  hi: {
    subtitle: "खाद बुकिंग",
    farmerRoleBadge: "किसान",
    changeRole: "भूमिका बदलें",
    chooseLanguagePrompt: "अपनी भाषा चुनें",
    changeLanguage: "भाषा बदलें",
    roleSelect: {
      heading: "आप कौन हैं?",
      farmerHelper: "आवाज़ से खाद बुक करें",
      adminHelper: "बुकिंग, डीलर और स्टॉक प्रबंधित करें",
      farmerArtLabel: "फसल के पास खड़े किसान का चित्र",
      adminArtLabel: "चार्ट और सही निशान के साथ प्रशासक शील्ड",
      speakFarmer: "सुनें: किसान",
      speakAdmin: "सुनें: प्रशासक",
      footerNote: "डेमो प्रोटोटाइप: किसान रजिस्ट्री और डीलर डेटा केवल सैंपल डेटा है।",
    },
    yourBooking: "आपकी बुकिंग",
    landLabel: "ज़मीन",
    cropLabel: "फसल",
    fertilizerLabel: "खाद",
    quantityLabel: "मात्रा",
    notSelectedYet: "बाकी है",
    steps: {
      verify: "सत्यापन",
      choose: "चुनें",
      booked: "बुक हुआ",
    },
    listen: "सुनें",
    voiceModeLabel: "आवाज़",
    readyStatus: "तैयार",
    activeStatus: "कॉल चालू",
    bookedStatus: "बुक हुआ",
    endedStatus: "कॉल समाप्त",
    idlePrompt: "अपना फ़ोन नंबर चुनें और कॉल शुरू करें दबाएं।",
    phoneNumber: "फ़ोन नंबर",
    quickProfiles: "टेस्ट नंबर",
    startCall: "कॉल शुरू करें",
    endCall: "कॉल समाप्त करें",
    startAgain: "फिर से शुरू करें",
    bookAgain: "फिर से बुक करें",
    useKeypad: "कीपैड खोलें",
    hideKeypad: "कीपैड बंद करें",
    keypadHint: "भेजने के लिए # दबाएं",
    backspaceLabel: "मिटाएं",
    clearLabel: "साफ़ करें",
    sendLabel: "भेजें",
    attemptsLeft: "बाकी प्रयास",
    demoCode: "डेमो कोड",
    useIt: "उपयोग करें",
    otpLabel: "6 अंकों का कोड",
    digitsLabel: "दबाए गए अंक",
    surveyPrefix: "सर्वे",
    acresUnit: "एकड़",
    keepCrop: "जारी रखें",
    changeCrop: "फसल बदलें",
    quotaLabel: "कोटा",
    bookedLabel: "बुक की गई",
    leftLabel: "बाकी",
    bagsUnit: "बोरी",
    confirmOrder: "बुकिंग पक्की करें",
    cancelOrder: "रद्द करें",
    bookingRefLabel: "बुकिंग नंबर",
    dealerLabel: "डीलर",
    distanceUnit: "किमी",
    smsLabel: "SMS स्थिति",
    smsPending: "बाकी",
    smsSent: "SMS भेजा गया",
    smsFailed: "SMS विफल",
    serverWaking: "सर्वर शुरू हो रहा है, फिर प्रयास करें",
    retry: "फिर प्रयास करें",
    languages: {
      te: "తెలుగు",
      en: "English",
      hi: "हिन्दी",
    },
  },
};
