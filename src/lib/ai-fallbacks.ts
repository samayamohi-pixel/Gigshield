/**
 * Explicit per-language deterministic fallback messages (en, hi, te, ta, kn).
 * Used ONLY when the live AI backend is unavailable or unconfigured.
 * Never labeled as AI-generated in the UI.
 */
import type { LanguageCode } from "./i18n";

export function normalizeLang(lang?: string): LanguageCode {
  if (lang === "hi" || lang === "te" || lang === "ta" || lang === "kn" || lang === "en") {
    return lang;
  }
  return "en";
}

export const SUGGESTED_PROMPTS: Record<LanguageCode, string[]> = {
  en: [
    "Was my ₹145 payout for 22 km Swiggy fair?",
    "What are my rights as a gig worker?",
    "How do I raise a complaint?",
    "How can I save more each week?",
    "I feel unsafe on a night shift",
  ],
  hi: [
    "22 km Swiggy के लिए ₹145 उचित भुगतान था?",
    "गिग वर्कर के रूप में मेरे क्या अधिकार हैं?",
    "शिकायत कैसे दर्ज करें?",
    "हर हफ्ते ज़्यादा बचत कैसे करूँ?",
    "नाइट शिफ्ट में मैं असुरक्षित महसूस कर रहा हूँ",
  ],
  te: [
    "22 km Swiggy కి ₹145 న్యాయమైన చెల్లింపేనా?",
    "గిగ్ వర్కర్‌గా నా హక్కులు ఏమిటి?",
    "ఫిర్యాదు ఎలా చేయాలి?",
    "ప్రతి వారం ఎక్కువ ఎలా పొదుపు చేయాలి?",
    "రాత్రి షిఫ్ట్‌లో నాకు అసురక్షితంగా అనిపిస్తోంది",
  ],
  ta: [
    "22 km Swiggy-க்கு ₹145 நியாயமான கட்டணமா?",
    "கிக் தொழிலாளராக என் உரிமைகள் என்ன?",
    "புகார் எப்படி பதிவு செய்வது?",
    "வாரந்தோறும் அதிகம் சேமிப்பது எப்படி?",
    "இரவு ஷிப்டில் பாதுகாப்பற்றதாக உணர்கிறேன்",
  ],
  kn: [
    "22 km Swiggy ಗೆ ₹145 ನ್ಯಾಯಯುತ ಪಾವತಿಯೇ?",
    "ಗಿಗ್ ಕಾರ್ಮಿಕನಾಗಿ ನನ್ನ ಹಕ್ಕುಗಳು ಯಾವುವು?",
    "ದೂರು ಹೇಗೆ ದಾಖಲಿಸುವುದು?",
    "ಪ್ರತಿ ವಾರ ಹೆಚ್ಚು ಉಳಿತಾಯ ಮಾಡುವುದು ಹೇಗೆ?",
    "ರಾತ್ರಿ ಶಿಫ್ಟ್‌ನಲ್ಲಿ ನನಗೆ ಅಸುರಕ್ಷಿತವಾಗಿ ಅನಿಸುತ್ತಿದೆ",
  ],
};

export const ASSISTANT_WELCOME: Record<LanguageCode, string> = {
  en: "Hi! I'm your GigShield assistant. Ask whether a fare was fair, about worker rights, complaints, savings, or safety. Live AI is optional — deterministic formula answers always work offline. Voice input is optional and only starts when you tap the mic.",
  hi: "नमस्ते! मैं आपका GigShield सहायक हूँ। पूछें कि क्या किराया उचित था, श्रमिक अधिकार, शिकायत, बचत या सुरक्षा के बारे में। ऑफ़लाइन होने पर भी फ़ॉर्मूला-आधारित उत्तर मिलते हैं। वॉइस इनपुट वैकल्पिक है और माइक दबाने पर ही शुरू होता है।",
  te: "నమస్కారం! నేను మీ GigShield సహాయకుడిని. చెల్లింపు న్యాయమైందా, కార్మిక హక్కులు, ఫిర్యాదులు, పొదుపు లేదా భద్రత గురించి అడగండి. ఆఫ్‌లైన్‌లో కూడా ఫార్ములా ఆధారిత సమాధానాలు అందుబాటులో ఉంటాయి. వాయిస్ ఇన్‌పుట్ ఐచ్ఛికం — మైక్ నొక్కితేనే మొదలవుతుంది.",
  ta: "வணக்கம்! நான் உங்கள் GigShield உதவியாளர். கட்டணம் நியாயமானதா, தொழிலாளர் உரிமைகள், புகார்கள், சேமிப்பு அல்லது பாதுகாப்பு பற்றி கேளுங்கள். ஆஃப்லைனிலும் சூத்திர அடிப்படை பதில்கள் கிடைக்கும். குரல் உள்ளீடு விருப்பமானது — மைக்கைத் தட்டினால் மட்டுமே தொடங்கும்.",
  kn: "ನಮಸ್ಕಾರ! ನಾನು ನಿಮ್ಮ GigShield ಸಹಾಯಕ. ಪಾವತಿ ನ್ಯಾಯಯುತವೇ, ಕಾರ್ಮಿಕ ಹಕ್ಕುಗಳು, ದೂರುಗಳು, ಉಳಿತಾಯ ಅಥವಾ ಸುರಕ್ಷತೆ ಬಗ್ಗೆ ಕೇಳಿ. ಆಫ್‌ಲೈನ್‌ನಲ್ಲೂ ಸೂತ್ರ ಆಧಾರಿತ ಉತ್ತರಗಳು ಸಿಗುತ್ತವೆ. ಧ್ವನಿ ಇನ್‌ಪುಟ್ ಐಚ್ಛಿಕ — ಮೈಕ್ ಒತ್ತಿದಾಗ ಮಾತ್ರ ಪ್ರಾರಂಭವಾಗುತ್ತದೆ.",
};

