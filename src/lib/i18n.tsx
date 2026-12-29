import { createContext, useContext, useState, useEffect, type ReactNode } from "react";

export type LanguageCode = "en" | "hi" | "te" | "ta" | "kn";

export const LANGUAGES: { code: LanguageCode; label: string; speechLang: string }[] = [
  { code: "en", label: "English", speechLang: "en-IN" },
  { code: "hi", label: "हिन्दी", speechLang: "hi-IN" },
  { code: "te", label: "తెలుగు", speechLang: "te-IN" },
  { code: "ta", label: "தமிழ்", speechLang: "ta-IN" },
  { code: "kn", label: "ಕನ್ನಡ", speechLang: "kn-IN" },
];

type TranslationDict = Record<string, string>;

const TRANSLATIONS: Record<LanguageCode, TranslationDict> = {
  en: {
    "nav.dashboard": "Dashboard",
    "nav.addWork": "Add Work",
    "nav.history": "Job History",
    "nav.assistant": "AI Assistant",
    "nav.savings": "Savings",
    "nav.complaint": "Complaint Generator",
    "nav.unsafe": "Unsafe Report",
    "nav.weekly": "Weekly Summary",
    "nav.profile": "Profile",
    "dash.title": "Dashboard",
    "dash.subtitle": "Fair pay, safety & earnings across all your platforms.",
    "dash.weeklyEarnings": "Weekly Earnings",
    "dash.hoursWorked": "Hours Worked",
    "dash.jobsCompleted": "Jobs Completed",
    "dash.underpaidJobs": "Underpaid Jobs",
    "dash.quickAdd": "Log / Scan Job",
    "dash.quickUnsafe": "I Feel Unsafe",
    "dash.quickChat": "Ask AI",
    "dash.aiInsight": "AI Weekly Insight",
    "dash.recentJobs": "Recent Jobs",
    "dash.draftComplaint": "Draft Complaint",
    "unsafe.tapButton": "I Feel Unsafe — Draft Alert",
    "add.scanTitle": "Scan Screenshot (OCR)",
    "add.save": "Save Work",
  },
  hi: {
    "nav.dashboard": "डैशबोर्ड",
    "nav.addWork": "काम जोड़ें",
    "nav.history": "काम का इतिहास",
    "nav.assistant": "AI सहायक",
    "nav.savings": "बचत",
    "nav.complaint": "शिकायत पत्र",
    "nav.unsafe": "असुरक्षित रिपोर्ट",
    "nav.weekly": "साप्ताहिक रिपोर्ट",
    "nav.profile": "प्रोफ़ाइल",
    "dash.title": "डैशबोर्ड",
    "dash.subtitle": "सभी प्लेटफॉर्म पर उचित भुगतान और सुरक्षा।",
    "dash.weeklyEarnings": "साप्ताहिक कमाई",
    "dash.hoursWorked": "कुल घंटे",
    "dash.jobsCompleted": "पूर्ण काम",
    "dash.underpaidJobs": "कम भुगतान वाले काम",
    "dash.quickAdd": "काम / स्क्रीनशॉट जोड़ें",
    "dash.quickUnsafe": "मैं असुरक्षित हूँ",
    "dash.quickChat": "AI से पूछें",
    "dash.aiInsight": "AI साप्ताहिक सुझाव",
    "dash.recentJobs": "हाल के काम",
    "dash.draftComplaint": "शिकायत लिखें",
    "unsafe.tapButton": "मैं असुरक्षित हूँ — अलर्ट बनाएँ",
    "add.scanTitle": "स्क्रीनशॉट स्कैन करें (OCR)",
    "add.save": "काम सहेजें",
  },
  te: {
    "nav.dashboard": "డాష్‌బోర్డ్",
    "nav.addWork": "పని జోడించు",
    "nav.history": "పని చరిత్ర",
    "nav.assistant": "AI సహాయకుడు",
    "nav.savings": "పొదుపు",
    "nav.complaint": "ఫిర్యాదు పత్రం",
    "nav.unsafe": "అసురక్షిత నివేదిక",
    "nav.weekly": "వారపు సారాంశం",
    "nav.profile": "ప్రొఫైల్",
    "dash.title": "డాష్‌బోర్డ్",
    "dash.subtitle": "మీ అన్ని ప్లాట్‌ఫారమ్‌లలో న్యాయమైన వేతనం & భద్రత.",
    "dash.weeklyEarnings": "వారపు ఆదాయం",
    "dash.hoursWorked": "పని గంటలు",
    "dash.jobsCompleted": "పూర్తయిన పనులు",
    "dash.underpaidJobs": "తక్కువ చెల్లింపు పనులు",
    "dash.quickAdd": "పని / స్క్రీన్‌షాట్ జోడించు",
    "dash.quickUnsafe": "నేను అసురక్షితంగా ఉన్నాను",
    "dash.quickChat": "AIని అడగండి",
    "dash.aiInsight": "AI వారపు విశ్లేషణ",
    "dash.recentJobs": "తాజా పనులు",
    "dash.draftComplaint": "ఫిర్యాదు రాయండి",
    "unsafe.tapButton": "నేను అసురక్షితంగా ఉన్నాను — అలర్ట్",
    "add.scanTitle": "స్క్రీన్‌షాట్ స్కాన్ (OCR)",
    "add.save": "సేవ్ చేయండి",
  },
  ta: {
    "nav.dashboard": "முகப்பு",
    "nav.addWork": "வேலை சேர்",
    "nav.history": "வேலை வரலாறு",
    "nav.assistant": "AI உதவியாளர்",
    "nav.savings": "சேமிப்பு",
    "nav.complaint": "புகார் கடிதம்",
    "nav.unsafe": "பாதுகாப்பு புகார்",
    "nav.weekly": "வாராந்திர அறிக்கை",
    "nav.profile": "சுயவிவரம்",
    "dash.title": "முகப்பு",
    "dash.subtitle": "அனைத்து செயலிகளிலும் நியாயமான ஊதியம் மற்றும் பாதுகாப்பு.",
    "dash.weeklyEarnings": "வாராந்திர வருமானம்",
    "dash.hoursWorked": "வேலை மணி",
    "dash.jobsCompleted": "முடிந்த வேலைகள்",
    "dash.underpaidJobs": "குறைவான ஊதியம்",
    "dash.quickAdd": "வேலை / ஸ்கிரீன்ஷாட்",
    "dash.quickUnsafe": "பாதுகாப்பில்லை",
    "dash.quickChat": "AI இடம் கேள்",
    "dash.aiInsight": "AI வாராந்திர தகவல்",
    "dash.recentJobs": "சமீபத்திய வேலைகள்",
    "dash.draftComplaint": "புகார் எழுது",
    "unsafe.tapButton": "பாதுகாப்பில்லை — எச்சரிக்கை அனுப்பு",
    "add.scanTitle": "ஸ்கிரீன்ஷாட் ஸ்கேன் (OCR)",
    "add.save": "சேமி",
  },
  kn: {
    "nav.dashboard": "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
    "nav.addWork": "ಕೆಲಸ ಸೇರಿಸಿ",
    "nav.history": "ಕೆಲಸದ ಇತಿಹಾಸ",
    "nav.assistant": "AI ಸಹಾಯಕ",
    "nav.savings": "ಉಳಿತಾಯ",
    "nav.complaint": "ದೂರು ಪತ್ರ",
    "nav.unsafe": "ಅಸುರಕ್ಷಿತ ವರದಿ",
    "nav.weekly": "ವಾರದ ಸಾರಾಂಶ",
    "nav.profile": "ಪ್ರೊಫೈಲ್",
    "dash.title": "ಡ್ಯಾಶ್‌ಬೋರ್ಡ್",
    "dash.subtitle": "ಎಲ್ಲಾ ಪ್ಲಾಟ್‌ಫಾರ್ಮ್‌ಗಳಲ್ಲಿ ನ್ಯಾಯಯುತ ವೇತನ ಮತ್ತು ಸುರಕ್ಷತೆ.",
    "dash.weeklyEarnings": "ವಾರದ ಆದಾಯ",
    "dash.hoursWorked": "ಕೆಲಸದ ಗಂಟೆಗಳು",
    "dash.jobsCompleted": "ಮುಗಿದ ಕೆಲಸಗಳು",
    "dash.underpaidJobs": "ಕಡಿಮೆ ಪಾವತಿ ಕೆಲಸಗಳು",
    "dash.quickAdd": "ಕೆಲಸ / ಸ್ಕ್ರೀನ್‌ಶಾಟ್",
    "dash.quickUnsafe": "ನಾನು ಅಸುರಕ್ಷಿತನಾಗಿದ್ದೇನೆ",
    "dash.quickChat": "AI ಕೇಳಿ",
    "dash.aiInsight": "AI ವಾರದ ವಿಶ್ಲೇಷಣೆ",
    "dash.recentJobs": "ಇತ್ತೀಚಿನ ಕೆಲಸಗಳು",
    "dash.draftComplaint": "ದೂರು ಬರೆಯಿರಿ",
    "unsafe.tapButton": "ನಾನು ಅಸುರಕ್ಷಿತನಾಗಿದ್ದೇನೆ — ಎಚ್ಚರಿಕೆ",
    "add.scanTitle": "ಸ್ಕ್ರೀನ್‌ಶಾಟ್ ಸ್ಕ್ಯಾನ್ (OCR)",
    "add.save": "ಉಳಿಸಿ",
  },
};

type LanguageContextValue = {
  language: LanguageCode;
  setLanguage: (lang: LanguageCode) => void;
  t: (key: string, fallback?: string) => string;
  speechLang: string;
};

const LanguageContext = createContext<LanguageContextValue>({
  language: "en",
  setLanguage: () => {},
  t: (k, fb) => fb ?? TRANSLATIONS.en[k] ?? k,
  speechLang: "en-IN",
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<LanguageCode>("en");

  useEffect(() => {
    const saved = window.localStorage.getItem("gigshield_lang") as LanguageCode | null;
    if (saved && saved in TRANSLATIONS) {
      setLanguageState(saved);
    }
  }, []);

  const setLanguage = (lang: LanguageCode) => {
    setLanguageState(lang);
    if (typeof window !== "undefined") {
      window.localStorage.setItem("gigshield_lang", lang);
    }
  };

  const t = (key: string, fallback?: string) =>
    TRANSLATIONS[language][key] ?? TRANSLATIONS.en[key] ?? fallback ?? key;

  const speechLang = LANGUAGES.find((l) => l.code === language)?.speechLang ?? "en-IN";

  return (
    <LanguageContext.Provider value={{ language, setLanguage, t, speechLang }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  return useContext(LanguageContext);
}
