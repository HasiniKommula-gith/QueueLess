"use client";
import { createContext, useContext, useEffect, useState, ReactNode } from "react";

export type Lang = "en" | "te" | "hi" | "ur";
export const LANGS: { code: Lang; label: string }[] = [
  { code: "en", label: "English" },
  { code: "te", label: "తెలుగు" },
  { code: "hi", label: "हिन्दी" },
  { code: "ur", label: "اردو" },
];

const en = {
  nowServing: "Now serving", liveQueue: "Live queue", waitingNow: "{n} people waiting right now",
  yourName: "Your first name", feeTitle: "Joining fee: ₹{fee}",
  feeWarn: "This fee is NON-REFUNDABLE if you leave the queue. If the shop removes you by mistake, please ask the shop.",
  agree: "I understand the fee is non-refundable", payJoin: "Pay ₹{fee} & join", join: "Join the queue",
  pleaseWait: "Please wait...", paused: "The queue is paused",
  pausedHint: "Please check back in a few minutes. This page updates by itself.",
  leftTitle: "You have left the queue", leftHint: "Thanks for letting us know. Hope to see you again!",
  joinAgain: "Join again", yourToken: "Your token", aheadOne: "person ahead of you", aheadMany: "people ahead of you",
  minWait: "About {n} min wait", almost: "Almost your turn. Please start heading in!",
  keepOpen: "Keep this page open. It updates by itself.", paidOk: "Payment received ✓",
  leave: "Leave queue", leaveTitle: "Leave the queue?",
  leaveHint: "You will lose your spot (#{n}). Mind telling us why? This is optional.",
  noRefund: "You paid a joining fee. It will NOT be refunded if you leave.",
  r1: "Waiting too long", r2: "Got served elsewhere", r3: "Changed my plans", r4: "Joined by mistake", r5: "Other",
  anything: "Anything else? (optional)", stay: "Stay in queue", leaving: "Leaving...",
  yourTurn: "It is your turn!", goCounter: "Please go to the counter now.",
  thanksVisit: "Thank you for visiting!", howWas: "How was your experience?",
  comments: "Any comments? (optional)", sendFb: "Send feedback", sending: "Sending...", skip: "Skip",
  thanksFb: "Thanks for your feedback!", removed: "You were removed from the queue",
  removedHint: "Please speak to the staff if this is a mistake. If you paid, ask the shop about a refund.",
  notExist: "This queue does not exist. Please check the QR code.",
  payFail: "The payment failed. Please try again.",
};
export type Key = keyof typeof en;
type Dict = Record<Key, string>;

const te: Dict = {
  nowServing: "ఇప్పుడు పిలుస్తున్న నంబర్", liveQueue: "లైవ్ క్యూ", waitingNow: "ప్రస్తుతం {n} మంది వేచి ఉన్నారు",
  yourName: "మీ పేరు", feeTitle: "చేరే ఫీజు: ₹{fee}",
  feeWarn: "మీరు క్యూ నుంచి వెళ్లిపోతే ఈ ఫీజు తిరిగి ఇవ్వబడదు. షాప్ పొరపాటున మిమ్మల్ని తొలగిస్తే, దయచేసి షాప్‌ను సంప్రదించండి.",
  agree: "ఫీజు తిరిగి ఇవ్వబడదని నాకు అర్థమైంది", payJoin: "₹{fee} చెల్లించి చేరండి", join: "క్యూలో చేరండి",
  pleaseWait: "దయచేసి వేచి ఉండండి...", paused: "క్యూ తాత్కాలికంగా నిలిపివేయబడింది",
  pausedHint: "దయచేసి కొన్ని నిమిషాల తర్వాత మళ్లీ చూడండి. ఈ పేజీ దానంతట అదే అప్‌డేట్ అవుతుంది.",
  leftTitle: "మీరు క్యూ నుంచి వెళ్లిపోయారు", leftHint: "చెప్పినందుకు ధన్యవాదాలు. మళ్లీ కలుద్దాం!",
  joinAgain: "మళ్లీ చేరండి", yourToken: "మీ టోకెన్", aheadOne: "వ్యక్తి మీ ముందు ఉన్నారు", aheadMany: "మంది మీ ముందు ఉన్నారు",
  minWait: "సుమారు {n} నిమిషాల వేచి ఉండే సమయం", almost: "దాదాపు మీ వంతు వచ్చింది. దయచేసి బయలుదేరండి!",
  keepOpen: "ఈ పేజీని తెరిచి ఉంచండి. ఇది దానంతట అదే అప్‌డేట్ అవుతుంది.", paidOk: "చెల్లింపు అందింది ✓",
  leave: "క్యూ నుంచి వెళ్లిపోండి", leaveTitle: "క్యూ నుంచి వెళ్లిపోతారా?",
  leaveHint: "మీ స్థానం (#{n}) పోతుంది. కారణం చెప్పగలరా? ఇది ఐచ్ఛికం.",
  noRefund: "మీరు చేరే ఫీజు చెల్లించారు. వెళ్లిపోతే అది తిరిగి ఇవ్వబడదు.",
  r1: "చాలా సేపు వేచి ఉండాల్సి వస్తోంది", r2: "వేరే చోట సేవ అందింది", r3: "నా ప్రణాళిక మారింది",
  r4: "పొరపాటున చేరాను", r5: "ఇతరం",
  anything: "ఇంకేమైనా? (ఐచ్ఛికం)", stay: "క్యూలోనే ఉంటాను", leaving: "వెళ్తున్నారు...",
  yourTurn: "మీ వంతు వచ్చింది!", goCounter: "దయచేసి ఇప్పుడు కౌంటర్ వద్దకు వెళ్లండి.",
  thanksVisit: "సందర్శించినందుకు ధన్యవాదాలు!", howWas: "మీ అనుభవం ఎలా ఉంది?",
  comments: "ఏవైనా వ్యాఖ్యలు? (ఐచ్ఛికం)", sendFb: "అభిప్రాయం పంపండి", sending: "పంపుతున్నాం...", skip: "దాటవేయండి",
  thanksFb: "మీ అభిప్రాయానికి ధన్యవాదాలు!", removed: "మిమ్మల్ని క్యూ నుంచి తొలగించారు",
  removedHint: "ఇది పొరపాటు అయితే దయచేసి సిబ్బందితో మాట్లాడండి. మీరు చెల్లించి ఉంటే, రీఫండ్ గురించి షాప్‌ను అడగండి.",
  notExist: "ఈ క్యూ లేదు. దయచేసి QR కోడ్‌ను చెక్ చేయండి.", payFail: "చెల్లింపు విఫలమైంది. దయచేసి మళ్లీ ప్రయత్నించండి.",
};