export function buildChatFallback(
  kind: "fare" | "fareNoDistance" | "rights" | "complaint" | "savings" | "safety" | "general",
  langInput: string,
  params: {
    km?: number;
    gigType?: string;
    rate?: number;
    breakevenKm?: number;
    expected?: number;
    paid?: number;
    diff?: number;
    status?: string;
    message?: string;
    rateLimited?: boolean;
  } = {},
): string {
  const lang = normalizeLang(langInput);
  if (kind === "fareNoDistance") {
    const gigType = params.gigType ?? "Cab";
    const rate = params.rate ?? 8;
    const paid = params.paid;
    const bk = params.breakevenKm;
    const hasBk = paid !== undefined && bk !== undefined;
    const paidPart: Record<LanguageCode, string> = {
      en: hasBk ? ` For ₹${paid}, the breakeven distance is ${bk} km — shorter than ${bk} km means above the estimate (overpaid vs formula), longer than ${bk} km means below the estimate (underpaid if >10% below).` : "",
      hi: hasBk ? ` ₹${paid} के लिए संतुलन दूरी ${bk} km है — इससे कम दूरी हो तो अनुमान से अधिक भुगतान, और अधिक दूरी हो तो कम भुगतान (>10% कम होने पर फ़्लैग)।` : "",
      te: hasBk ? ` ₹${paid} కి సమతౌల్య దూరం ${bk} km — దీనికంటే తక్కువ దూరం అయితే అంచనా కంటే ఎక్కువ చెల్లింపు, ఎక్కువ దూరం అయితే తక్కువ చెల్లింపు.` : "",
      ta: hasBk ? ` ₹${paid} க்கு சமநிலை தூரம் ${bk} km — இதை விட குறைவான தூரம் எனில் மதிப்பீட்டை விட அதிகம், அதிகமான தூரம் எனில் குறைவு.` : "",
      kn: hasBk ? ` ₹${paid} ಗೆ ಸಮತೋಲನ ದೂರ ${bk} km — ಇದಕ್ಕಿಂತ ಕಡಿಮೆ ದೂರವಾದರೆ ಅಂದಾಜಿಗಿಂತ ಹೆಚ್ಚು ಪಾವತಿ, ಹೆಚ್ಚು ದೂರವಾದರೆ ಕಡಿಮೆ ಪಾವತಿ.` : "",
    };
    const map: Record<LanguageCode, string> = {
      en: `For ${gigType}, GigShield's formula estimate is ₹40 base + ₹${rate}/km.${paidPart.en} Share the exact distance in km and I'll calculate the exact estimate. (Reference estimate only, not a guaranteed legal wage.)`,
      hi: `${gigType} के लिए GigShield अनुमान फ़ॉर्मूला ₹40 बेस + ₹${rate}/km है।${paidPart.hi} सटीक दूरी (km) बताएँ तो मैं पूरा हिसाब निकाल दूँगा। (केवल संदर्भ अनुमान, कानूनी वेतन गारंटी नहीं।)`,
      te: `${gigType} కోసం GigShield అంచనా ఫార్ములా ₹40 బేస్ + ₹${rate}/km.${paidPart.te} ఖచ్చితమైన దూరాన్ని (km) చెబితే నేను ఖచ్చితమైన అంచనా చెబుతాను.`,
      ta: `${gigType} க்கு GigShield மதிப்பீட்டு சூத்திரம் ₹40 அடிப்படை + ₹${rate}/km.${paidPart.ta} சரியான தூரத்தை (km) பகிர்ந்தால் துல்லியமாக கணக்கிடுவேன்.`,
      kn: `${gigType} ಗೆ GigShield ಅಂದಾಜು ಸೂತ್ರ ₹40 ಮೂಲ + ₹${rate}/km.${paidPart.kn} ನಿಖರ ದೂರ (km) ತಿಳಿಸಿದರೆ ನಿಖರ ಲೆಕ್ಕ ನೀಡುತ್ತೇನೆ.`,
    };
    return map[lang];
  }
  if (kind === "fare") {
    const km = params.km ?? 0;
    const gigType = params.gigType ?? "Food Delivery";
    const expected = params.expected ?? 0;
    const paid = params.paid ?? 0;
    const diff = params.diff ?? 0;
    const shortAbs = Math.abs(diff);
    const isShort = diff < 0;
    const isUnderpaid = params.status === "Possible Underpayment";
    const map: Record<LanguageCode, string> = {
      en: `For a ${km} km ${gigType} trip, the estimate formula expects ₹${expected} (₹40 base + per-km rate). Compared to ₹${paid}, this is marked "${isUnderpaid ? "Possible Underpayment" : "Fair"}"${isShort ? ` — ₹${shortAbs} below estimate` : ""}. Note: this is a reference estimate, not a guaranteed legal wage. Save a screenshot if you plan to draft a complaint.`,
      hi: `${km} km ${gigType} ट्रिप के लिए अनुमानित फ़ॉर्मूला राशि ₹${expected} है (₹40 बेस + प्रति किमी दर)। ₹${paid} की तुलना में इसे "${isUnderpaid ? "कम भुगतान की संभावना" : "उचित"}" माना गया है${isShort ? ` (₹${shortAbs} कम)` : ""}। यह संदर्भ अनुमान है, कानूनी न्यूनतम वेतन की गारंटी नहीं। शिकायत के लिए स्क्रीनशॉट सहेजें।`,
      te: `${km} km ${gigType} ట్రిప్‌కు అంచనా ఫార్ములా మొత్తం ₹${expected} (₹40 బేస్ + కి.మీ. రేటు). ₹${paid} తో పోలిస్తే ఇది "${isUnderpaid ? "తక్కువ చెల్లింపు అవకాశం" : "న్యాయమైనది"}"${isShort ? ` (₹${shortAbs} తక్కువ)` : ""}. ఇది సూచన అంచనా మాత్రమే, చట్టబద్ధమైన కనీస వేతన హామీ కాదు. ఫిర్యాదు కోసం స్క్రీన్‌షాట్ దాచుకోండి.`,
      ta: `${km} km ${gigType} பயணத்திற்கு மதிப்பீட்டு சூத்திரத் தொகை ₹${expected} (₹40 அடிப்படை + கி.மீ. வீதம்). ₹${paid} உடன் ஒப்பிடும்போது இது "${isUnderpaid ? "குறைவான ஊதிய வாய்ப்பு" : "நியாயமானது"}"${isShort ? ` (₹${shortAbs} குறைவு)` : ""}. இது குறிப்பு மதிப்பீடு மட்டுமே, சட்டப்பூர்வ உத்தரவாத ஊதியம் அல்ல.`,
      kn: `${km} km ${gigType} ಪ್ರವಾಸಕ್ಕೆ ಅಂದಾಜು ಸೂತ್ರದ ಮೊತ್ತ ₹${expected} (₹40 ಮೂಲ + ಕಿ.ಮೀ. ದರ). ₹${paid} ಗೆ ಹೋಲಿಸಿದರೆ ಇದು "${isUnderpaid ? "ಕಡಿಮೆ ಪಾವತಿ ಸಾಧ್ಯತೆ" : "ನ್ಯಾಯಯುತ"}"${isShort ? ` (₹${shortAbs} ಕಡಿಮೆ)` : ""}. ಇದು ಉಲ್ಲೇಖ ಅಂದಾಜು ಮಾತ್ರ, ಕಾನೂನುಬದ್ಧ ಕನಿಷ್ಠ ವೇತನದ ಖಾತರಿಯಲ್ಲ.`,
    };
    return map[lang];
  }
  if (kind === "rights") {
    const map: Record<LanguageCode, string> = {
      en: "In India, gig and platform workers are recognized under the Code on Social Security, 2020 (registration available via e-Shram). Keep trip screenshots and payout records. Note: this is general information, not legal advice — check your state's Gig Worker Welfare Board rules for current entitlements.",
      hi: "भारत में गिग और प्लेटफ़ॉर्म श्रमिकों को सामाजिक सुरक्षा संहिता, 2020 के तहत मान्यता प्राप्त है (e-Shram पर पंजीकरण उपलब्ध)। ट्रिप स्क्रीनशॉट और भुगतान रिकॉर्ड सुरक्षित रखें। यह सामान्य जानकारी है, कानूनी सलाह नहीं।",
      te: "భారతదేశంలో గిగ్ మరియు ప్లాట్‌ఫారమ్ కార్మికులు సోషల్ సెక్యూరిటీ కోడ్, 2020 కింద గుర్తించబడ్డారు (e-Shram నమోదు అందుబాటులో ఉంది). ట్రిప్ స్క్రీన్‌షాట్‌లు మరియు చెల్లింపు రికార్డులను భద్రపరచండి. ఇది సాధారణ సమాచారం మాత్రమే, న్యాయ సలహా కాదు.",
      ta: "இந்தியாவில் கிக் தொழிலாளர்கள் சமூகப் பாதுகாப்புச் சட்டம், 2020 கீழ் அங்கீகரிக்கப்பட்டுள்ளனர் (e-Shram பதிவு உள்ளது). பயண ஸ்கிரீன்ஷாட்கள் மற்றும் கட்டணப் பதிவுகளைப் பாதுகாக்கவும். இது பொதுத் தகவல் மட்டுமே, சட்ட ஆலோசனை அல்ல.",
      kn: "ಭಾರತದಲ್ಲಿ ಗಿಗ್ ಕಾರ್ಮಿಕರನ್ನು ಸಾಮಾಜಿಕ ಭದ್ರತಾ ಸಂಹಿತೆ, 2020 ಅಡಿಯಲ್ಲಿ ಗುರುತಿಸಲಾಗಿದೆ (e-Shram ನೋಂದಣಿ ಲಭ್ಯ). ಟ್ರಿಪ್ ಸ್ಕ್ರೀನ್‌ಶಾಟ್‌ಗಳು ಮತ್ತು ಪಾವತಿ ದಾಖಲೆಗಳನ್ನು ಉಳಿಸಿಕೊಳ್ಳಿ. ಇದು ಸಾಮಾನ್ಯ ಮಾಹಿತಿ ಮಾತ್ರ, ಕಾನೂನು ಸಲಹೆಯಲ್ಲ.",
    };
    return map[lang];
  }
  if (kind === "complaint") {
    const map: Record<LanguageCode, string> = {
      en: "Open the Complaint Generator to prepare a copyable draft showing actual vs estimated ₹ payout. GigShield never sends complaints automatically — review the draft carefully, send it through your platform's support channel, and track the 48-hour reminder locally.",
      hi: "शिकायत पत्र जनरेटर खोलकर वास्तविक बनाम अनुमानित ₹ भुगतान वाला कॉपी करने योग्य ड्राफ़्ट बनाएँ। GigShield अपने आप शिकायत नहीं भेजता — ड्राफ़्ट जाँचकर खुद भेजें और 48-घंटे का रिमाइंडर ट्रैक करें।",
      te: "వాస్తవ vs అంచనా ₹ చెల్లింపుతో కాపీ చేయగల డ్రాఫ్ట్ కోసం ఫిర్యాదు పత్రం పేజీని తెరవండి. GigShield ఆటోమేటిక్‌గా ఏదీ పంపదు — డ్రాఫ్ట్‌ను సమీక్షించి మీరే పంపండి.",
      ta: "உண்மையான மற்றும் மதிப்பிடப்பட்ட ₹ தொகையைக் காட்டும் வரைவைத் தயாரிக்க புகார் கடிதம் பக்கத்தைத் திறக்கவும். GigShield தானாக எதையும் அனுப்பாது — வரைவைச் சரிபார்த்து நீங்களே அனுப்பவும்.",
      kn: "ವಾಸ್ತವ ಮತ್ತು ಅಂದಾಜು ₹ ಪಾವತಿಯ ಕರಡು ತಯಾರಿಸಲು ದೂರು ಪತ್ರ ಪುಟ ತೆರೆಯಿರಿ. GigShield ತಾನಾಗಿ ಏನನ್ನೂ ಕಳುಹಿಸುವುದಿಲ್ಲ — ಕರಡನ್ನು ಪರಿಶೀಲಿಸಿ ನೀವೇ ಕಳುಹಿಸಿ.",
    };
    return map[lang];
  }
  if (kind === "savings") {
    const map: Record<LanguageCode, string> = {
      en: "Setting aside 15% of weekly earnings is a steady starting point. Open the Savings tab to adjust your target and compare the exact timeline — adding ₹200/week shows how many weeks you save.",
      hi: "साप्ताहिक कमाई का 15% अलग रखना एक अच्छा शुरुआती लक्ष्य है। बचत टैब खोलकर अपना लक्ष्य बदलें और सटीक समय देखें — ₹200/हफ्ता अतिरिक्त जोड़ने पर कितने हफ्ते बचते हैं, यह वहीं दिखता है।",
      te: "వారపు ఆదాయంలో 15% పొదుపు చేయడం మంచి ప్రారంభం. పొదుపు ట్యాబ్‌లో మీ లక్ష్యాన్ని మార్చి ఖచ్చితమైన సమయాన్ని చూడండి — వారానికి ₹200 అదనంగా చేర్చడం వల్ల తగ్గే వారాలను అక్కడ చూపిస్తుంది.",
      ta: "வார வருமானத்தில் 15% சேமிப்பது சிறந்த தொடக்கம். சேமிப்பு தாவலில் உங்கள் இலக்கை மாற்றி துல்லியமான கால அளவைக் காணலாம் — வாரம் ₹200 கூடுதலாக சேர்த்தால் எத்தனை வாரங்கள் குறையும் என்பதைப் பார்க்கலாம்.",
      kn: "ವಾರದ ಆದಾಯದ 15% ಉಳಿಸುವುದು ಉತ್ತಮ ಆರಂಭ. ಉಳಿತಾಯ ಟ್ಯಾಬ್‌ನಲ್ಲಿ ನಿಮ್ಮ ಗುರಿ ಬದಲಾಯಿಸಿ ನಿಖರ ಅವಧಿಯನ್ನು ನೋಡಿ — ವಾರಕ್ಕೆ ₹200 ಹೆಚ್ಚಿಸಿದರೆ ಎಷ್ಟು ವಾರ ಉಳಿಯುತ್ತದೆ ಎಂಬುದನ್ನು ಅದು ತೋರಿಸುತ್ತದೆ.",
    };
    return map[lang];
  }
  if (kind === "safety") {
    const map: Record<LanguageCode, string> = {
      en: "Open Unsafe Report to draft a message for your trusted contact. Location access is requested only when you tap the button, and manual location text works as a fallback. Nothing is sent automatically — review, copy, or open WhatsApp/SMS yourself.",
      hi: "असुरक्षित रिपोर्ट खोलकर अपने विश्वसनीय संपर्क के लिए संदेश का ड्राफ़्ट बनाएँ। लोकेशन अनुमति केवल बटन दबाने पर माँगी जाती है और मैनुअल पता भी डाल सकते हैं। कुछ भी अपने आप नहीं भेजा जाता।",
      te: "అసురక్షిత నివేదిక తెరిచి మీ నమ్మకమైన సంప్రదింపు కోసం సందేశ డ్రాఫ్ట్ సిద్ధం చేయండి. మీరు బటన్ నొక్కితేనే లొకేషన్ అనుమతి అడుగుతుంది, మాన్యువల్ లొకేషన్ కూడా ఇవ్వచ్చు. ఆటోమేటిక్‌గా ఏదీ పంపబడదు.",
      ta: "பாதுகாப்பு புகார் பக்கத்தைத் திறந்து உங்கள் நம்பிக்கையான தொடர்புக்கு வரைவுச் செய்தியைத் தயாரிக்கவும். பொத்தானை அழுத்தினால் மட்டுமே இருப்பிட அனுமதி கேட்கப்படும்; கைமுறை இருப்பிடமும் கொடுக்கலாம். தானாக எதுவும் அனுப்பப்படாது.",
      kn: "ಅಸುರಕ್ಷಿತ ವರದಿ ತೆರೆದು ನಿಮ್ಮ ನಂಬಿಕಸ್ಥ ಸಂಪರ್ಕಕ್ಕಾಗಿ ಸಂದೇಶ ಕರಡು ಸಿದ್ಧಪಡಿಸಿ. ಬಟನ್ ಒತ್ತಿದಾಗ ಮಾತ್ರ ಲೊಕೇಶನ್ ಅನುಮತಿ ಕೇಳಲಾಗುತ್ತದೆ; ಕೈಯಾರೆ ಸ್ಥಳವನ್ನೂ ಬರೆಯಬಹುದು. ತಾನಾಗಿ ಏನನ್ನೂ ಕಳುಹಿಸಲಾಗುವುದಿಲ್ಲ.",
    };
    return map[lang];
  }
  const msg = params.message ?? "";
  if (params.rateLimited) {
    const rl: Record<LanguageCode, string> = {
      en: `Live AI temporarily hit its daily rate limit, so I'm using offline formulas right now. I received: "${msg}". Share distance in km and ₹ payout for an instant fare check, or use the Job History / Complaint / Savings / Unsafe Report tabs.`,
      hi: `लाइव AI की दैनिक सीमा अभी पूरी हो गई है, इसलिए ऑफ़लाइन फ़ॉर्मूला मोड सक्रिय है। आपका संदेश: "${msg}"। तुरंत जाँच के लिए दूरी (km) और ₹ राशि बताएँ।`,
      te: `లైవ్ AI రోజువారీ పరిమితి తాత్కాలికంగా పూర్తయింది — ఆఫ్‌లైన్ ఫార్ములా సమాధానాలు అందుబాటులో ఉన్నాయి. మీ సందేశం: "${msg}". తక్షణ తనిఖీ కోసం దూరం (km) మరియు ₹ మొత్తం చెప్పండి.`,
      ta: `நேரலை AI தினசரி வரம்பு தற்காலிகமாக நிறைவடைந்துள்ளது — ஆஃப்லைன் சூத்திர முறை இயங்குகிறது. உங்கள் செய்தி: "${msg}". தூரம் (km) மற்றும் ₹ தொகையைப் பகிர்ந்தால் உடனடியாகச் சரிபார்ப்பேன்.`,
      kn: `ಲೈವ್ AI ದೈನಂದಿನ ಮಿತಿ ತಾತ್ಕಾಲಿಕವಾಗಿ ತಲುಪಿದೆ — ಆಫ್‌ಲೈನ್ ಸೂತ್ರ ಮೋಡ್ ಸಕ್ರಿಯವಾಗಿದೆ. ನಿಮ್ಮ ಸಂದೇಶ: "${msg}". ತಕ್ಷಣದ ಪರಿಶೀಲನೆಗೆ ದೂರ (km) ಮತ್ತು ₹ ಮೊತ್ತ ತಿಳಿಸಿ.`,
    };
    return rl[lang];
  }
  const map: Record<LanguageCode, string> = {
    en: `Offline demo mode (no live AI connected). I received: "${msg}". You can check fare formulas, log jobs, scan screenshots locally with OCR, review savings timelines, and draft complaints or safety messages here.`,
    hi: `ऑफ़लाइन डेमो मोड (लाइव AI जुड़ा नहीं है)। आपका संदेश मिला: "${msg}"। यहाँ आप किराया फ़ॉर्मूला जाँच सकते हैं, काम जोड़ सकते हैं, लोकल OCR स्कैन कर सकते हैं, बचत योजना और ड्राफ़्ट बना सकते हैं।`,
    te: `ఆఫ్‌లైన్ డెమో మోడ్ (లైవ్ AI కనెక్ట్ కాలేదు). మీ సందేశం అందింది: "${msg}". ఇక్కడ మీరు ఫార్ములా అంచనాలు, పనులు, లోకల్ OCR స్కాన్, పొదుపు మరియు డ్రాఫ్ట్‌లను ఉపయోగించవచ్చు.`,
    ta: `ஆஃப்லைன் டெமோ முறை (நேரலை AI இணைக்கப்படவில்லை). உங்கள் செய்தி: "${msg}". இங்கே கட்டண சூத்திரம், வேலை பதிவு, உள்ளூர் OCR ஸ்கேன், சேமிப்பு மற்றும் வரைவுகளைப் பயன்படுத்தலாம்.`,
    kn: `ಆಫ್‌ಲೈನ್ ಡೆಮೊ ಮೋಡ್ (ಲೈವ್ AI ಸಂಪರ್ಕವಾಗಿಲ್ಲ). ನಿಮ್ಮ ಸಂದೇಶ ಸಿಕ್ಕಿದೆ: "${msg}". ಇಲ್ಲಿ ನೀವು ದರ ಸೂತ್ರ, ಕೆಲಸ ದಾಖಲೆ, ಸ್ಥಳೀಯ OCR ಸ್ಕ್ಯಾನ್, ಉಳಿತಾಯ ಮತ್ತು ಕರಡುಗಳನ್ನು ಬಳಸಬಹುದು.`,
  };
  return map[lang];
}

export function buildWeeklyInsightFallback(
  langInput: string,
  params: {
    periodLabel: string;
    totalEarnings: number;
    topPlatform?: [string, number];
    weekOverWeekPct: number | null;
    previousEarnings: number;
    underpaidJobs: number;
    totalShortfall: number;
    nightUnderpaid: number;
  },
): string {
  const lang = normalizeLang(langInput);
  const total = params.totalEarnings.toLocaleString("en-IN");
  const prev = params.previousEarnings.toLocaleString("en-IN");
  const gap = params.totalShortfall.toLocaleString("en-IN");
  const topName = params.topPlatform?.[0] ?? "—";
  const topAmt = params.topPlatform ? params.topPlatform[1].toLocaleString("en-IN") : "0";
  const wow =
    params.weekOverWeekPct !== null
      ? `${Math.abs(params.weekOverWeekPct)}% ${params.weekOverWeekPct >= 0 ? "↑" : "↓"} (₹${total} vs ₹${prev})`
      : "";

  const map: Record<LanguageCode, string> = {
    en: `- **Period (${params.periodLabel})**: Earned ₹${total}${params.topPlatform ? `, led by ${topName} (₹${topAmt})` : ""}. ${wow}\n- **Fairness check**: ${params.underpaidJobs} job(s) flagged for possible underpayment${params.totalShortfall > 0 ? ` (₹${gap} estimated shortfall)` : ""}.\n- **Night shifts**: ${params.nightUnderpaid > 0 ? `${params.nightUnderpaid} flagged job(s) occurred on night shifts — review fare breakdowns carefully.` : "No night-shift underpayments in this period."}`,
    hi: `- **अवधि (${params.periodLabel})**: कुल कमाई ₹${total}${params.topPlatform ? `, शीर्ष प्लेटफ़ॉर्म ${topName} (₹${topAmt})` : ""}। ${wow}\n- **उचित भुगतान जाँच**: ${params.underpaidJobs} कामों में कम भुगतान की संभावना${params.totalShortfall > 0 ? ` (₹${gap} अनुमानित अंतर)` : ""}।\n- **नाइट शिफ्ट**: ${params.nightUnderpaid > 0 ? `${params.nightUnderpaid} कम भुगतान वाले काम रात की शिफ्ट में हुए — किराया विवरण जाँचें।` : "इस अवधि में नाइट शिफ्ट में कोई कमी नहीं दिखी।"}`,
    te: `- **వ్యవధి (${params.periodLabel})**: మొత్తం ఆదాయం ₹${total}${params.topPlatform ? `, అగ్ర ప్లాట్‌ఫారమ్ ${topName} (₹${topAmt})` : ""}. ${wow}\n- **న్యాయమైన చెల్లింపు తనిఖీ**: ${params.underpaidJobs} పని(లు) తక్కువ చెల్లింపుగా గుర్తించబడ్డాయి${params.totalShortfall > 0 ? ` (₹${gap} అంచనా లోటు)` : ""}.\n- **రాత్రి షిఫ్టులు**: ${params.nightUnderpaid > 0 ? `${params.nightUnderpaid} తక్కువ చెల్లింపు(లు) రాత్రి షిఫ్టులలో జరిగాయి — ఛార్జీ వివరాలను సమీక్షించండి.` : "ఈ వ్యవధిలో రాత్రి షిఫ్టులలో తక్కువ చెల్లింపులు లేవు."}`,
    ta: `- **காலம் (${params.periodLabel})**: மொத்த வருமானம் ₹${total}${params.topPlatform ? `, முன்னணி தளம் ${topName} (₹${topAmt})` : ""}. ${wow}\n- **நியாய கட்டண சரிபார்ப்பு**: ${params.underpaidJobs} வேலை(கள்) குறைவான ஊதியமாக குறிக்கப்பட்டுள்ளன${params.totalShortfall > 0 ? ` (₹${gap} மதிப்பிடப்பட்ட குறைவு)` : ""}.\n- **இரவு ஷிப்ட்**: ${params.nightUnderpaid > 0 ? `${params.nightUnderpaid} குறைவான ஊதிய வேலை(கள்) இரவு ஷிப்டில் நிகழ்ந்தன — கட்டண விவரத்தைச் சரிபார்க்கவும்.` : "இந்தக் காலத்தில் இரவு ஷிப்ட் குறைவான ஊதியம் இல்லை."}`,
    kn: `- **ಅವಧಿ (${params.periodLabel})**: ಒಟ್ಟು ಆದಾಯ ₹${total}${params.topPlatform ? `, ಮುಂಚೂಣಿ ಪ್ಲಾಟ್‌ಫಾರ್ಮ್ ${topName} (₹${topAmt})` : ""}. ${wow}\n- **ನ್ಯಾಯಯುತ ಪಾವತಿ ಪರಿಶೀಲನೆ**: ${params.underpaidJobs} ಕೆಲಸ(ಗಳು) ಕಡಿಮೆ ಪಾವತಿಯಾಗಿ ಗುರುತಿಸಲ್ಪಟ್ಟಿವೆ${params.totalShortfall > 0 ? ` (₹${gap} ಅಂದಾಜು ಕೊರತೆ)` : ""}.\n- **ರಾತ್ರಿ ಶಿಫ್ಟ್**: ${params.nightUnderpaid > 0 ? `${params.nightUnderpaid} ಕಡಿಮೆ ಪಾವತಿ ಕೆಲಸ(ಗಳು) ರಾತ್ರಿ ಶಿಫ್ಟ್‌ನಲ್ಲಿ ನಡೆದಿವೆ — ದರ ವಿವರವನ್ನು ಪರಿಶೀಲಿಸಿ.` : "ಈ ಅವಧಿಯಲ್ಲಿ ರಾತ್ರಿ ಶಿಫ್ಟ್ ಕಡಿಮೆ ಪಾವತಿ ಇಲ್ಲ."}`,
  };
  return map[lang];
}