const hi: Dict = {
  nowServing: "अभी बुलाया जा रहा है", liveQueue: "लाइव कतार", waitingNow: "अभी {n} लोग इंतज़ार कर रहे हैं",
  yourName: "आपका पहला नाम", feeTitle: "जॉइनिंग फीस: ₹{fee}",
  feeWarn: "अगर आप कतार छोड़ते हैं तो यह फीस वापस नहीं की जाएगी। अगर दुकान ने गलती से आपको हटा दिया, तो कृपया दुकान से पूछें।",
  agree: "मैं समझता/समझती हूँ कि फीस वापस नहीं होगी", payJoin: "₹{fee} चुकाकर जुड़ें", join: "कतार में जुड़ें",
  pleaseWait: "कृपया प्रतीक्षा करें...", paused: "कतार अभी रुकी हुई है",
  pausedHint: "कृपया कुछ मिनट बाद फिर देखें। यह पेज अपने आप अपडेट होता है।",
  leftTitle: "आपने कतार छोड़ दी है", leftHint: "बताने के लिए धन्यवाद। फिर मिलेंगे!",
  joinAgain: "फिर से जुड़ें", yourToken: "आपका टोकन", aheadOne: "व्यक्ति आपसे आगे है", aheadMany: "लोग आपसे आगे हैं",
  minWait: "लगभग {n} मिनट का इंतज़ार", almost: "आपकी बारी लगभग आ गई है। कृपया निकल पड़िए!",
  keepOpen: "इस पेज को खुला रखें। यह अपने आप अपडेट होता है।", paidOk: "भुगतान मिल गया ✓",
  leave: "कतार छोड़ें", leaveTitle: "कतार छोड़ना चाहते हैं?",
  leaveHint: "आपकी जगह (#{n}) चली जाएगी। क्या आप वजह बताएँगे? यह वैकल्पिक है।",
  noRefund: "आपने जॉइनिंग फीस चुकाई है। कतार छोड़ने पर वह वापस नहीं होगी।",
  r1: "बहुत देर से इंतज़ार", r2: "कहीं और सेवा मिल गई", r3: "मेरी योजना बदल गई", r4: "गलती से जुड़ गया", r5: "अन्य",
  anything: "कुछ और? (वैकल्पिक)", stay: "कतार में बने रहें", leaving: "छोड़ रहे हैं...",
  yourTurn: "आपकी बारी है!", goCounter: "कृपया अब काउंटर पर जाएँ।",
  thanksVisit: "आने के लिए धन्यवाद!", howWas: "आपका अनुभव कैसा रहा?",
  comments: "कोई टिप्पणी? (वैकल्पिक)", sendFb: "फीडबैक भेजें", sending: "भेज रहे हैं...", skip: "छोड़ें",
  thanksFb: "आपके फीडबैक के लिए धन्यवाद!", removed: "आपको कतार से हटा दिया गया",
  removedHint: "अगर यह गलती है तो कृपया स्टाफ से बात करें। अगर आपने भुगतान किया था, तो रिफंड के बारे में दुकान से पूछें।",
  notExist: "यह कतार मौजूद नहीं है। कृपया QR कोड जाँचें।", payFail: "भुगतान विफल रहा। कृपया फिर कोशिश करें।",
};