export function buildFatigueFallback(langInput: string, hoursWorked: number): string {
  const lang = normalizeLang(langInput);
  const map: Record<LanguageCode, string> = {
    en: `You've logged ${hoursWorked} hours today — please take a 20–30 minute break, drink water, and rest before your next trip.`,
    hi: `आज आपने ${hoursWorked} घंटे काम किया है — कृपया 20–30 मिनट का आराम लें, पानी पिएँ और फिर अगला काम शुरू करें।`,
    te: `ఈరోజు మీరు ${hoursWorked} గంటలు పనిచేశారు — దయచేసి 20–30 నిమిషాలు విశ్రాంతి తీసుకోండి, నీరు త్రాగండి.`,
    ta: `இன்று நீங்கள் ${hoursWorked} மணி நேரம் உழைத்துள்ளீர்கள் — தயவுசெய்து 20–30 நிமிடங்கள் ஓய்வெடுத்து தண்ணீர் அருந்தவும்.`,
    kn: `ಇಂದು ನೀವು ${hoursWorked} ಗಂಟೆಗಳ ಕಾಲ ಕೆಲಸ ಮಾಡಿದ್ದೀರಿ — ದಯವಿಟ್ಟು 20–30 ನಿಮಿಷ ವಿಶ್ರಾಂತಿ ತೆಗೆದುಕೊಂಡು ನೀರು ಕುಡಿಯಿರಿ.`,
  };
  return map[lang];
}

export function buildSavingsFallback(
  langInput: string,
  params: {
    goal: number;
    remaining: number;
    pct: number;
    weeklyContribution: number;
    estimatedWeeks: number;
  },
): string {
  const lang = normalizeLang(langInput);
  const g = params.goal.toLocaleString("en-IN");
  const r = params.remaining.toLocaleString("en-IN");
  const w = params.weeklyContribution.toLocaleString("en-IN");
  const wk = params.estimatedWeeks;
  if (params.remaining === 0) {
    const done: Record<LanguageCode, string> = {
      en: `You reached 100% of your ₹${g} goal! Ready to set your next milestone.`,
      hi: `आपने ₹${g} का 100% लक्ष्य पूरा कर लिया! अब अगला लक्ष्य तय कर सकते हैं।`,
      te: `మీరు ₹${g} లక్ష్యాన్ని 100% పూర్తి చేశారు! తదుపరి లక్ష్యాన్ని సెట్ చేయవచ్చు.`,
      ta: `₹${g} இலக்கின் 100% ஐ அடைந்துவிட்டீர்கள்! அடுத்த இலக்கை அமைக்கலாம்.`,
      kn: `ನಿಮ್ಮ ₹${g} ಗುರಿಯ 100% ತಲುಪಿದ್ದೀರಿ! ಮುಂದಿನ ಗುರಿಯನ್ನು ಹೊಂದಿಸಬಹುದು.`,
    };
    return done[lang];
  }
  const map: Record<LanguageCode, string> = {
    en: `You're ${params.pct}% of the way to ₹${g} with ₹${r} remaining. Saving ₹${w}/week gets you there in about ${wk} week(s).`,
    hi: `आप ₹${g} के लक्ष्य में ${params.pct}% आगे हैं (₹${r} बाकी)। ₹${w}/हफ्ता बचत करने से लगभग ${wk} हफ्ते लगेंगे।`,
    te: `₹${g} లక్ష్యంలో మీరు ${params.pct}% చేరుకున్నారు (₹${r} మిగిలి ఉంది). వారానికి ₹${w} పొదుపు చేస్తే సుమారు ${wk} వారాలు పడుతుంది.`,
    ta: `₹${g} இலக்கில் ${params.pct}% முடித்துள்ளீர்கள் (₹${r} மீதி). வாரம் ₹${w} சேமித்தால் சுமார் ${wk} வாரங்கள் ஆகும்.`,
    kn: `₹${g} ಗುರಿಯಲ್ಲಿ ನೀವು ${params.pct}% ತಲುಪಿದ್ದೀರಿ (₹${r} ಬಾಕಿ). ವಾರಕ್ಕೆ ₹${w} ಉಳಿಸಿದರೆ ಸುಮಾರು ${wk} ವಾರಗಳು ಬೇಕಾಗುತ್ತವೆ.`,
  };
  return map[lang];
}