const ur: Dict = {
  nowServing: "اس وقت بلایا جا رہا ہے", liveQueue: "لائیو قطار", waitingNow: "اس وقت {n} لوگ انتظار میں ہیں",
  yourName: "آپ کا پہلا نام", feeTitle: "شمولیت کی فیس: ₹{fee}",
  feeWarn: "اگر آپ قطار چھوڑ دیں تو یہ فیس واپس نہیں ہوگی۔ اگر دکان نے غلطی سے آپ کو ہٹا دیا تو براہِ کرم دکان سے رجوع کریں۔",
  agree: "میں سمجھتا/سمجھتی ہوں کہ فیس واپس نہیں ہوگی", payJoin: "₹{fee} ادا کر کے شامل ہوں", join: "قطار میں شامل ہوں",
  pleaseWait: "براہِ کرم انتظار کریں...", paused: "قطار فی الحال رکی ہوئی ہے",
  pausedHint: "براہِ کرم کچھ منٹ بعد دوبارہ دیکھیں۔ یہ صفحہ خود بخود اپڈیٹ ہوتا ہے۔",
  leftTitle: "آپ نے قطار چھوڑ دی ہے", leftHint: "بتانے کا شکریہ۔ پھر ملیں گے!",
  joinAgain: "دوبارہ شامل ہوں", yourToken: "آپ کا ٹوکن", aheadOne: "شخص آپ سے آگے ہے", aheadMany: "لوگ آپ سے آگے ہیں",
  minWait: "تقریباً {n} منٹ انتظار", almost: "آپ کی باری تقریباً آ گئی ہے۔ براہِ کرم روانہ ہو جائیں!",
  keepOpen: "اس صفحے کو کھلا رکھیں۔ یہ خود بخود اپڈیٹ ہوتا ہے۔", paidOk: "ادائیگی موصول ہو گئی ✓",
  leave: "قطار چھوڑیں", leaveTitle: "کیا قطار چھوڑنا چاہتے ہیں؟",
  leaveHint: "آپ کی جگہ (#{n}) ختم ہو جائے گی۔ کیا آپ وجہ بتائیں گے؟ یہ اختیاری ہے۔",
  noRefund: "آپ نے شمولیت کی فیس ادا کی ہے۔ قطار چھوڑنے پر وہ واپس نہیں ہوگی۔",
  r1: "بہت دیر سے انتظار", r2: "کہیں اور خدمت مل گئی", r3: "میرا منصوبہ بدل گیا", r4: "غلطی سے شامل ہو گیا", r5: "دیگر",
  anything: "کچھ اور؟ (اختیاری)", stay: "قطار میں رہیں", leaving: "چھوڑ رہے ہیں...",
  yourTurn: "آپ کی باری ہے!", goCounter: "براہِ کرم اب کاؤنٹر پر جائیں۔",
  thanksVisit: "تشریف لانے کا شکریہ!", howWas: "آپ کا تجربہ کیسا رہا؟",
  comments: "کوئی رائے؟ (اختیاری)", sendFb: "فیڈبیک بھیجیں", sending: "بھیج رہے ہیں...", skip: "چھوڑیں",
  thanksFb: "آپ کے فیڈبیک کا شکریہ!", removed: "آپ کو قطار سے ہٹا دیا گیا",
  removedHint: "اگر یہ غلطی ہے تو براہِ کرم عملے سے بات کریں۔ اگر آپ نے ادائیگی کی تھی تو ریفنڈ کے بارے میں دکان سے پوچھیں۔",
  notExist: "یہ قطار موجود نہیں ہے۔ براہِ کرم QR کوڈ چیک کریں۔", payFail: "ادائیگی ناکام رہی۔ براہِ کرم دوبارہ کوشش کریں۔",
};

const dicts: Record<Lang, Dict> = { en, te, hi, ur };
export const enText: Dict = en;

type Ctx = {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (k: Key, v?: Record<string, string | number>) => string;
};
const LangContext = createContext<Ctx>({ lang: "en", setLang: () => {}, t: (k) => en[k] });

export function LangProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Lang>("en");

  useEffect(() => {
    const saved = localStorage.getItem("queueless-lang") as Lang | null;
    if (saved && saved in dicts) setLangState(saved);
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === "ur" ? "rtl" : "ltr";
  }, [lang]);

  const setLang = (l: Lang) => {
    setLangState(l);
    localStorage.setItem("queueless-lang", l);
  };

  const t = (k: Key, v?: Record<string, string | number>) => {
    let s = dicts[lang][k] ?? en[k];
    if (v) for (const name in v) s = s.replace(`{${name}}`, String(v[name]));
    return s;
  };

  return <LangContext.Provider value={{ lang, setLang, t }}>{children}</LangContext.Provider>;
}

export const useT = () => useContext(LangContext);

export function LangSwitcher() {
  const { lang, setLang } = useT();
  return (
    <div className="lang-switch">
      {LANGS.map((l) => (
        <button key={l.code} onClick={() => setLang(l.code)} className={`lang-btn ${lang === l.code ? "lang-on" : ""}`}>
          {l.label}
        </button>
      ))}
    </div>
  );
}