export function buildSavingsExtra200Note(
  langInput: string,
  newWeekly: number,
  newWeeks: number,
  weeksSaved: number,
): string {
  const lang = normalizeLang(langInput);
  const nw = newWeekly.toLocaleString("en-IN");
  const map: Record<LanguageCode, string> = {
    en: `Adding ₹200/week more (₹${nw}/week) cuts the timeline to ${newWeeks} week(s) — ${weeksSaved} week(s) sooner.`,
    hi: `₹200/हफ्ता अतिरिक्त जोड़ने पर (₹${nw}/हफ्ता) समय घटकर ${newWeeks} हफ्ते हो जाता है — ${weeksSaved} हफ्ते पहले।`,
    te: `వారానికి ₹200 అదనంగా చేర్చితే (₹${nw}/వారం) సమయం ${newWeeks} వారాలకు తగ్గుతుంది — ${weeksSaved} వారం(లు) ముందే.`,
    ta: `வாரம் ₹200 கூடுதலாக சேர்த்தால் (₹${nw}/வாரம்) காலம் ${newWeeks} வாரங்களாகக் குறையும் — ${weeksSaved} வாரம்(கள்) முன்பே.`,
    kn: `ವಾರಕ್ಕೆ ₹200 ಹೆಚ್ಚಿಸಿದರೆ (₹${nw}/ವಾರ) ಅವಧಿ ${newWeeks} ವಾರಗಳಿಗೆ ಕಡಿಮೆಯಾಗುತ್ತದೆ — ${weeksSaved} ವಾರ(ಗಳು) ಮುಂಚೆ.`,
  };
  return map[lang];
}

export function buildComplaintFallback(
  langInput: string,
  input: {
    platform: string;
    date: string;
    metricLine: string;
    payLine: string;
    notes?: string;
    workerName: string;
  },
): string {
  const lang = normalizeLang(langInput);
  const notesLine = input.notes ? `\n${input.notes}` : "";
  const map: Record<LanguageCode, string> = {
    en: `To ${input.platform} Support Team,\n\nI am writing regarding my job on ${input.date} (${input.metricLine}). ${input.payLine}${notesLine}\n\nPlease review the job record and process a fair payment adjustment at the earliest. If there is no response within 48 hours, I may follow up with the relevant state Gig Worker Welfare Board with supporting records.\n\nThank you,\n${input.workerName}`,
    hi: `${input.platform} सपोर्ट टीम को,\n\nमैं ${input.date} को किए गए अपने काम (${input.metricLine}) के बारे में लिख रहा हूँ। ${input.payLine}${notesLine}\n\nकृपया रिकॉर्ड की जाँच करें और उचित भुगतान समायोजन करें। यदि 48 घंटे में उत्तर नहीं मिलता, तो मैं सहायक रिकॉर्ड के साथ राज्य गिग वर्कर कल्याण बोर्ड में इसकी जानकारी दे सकता हूँ।\n\nधन्यवाद,\n${input.workerName}`,
    te: `${input.platform} సపోర్ట్ బృందానికి,\n\n${input.date} నాడు నేను చేసిన పని (${input.metricLine}) గురించి ఈ సందేశం పంపుతున్నాను. ${input.payLine}${notesLine}\n\nదయచేసి రికార్డును పరిశీలించి న్యాయమైన చెల్లింపు సర్దుబాటు చేయండి. 48 గంటలలో స్పందన లేకపోతే, ఆధారాలతో రాష్ట్ర గిగ్ వర్కర్ సంక్షేమ బోర్డును సంప్రదించవచ్చు.\n\nధన్యవాదాలు,\n${input.workerName}`,
    ta: `${input.platform} ஆதரவு குழுவிற்கு,\n\n${input.date} அன்று நான் செய்த வேலை (${input.metricLine}) குறித்து எழுதுகிறேன். ${input.payLine}${notesLine}\n\nதயவுசெய்து பதிவைச் சரிபார்த்து நியாயமான கட்டணத் திருத்தம் செய்யவும். 48 மணி நேரத்தில் பதில் இல்லையெனில், ஆதாரங்களுடன் மாநில கிக் தொழிலாளர் நல வாரியத்தை அணுகலாம்.\n\nநன்றி,\n${input.workerName}`,
    kn: `${input.platform} ಬೆಂಬಲ ತಂಡಕ್ಕೆ,\n\n${input.date} ರಂದು ನಾನು ಮಾಡಿದ ಕೆಲಸ (${input.metricLine}) ಕುರಿತು ಬರೆಯುತ್ತಿದ್ದೇನೆ. ${input.payLine}${notesLine}\n\nದಯವಿಟ್ಟು ದಾಖಲೆಯನ್ನು ಪರಿಶೀಲಿಸಿ ನ್ಯಾಯಯುತ ಪಾವತಿ ಹೊಂದಾಣಿಕೆ ಮಾಡಿ. 48 ಗಂಟೆಗಳಲ್ಲಿ ಪ್ರತಿಕ್ರಿಯೆ ಬಾರದಿದ್ದರೆ, ದಾಖಲೆಗಳೊಂದಿಗೆ ರಾಜ್ಯ ಗಿಗ್ ಕಾರ್ಮಿಕ ಕಲ್ಯಾಣ ಮಂಡಳಿಯನ್ನು ಸಂಪರ್ಕಿಸಬಹುದು.\n\nಧನ್ಯವಾದಗಳು,\n${input.workerName}`,
  };
  return map[lang];
}

export function buildUnsafeAlertFallback(
  langInput: string,
  params: { contactName: string; location: string; details?: string },
): string {
  const lang = normalizeLang(langInput);
  const note = params.details ? ` (${params.details})` : "";
  const map: Record<LanguageCode, string> = {
    en: `Hi ${params.contactName}, I'm feeling unsafe during a work shift right now. My location is: ${params.location}${note}. Please check in with me until I confirm I'm safe.`,
    hi: `नमस्ते ${params.contactName}, मुझे अभी काम के दौरान असुरक्षित महसूस हो रहा है। मेरी लोकेशन: ${params.location}${note}। कृपया मेरे सुरक्षित होने की पुष्टि तक संपर्क में रहें।`,
    te: `నమస్కారం ${params.contactName}, పని సమయంలో నాకు ఇప్పుడు అసురక్షితంగా అనిపిస్తోంది. నా లొకేషన్: ${params.location}${note}. నేను సురక్షితంగా ఉన్నానని చెప్పే వరకు దయచేసి సంప్రదించండి.`,
    ta: `வணக்கம் ${params.contactName}, பணி நேரத்தில் இப்போது பாதுகாப்பற்றதாக உணர்கிறேன். என் இருப்பிடம்: ${params.location}${note}. நான் பாதுகாப்பாக உள்ளேன் என்று உறுதிப்படுத்தும் வரை தொடர்பில் இருங்கள்.`,
    kn: `ನಮಸ್ಕಾರ ${params.contactName}, ಕೆಲಸದ ಸಮಯದಲ್ಲಿ ನನಗೆ ಈಗ ಅಸುರಕ್ಷಿತವಾಗಿ ಅನಿಸುತ್ತಿದೆ. ನನ್ನ ಸ್ಥಳ: ${params.location}${note}. ನಾನು ಸುರಕ್ಷಿತವಾಗಿದ್ದೇನೆ ಎಂದು ತಿಳಿಸುವವರೆಗೆ ದಯವಿಟ್ಟು ಸಂಪರ್ಕದಲ್ಲಿರಿ.`,
  };
  return map[lang];
}

export function buildUnsafeReportFallback(
  langInput: string,
  input: { issue: string; location: string; description: string; workerName: string; date: string },
): string {
  const lang = normalizeLang(langInput);
  const map: Record<LanguageCode, string> = {
    en: `INCIDENT REPORT DRAFT — ${input.issue.toUpperCase()}\n\nLocation: ${input.location}\nReported by: ${input.workerName}\nDate: ${input.date}\n\nSummary:\n${input.description}\n\nRequested action:\n1. Review this safety concern.\n2. Consider protective measures for workers in this area/shift.\n3. Share written confirmation of any follow-up action.\n\nDraft only — review before sharing externally.`,
    hi: `घटना रिपोर्ट ड्राफ़्ट — ${input.issue}\n\nस्थान: ${input.location}\nरिपोर्टकर्ता: ${input.workerName}\nतारीख: ${input.date}\n\nविवरण:\n${input.description}\n\nअनुरोध:\n1. इस सुरक्षा मुद्दे की समीक्षा करें।\n2. इस इलाके/शिफ्ट के श्रमिकों की सुरक्षा हेतु उपाय करें।\n3. की गई कार्रवाई की लिखित जानकारी दें।\n\nकेवल ड्राफ़्ट — भेजने से पहले जाँच लें।`,
    te: `సంఘటన నివేదిక డ్రాఫ్ట్ — ${input.issue}\n\nస్థలం: ${input.location}\nనివేదించినవారు: ${input.workerName}\nతేదీ: ${input.date}\n\nవివరాలు:\n${input.description}\n\nకోరిన చర్య:\n1. ఈ భద్రతా సమస్యను సమీక్షించండి.\n2. ఈ ప్రాంతం/షిఫ్ట్ కార్మికులకు రక్షణ చర్యలు తీసుకోండి.\n3. తీసుకున్న చర్యను లిఖితపూర్వకంగా తెలియజేయండి.\n\nడ్రాఫ్ట్ మాత్రమే — పంపే ముందు సమీక్షించండి.`,
    ta: `சம்பவ அறிக்கை வரைவு — ${input.issue}\n\nஇடம்: ${input.location}\nதெரிவிப்பவர்: ${input.workerName}\nதேதி: ${input.date}\n\nவிவரம்:\n${input.description}\n\nகோரிக்கை:\n1. இந்த பாதுகாப்பு சிக்கலை மறுஆய்வு செய்யவும்.\n2. இந்த பகுதி/ஷிப்ட் தொழிலாளர்களுக்கு பாதுகாப்பு நடவடிக்கை எடுக்கவும்.\n3. எடுத்த நடவடிக்கையை எழுத்துப்பூர்வமாக தெரிவிக்கவும்.\n\nவரைவு மட்டுமே — பகிர்வதற்கு முன் சரிபார்க்கவும்.`,
    kn: `ಘಟನಾ ವರದಿ ಕರಡು — ${input.issue}\n\nಸ್ಥಳ: ${input.location}\nವರದಿದಾರರು: ${input.workerName}\nದಿನಾಂಕ: ${input.date}\n\nವಿವರಣೆ:\n${input.description}\n\nಕೋರಿದ ಕ್ರಮ:\n1. ಈ ಸುರಕ್ಷತಾ ಸಮಸ್ಯೆಯನ್ನು ಪರಿಶೀಲಿಸಿ.\n2. ಈ ಪ್ರದೇಶ/ಶಿಫ್ಟ್ ಕಾರ್ಮಿಕರಿಗೆ ರಕ್ಷಣಾ ಕ್ರಮಗಳನ್ನು ಕೈಗೊಳ್ಳಿ.\n3. ಕೈಗೊಂಡ ಕ್ರಮವನ್ನು ಲಿಖಿತವಾಗಿ ತಿಳಿಸಿ.\n\nಕರಡು ಮಾತ್ರ — ಹಂಚಿಕೊಳ್ಳುವ ಮೊದಲು ಪರಿಶೀಲಿಸಿ.`,
  };
  return map[lang];
}
