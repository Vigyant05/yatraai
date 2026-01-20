import React, { useState, useEffect, useRef } from "react";
import axios from "axios";
import "./index.css";
import Slider from "react-slick";
import "slick-carousel/slick/slick.css";
import "slick-carousel/slick/slick-theme.css";
import jsPDF from "jspdf";
import html2canvas from "html2canvas";
import { AuthProvider, useAuth } from "./AuthContext";
import AuthPage from "./AuthPage";
import UserDashboard from "./UserDashboard";

// Full language options with codes
const languageOptions = [
  { code: "en", name: "English" },
  { code: "hi", name: "Hindi" },
  { code: "es", name: "Spanish" },
  { code: "fr", name: "French" },
  { code: "de", name: "German" },
  { code: "ja", name: "Japanese" },
  { code: "ar", name: "Arabic" },
  { code: "ta", name: "Tamil" },
  { code: "mr", name: "Marathi" },
];

// Translation dictionary
const translations = {
  en: {
    heroTitle: "Plan your adventures effortlessly with Yatra AI!",
    heroSubtitle:
      "The entire journey—from start to end—is crafted by our agentic AI.",
    heroHighlight:
      "Just pick a dream destination, set your dates, budget, and passions, and let us handle the rest!",
    marketTag:
      "Experience travel planning reimagined, from hotels, all the way to climate - we've got everything covered!",
    formTitle: "Craft Your Dream Trip",
    destination: "Destination",
    days: "Number of Days",
    from: "From",
    to: "To",
    budget: "Budget (type amount in destination currency)",
    interests: "Interests",
    interestsPlaceholder: "e.g. Adventure, Street food, Culture",
    submit: "Plan!",
    smartTravel: "Making Smart Travel Planning Fun",
    allFields: "All fields respond instantly, just try them!",
  },
  hi: {
    heroTitle: "Yatra AI के साथ अपनी यात्राएँ आसानी से प्लान करें!",
    heroSubtitle: "पूरी यात्रा—शुरुआत से अंत तक—हमारा एजेंटिक AI तैयार करता है।",
    heroHighlight:
      "बस गंतव्य चुनें, तारीखें, बजट और रुचियाँ दर्ज करें, बाकी हम करेंगे!",
    marketTag:
      "यात्रा योजना का नया अनुभव, होटलों से लेकर मौसम तक सब कुछ शामिल!",
    formTitle: "अपनी सपनों की यात्रा बनाएँ",
    destination: "गंतव्य",
    days: "दिनों की संख्या",
    from: "से",
    to: "तक",
    budget: "बजट (गंतव्य मुद्रा में राशि दर्ज करें)",
    interests: "रुचियाँ",
    interestsPlaceholder: "जैसे रोमांच, स्ट्रीट फूड, संस्कृति",
    submit: "योजना बनाएँ!",
    smartTravel: "स्मार्ट यात्रा योजना को मज़ेदार बनाना",
    allFields: "सभी फ़ील्ड तुरंत प्रतिक्रिया देते हैं, बस आज़माएँ!",
  },
  es: {
    heroTitle: "¡Planifica tus aventuras fácilmente con Yatra AI!",
    heroSubtitle:
      "Todo el viaje—de principio a fin—es creado por nuestra IA agente.",
    heroHighlight:
      "Solo elige un destino soñado, establece tus fechas, presupuesto y pasiones, ¡y nosotros nos encargamos del resto!",
    marketTag:
      "Vive la planificación de viajes reinventada: desde hoteles hasta el clima, ¡tenemos todo cubierto!",
    formTitle: "Diseña tu Viaje Soñado",
    destination: "Destino",
    days: "Número de Días",
    from: "Desde",
    to: "Hasta",
    budget: "Presupuesto (en moneda del destino)",
    interests: "Intereses",
    interestsPlaceholder: "p. ej. Aventura, Comida callejera, Cultura",
    submit: "¡Planear!",
    smartTravel: "¡Haz que planificar viajes inteligentes sea divertido!",
    allFields: "¡Todos los campos responden al instante, pruébalos!",
  },
  fr: {
    heroTitle: "Planifiez vos aventures facilement avec Yatra AI !",
    heroSubtitle:
      "Tout le voyage—du début à la fin—est conçu par notre IA agentique.",
    heroHighlight:
      "Choisissez simplement une destination de rêve, définissez vos dates, budget et passions, et nous nous occupons du reste !",
    marketTag:
      "Découvrez une nouvelle façon de planifier vos voyages : hôtels, climat, tout est couvert !",
    formTitle: "Créez Votre Voyage de Rêve",
    destination: "Destination",
    days: "Nombre de Jours",
    from: "De",
    to: "À",
    budget: "Budget (en devise du lieu)",
    interests: "Centres d'intérêt",
    interestsPlaceholder: "ex. Aventure, Street food, Culture",
    submit: "Planifier !",
    smartTravel: "Rendez la planification intelligente des voyages amusante",
    allFields: "Tous les champs réagissent instantanément, essayez-les !",
  },
  de: {
    heroTitle: "Plane deine Abenteuer mühelos mit Yatra AI!",
    heroSubtitle:
      "Die gesamte Reise—von Anfang bis Ende—wird von unserer Agenten-KI gestaltet.",
    heroHighlight:
      "Wähle einfach ein Traumziel, lege Daten, Budget und Interessen fest, und wir erledigen den Rest!",
    marketTag:
      "Erlebe Reiseplanung neu gedacht: von Hotels bis Klima – alles abgedeckt!",
    formTitle: "Gestalte Deine Traumreise",
    destination: "Reiseziel",
    days: "Anzahl der Tage",
    from: "Von",
    to: "Bis",
    budget: "Budget (in Zielwährung eingeben)",
    interests: "Interessen",
    interestsPlaceholder: "z. B. Abenteuer, Street Food, Kultur",
    submit: "Planen!",
    smartTravel: "Intelligente Reiseplanung macht Spaß",
    allFields: "Alle Felder reagieren sofort, probiere sie aus!",
  },
  ja: {
    heroTitle: "Yatra AIで手軽に冒険を計画しましょう！",
    heroSubtitle: "旅の始まりから終わりまで、すべてを私たちのAIが作成します。",
    heroHighlight:
      "夢の目的地を選び、日程、予算、興味を設定すれば、あとはお任せください！",
    marketTag:
      "旅行計画の新体験を—ホテルから気候まで、すべてカバー！",
    formTitle: "夢の旅を作ろう",
    destination: "目的地",
    days: "日数",
    from: "から",
    to: "まで",
    budget: "予算（目的地通貨で入力）",
    interests: "興味",
    interestsPlaceholder: "例: 冒険、屋台料理、文化",
    submit: "計画する！",
    smartTravel: "スマートな旅行計画を楽しく",
    allFields: "すべての項目が即座に反応します。ぜひお試しください！",
  },
  ar: {
    heroTitle: "خطط لمغامراتك بسهولة مع Yatra AI!",
    heroSubtitle:
      "الرحلة بأكملها - من البداية إلى النهاية - يصممها ذكاءنا الاصطناعي.",
    heroHighlight:
      "اختر وجهة أحلامك، وحدد التواريخ، الميزانية، والاهتمامات، ودعنا نتولى الباقي!",
    marketTag:
      "جرّب إعادة ابتكار تخطيط السفر: من الفنادق إلى المناخ، نحن نغطي كل شيء!",
    formTitle: "اصنع رحلتك الحلم",
    destination: "الوجهة",
    days: "عدد الأيام",
    from: "من",
    to: "إلى",
    budget: "الميزانية (اكتب المبلغ بعملة الوجهة)",
    interests: "الاهتمامات",
    interestsPlaceholder: "مثل: المغامرة، طعام الشارع، الثقافة",
    submit: "خطط!",
    smartTravel: "اجعل تخطيط السفر الذكي ممتعًا",
    allFields: "جميع الحقول تستجيب فورًا، جربها الآن!",
  },
  ta: {
    heroTitle: "Yatra AI உடன் உங்கள் சாகசங்களை எளிதாக திட்டமிடுங்கள்!",
    heroSubtitle:
      "முழு பயணமும்—தொடக்கம் முதல் முடிவு வரை—எங்கள் AI வடிவமைக்கிறது.",
    heroHighlight:
      "ஒரு கனவு இலக்கைத் தேர்ந்தெடுத்து, தேதிகள், பட்ஜெட் மற்றும் விருப்பங்களை அமைத்தால், மீதியை நாங்கள் கவனிக்கிறோம்!",
    marketTag:
      "பயணத் திட்டமிடலின் புதிய அனுபவம்—ஹோட்டல்களிலிருந்து காலநிலைய்வரை அனைத்தும் உள்ளடக்கம்!",
    formTitle: "உங்கள் கனவு பயணத்தை உருவாக்குங்கள்",
    destination: "இலக்கு",
    days: "நாட்களின் எண்ணிக்கை",
    from: "இருந்து",
    to: "வரை",
    budget: "பட்ஜெட் (இலக்கு நாணயத்தில் தொகை எழுதவும்)",
    interests: "விருப்பங்கள்",
    interestsPlaceholder: "உதா: சாகசம், தெரு உணவு, கலாசாரம்",
    submit: "திட்டமிடு!",
    smartTravel: "ஸ்மார்ட் பயண திட்டமிடலை வேடிக்கையாக மாற்றுங்கள்",
    allFields: "எல்லா புலங்களும் உடனடியாக பதிலளிக்கும், முயற்சி செய்து பாருங்கள்!",
  },
  mr: {
    heroTitle: "Yatra AI सह आपली साहसे सहजपणे नियोजित करा!",
    heroSubtitle:
      "संपूर्ण प्रवास—सुरुवातीपासून शेवटपर्यंत—आमच्या AI ने तयार केला आहे.",
    heroHighlight:
      "फक्त गंतव्यस्थान निवडा, तारखा, बजट आणि आवडी सेट करा, आणि बाकी आम्ही पाहू!",
    marketTag:
      "प्रवास नियोजनाचा नवीन अनुभव—हॉटेल्सपासून हवामानापर्यंत सर्व काही समाविष्ट!",
    formTitle: "आपला स्वप्नातील प्रवास तयार करा",
    destination: "गंतव्य",
    days: "दिवसांची संख्या",
    from: "पासून",
    to: "पर्यंत",
    budget: "बजेट (गंतव्यस्थानाच्या चलनात रक्कम लिहा)",
    interests: "आवडी",
    interestsPlaceholder: "उदा: साहस, स्ट्रीट फूड, संस्कृती",
    submit: "योजना करा!",
    smartTravel: "स्मार्ट प्रवास नियोजन मजेदार बनवा",
    allFields: "सर्व फील्ड्स त्वरित प्रतिसाद देतात, फक्त वापरून पहा!",
  },
};

// Captions for slideshow images in different languages
const slideshowCaptions = {
  en: [
    "Maldives – Turquoise waters & coral beauty",
    "Tokyo – Neon nights & vibrant culture",
    "Swiss Alps – Snowy peaks & adventures",
    "Rio, Brazil – Carnival, coastlines, & Christ the Redeemer!",
    "Santorini – Whitewashed cliffs & blue domes",
    "New York – The city that never sleeps",
    "Paris – Eiffel Tower & timeless romance",
    "London – Iconic Big Ben & Thames views",
    "Dubai – Futuristic skyline & desert adventures",
    "Kerala, India – Backwaters & lush greenery",
    "Jaipur, India – Palaces, forts & pink city charm",
  ],
  hi: [
    "मालदीव – फ़िरोज़ा पानी और प्रवाल सुंदरता",
    "टोक्यो – नीयन रातें और जीवंत संस्कृति",
    "स्विस आल्प्स – बर्फीली चोटियाँ और रोमांच",
    "रियो, ब्राज़ील – कार्निवल, समुद्र तट और क्राइस्ट द रिडीमर!",
    "सैंटोरिनी – सफेद चट्टानें और नीले गुंबद",
    "न्यूयॉर्क – शहर जो कभी नहीं सोता",
    "पेरिस – एफिल टॉवर और शाश्वत रोमांस",
    "लंदन – प्रसिद्ध बिग बेन और थेम्स के दृश्य",
    "दुबई – भविष्यवादी स्काईलाइन और रेगिस्तानी रोमांच",
    "केरल, भारत – बैकवाटर और हरी-भरी प्रकृति",
    "जयपुर, भारत – महल, किले और गुलाबी शहर का आकर्षण",
  ],
  es: [
    "Maldivas: aguas turquesas y belleza de coral",
    "Tokio: noches de neón y cultura vibrante",
    "Alpes suizos: picos nevados y aventuras",
    "Río, Brasil: ¡Carnaval, costas y Cristo Redentor!",
    "Santorini: acantilados encalados y cúpulas azules",
    "Nueva York: la ciudad que nunca duerme",
    "París: Torre Eiffel y romance eterno",
    "Londres: icónico Big Ben y vistas del Támesis",
    "Dubái: horizonte futurista y aventuras en el desierto",
    "Kerala, India: paisajes de ensueño y vegetación exuberante",
    "Jaipur, India: palacios, fortalezas y el encanto de la ciudad rosa",
  ],
  fr: [
    "Maldives – Eaux turquoises & beauté des coraux",
    "Tokyo – Nuits néon & culture vibrante",
    "Alpes suisses – Sommets enneigés & aventures",
    "Rio, Brésil – Carnaval, côtes & Christ le Rédempteur !",
    "Santorin – Falaises blanchies à la chaux & dômes bleus",
    "New York – La ville qui ne dort jamais",
    "Paris – Tour Eiffel & romance intemporelle",
    "Londres – Big Ben emblématique & vues sur la Tamise",
    "Dubaï – Skyline futuriste & aventures dans le désert",
    "Kerala, Inde – Backwaters & verdure luxuriante",
    "Jaipur, Inde – Palais, forts & charme de la ville rose",
  ],
  de: [
    "Maldiven – Türkisfarbene Gewässer & Koralschönheit",
    "Tokio – Neonlichter Nächte & lebendige Kultur",
    "Schweizer Alpen – Schneebedeckte Gipfel & Abenteuer",
    "Rio, Brasilien – Karneval, Küstenlinien & Christus der Erlöser!",
    "Santorin – Weiß getünchte Klippen & blaue Kuppeln",
    "New York – Die Stadt, die niemals schläft",
    "Paris – Eiffelturm & zeitlose Romantik",
    "London – Ikonisches Big Ben & Themse Ausblicke",
    "Dubai – Futuristische Skyline & Wüstenabenteuer",
    "Kerala, Indien – Backwaters & üppiges Grün",
    "Jaipur, Indien – Paläste, Festungen & Charme der rosa Stadt",
  ],
  ja: [
    "モルディブ - ターコイズブルーの海とサンゴの美しさ",
    "東京 - ネオンの夜と活気ある文化",
    "スイスアルプス - 雪に覆われた山頂と冒険",
    "リオ、ブラジル - カーニバル、海岸線、そしてキリスト・ザ・リデンプター！",
    "サントリーニ - 白い崖と青いドーム",
    "ニューヨーク - 決して眠らない街",
    "パリ - エッフェル塔と時を超えたロマンス",
    "ロンドン - アイコニックなビッグベンとテムズ川の景色",
    "ドバイ - 未来的なスカイラインと砂漠の冒険",
    "ケララ、インド - バックウォーターと緑豊かな自然",
    "ジャイプール、インド - 宮殿、要塞、そしてピンクシティの魅力",
  ],
  ar: [
    "جزر المالديف - مياه تركوازية وجمال الشعاب المرجانية",
    "طوكيو - ليالي نيون وثقافة نابضة بالحياة",
    "جبال الألب السويسرية - قمم مغطاة بالثلوج ومغامرات",
    "ريو، البرازيل - كرنفال، سواحل، ومسيح الفادي!",
    "سانتوريني - منحدرات مطلية باللون الأبيض وقباب زرقاء",
    "نيويورك - المدينة التي لا تنام أبدًا",
    "باريس - برج إيفل ورومانسية خالدة",
    "لندن - بيغ بن الأيقوني وإطلالات على نهر التايمز",
    "دبي - أفق مستقبلي ومغامرات صحراوية",
    "كيرالا، الهند - المياه الهادئة والطبيعة الخضراء المورقة",
    "جاياپور، الهند - قصور، حصون وسحر المدينة الوردية",
  ],
  ta: [
    "மால்தீவுகள் - நீல நீரும் பாறை அழகும்",
    "டோக்கியோ - நியான் இரவுகள் மற்றும் உயிர்வாழும் கலாசாரம்",
    "சுவிட்சு ஆல்ப்ஸ் - பனியால் மூடிய உச்சிகள் மற்றும் சாகசங்கள்",
    "ரியோ, பிரேசில் - கேர்னிவல், கடற்கரைகள், மற்றும் கிறிஸ்து மீட்பவர்!",
    "சாந்தோரினி - வெள்ளை நிறத்தில் வரையப்பட்ட cliff கள் மற்றும் நீல கோபுரங்கள்",
    "நியூயார்க் - எப்போதும் உறங்காத நகரம்",
    "பாரிஸ் - ஐஃபல் கோபுரம் மற்றும் காலத்தால் மாறாத காதல்",
    "லண்டன் - ஐகானிக் பிக் பென் மற்றும் தாமஸ் காட்சி",
    "துபாய் - எதிர்கால நகரமைப்பு மற்றும் பாலைவன சாகசங்கள்",
    "கேரளா, இந்தியா - பின்வாங்கும் நீர்வீழ்ச்சிகள் மற்றும் செழுமையான பசுமை",
    "ஜெய்ப்பூர், இந்தியா - அரண்மனைகள், கோட்டைகள் மற்றும் பிங்க் நகரின் மயக்கம்",
  ],
  mr: [
    "मालदीव - टरक्वॉइज पाणी आणि कोरल सौंदर्य",
    "टोकियो - नीयन रात्री आणि जीवंत संस्कृती",
    "स्विस आल्प्स - बर्फाने आच्छादित शिखरे आणि साहस",
    "रिओ, ब्राझील - कार्निवल, समुद्रकिनारे, आणि ख्रिस्त द रिडीमर!",
    "सेंटोरिनी - पांढरे रंगाचे cliffs आणि निळ्या गुम्बद",
    "न्यूयॉर्क - शहर जे कधी झोपत नाही",
    "पॅरिस - आयफेल टॉवर आणि शाश्वत रोमँस",
    "लंडन - आयकॉनिक बिग बेन आणि थेम्स दृश्ये",
    "दुबई - भविष्यवादी आकाशरेखा आणि वाळवंटातील साहस",
    "केरळ, भारत - बॅकवॉटर आणि lush greenery",
    "जयपूर, भारत - महाल, किल्ले आणि गुलाबी शहराचे आकर्षण",
  ],
};

const slideshowImages = [
  {
    src: "https://images.unsplash.com/photo-1507525428034-b723cf961d3e",
    caption: "Maldives – Turquoise waters & coral beauty",
  },
  {
    src: "https://images.unsplash.com/photo-1576569087718-8e411c037253?q=80&w=2064&auto=format&fit=crop&ixlib=rb-4.1.0",
    caption: "Tokyo – Neon nights & vibrant culture",
  },
  {
    src: "https://images.unsplash.com/photo-1593186344142-ef775a6e596f?q=80&w=2076&auto=format&fit=crop&ixlib=rb-4.1.0",
    caption: "Swiss Alps – Snowy peaks & adventures",
  },
  {
    src: "https://images.unsplash.com/photo-1518639192441-8fce0a366e2e?q=80&w=2071&auto=format&fit=crop&ixlib=rb-4.1.0",
    caption: "Rio, Brazil – Carnival, coastlines, & Christ the Redeemer!",
  },
  {
    src: "https://images.unsplash.com/photo-1580502304784-8985b7eb7260?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0",
    caption: "Santorini – Whitewashed cliffs & blue domes",
  },
  {
    src: "https://images.unsplash.com/photo-1641847444513-47f7834bfca3?q=80&w=1173&auto=format&fit=crop&ixlib=rb-4.1.0",
    caption: "New York – The city that never sleeps",
  },
  {
    src: "https://images.unsplash.com/photo-1524396309943-e03f5249f002?q=80&w=1074&auto=format&fit=crop&ixlib=rb-4.1.0",
    caption: "Paris – Eiffel Tower & timeless romance",
  },
  {
    src: "https://images.unsplash.com/photo-1681407979872-0a4cbde28391?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0",
    caption: "London – Iconic Big Ben & Thames views",
  },
  {
    src: "https://images.unsplash.com/photo-1512453979798-5ea266f8880c?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0",
    caption: "Dubai – Futuristic skyline & desert adventures",
  },
  {
    src: "https://plus.unsplash.com/premium_photo-1697729438401-fcb4ff66d9a8?q=80&w=1170&auto=format&fit=crop&ixlib=rb-4.1.0",
    caption: "Kerala, India – Backwaters & lush greenery",
  },
  {
    src: "https://images.unsplash.com/photo-1667099639128-4b10f464f4a2?q=80&w=1173&auto=format&fit=crop&ixlib=rb-4.1.0",
    caption: "Jaipur, India – Palaces, forts & pink city charm",
  },
];


// Utility to render AI message with newlines and remove asterisks
function renderAiMessage(aiMessage) {
  if (!aiMessage) return null;
  return aiMessage
    .replace(/\*/g, "") // Remove all asterisks
    .split("\n")
    .map((line, idx) =>
      line.trim() ? (
        <div key={idx} style={{ marginBottom: 8 }}>{line}</div>
      ) : (
        <br key={idx} />
      )
    );
}

const sectionStyle = {
  minWidth: "320px",
  maxWidth: "700px",
  width: "90%",
  margin: "0 auto 2.2rem auto",
  background: "rgba(255,255,255,0.07)",
  borderRadius: "18px",
  padding: "1.5em 1.6em",
  boxSizing: "border-box",
  boxShadow: "0 2px 12px 0 #43cea21a",
  overflowX: "auto",
  display: "block",
};

// Main travel planning component (original App logic)
const TravelPlanner = ({ user, userProfile, saveTravelPlan, onShowAuth, session }) => {
  const [form, setForm] = useState({
    destination: "",
    days: 3,
    budget: "",
    interests: "",
    start_date: "",
    return_date: "",
  });
  const [loading, setLoading] = useState(false);
  const [aiMessage, setAiMessage] = useState("");
  const [error, setError] = useState("");
  const [darkMode, setDarkMode] = useState(() =>
    localStorage.getItem("innoyatra_theme_v1") === "dark"
  );
  const [currentLang, setCurrentLang] = useState("en");

  const [currentSlide, setCurrentSlide] = useState(0);
  const [captionFade, setCaptionFade] = useState(false);
  const [itinerary, setItinerary] = useState(null);
  // Ref for PDF export
  const pdfRef = useRef();

  useEffect(() => {
    if (darkMode) {
      document.body.classList.add("dark-mode");
      localStorage.setItem("innoyatra_theme_v1", "dark");
    } else {
      document.body.classList.remove("dark-mode");
      localStorage.setItem("innoyatra_theme_v1", "light");
    }
  }, [darkMode]);

  const toggleTheme = () => setDarkMode((s) => !s);

  const handleChange = (e) => {
    const { name, value } = e.target;
    if (name === "days") {
      setForm((prev) => ({ ...prev, [name]: Number(value) }));
    } else if (name === "budget") {
      setForm((prev) => ({ ...prev, [name]: value.replace(/[^\d]/g, "") }));
    } else {
      setForm((prev) => ({ ...prev, [name]: value }));
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setAiMessage("");
    setItinerary(null); // Clear previous itinerary

    // Validate days vs dates
    if (form.start_date && form.return_date) {
      const start = new Date(form.start_date);
      const end = new Date(form.return_date);
      if (!isNaN(start) && !isNaN(end) && end >= start) {
        const calendarDays = Math.floor((end - start) / (1000 * 60 * 60 * 24)) + 1;
        if (calendarDays !== Number(form.days)) {
          setError(
            `Selected dates span ${calendarDays} day(s), but you chose ${form.days}. Please update.`
          );
          return;
        }
      }
    }

    setLoading(true);

    try {
      const payload = {
        ...form,
        days: Number(form.days),
        budget: form.budget && Number(form.budget),
        interests: form.interests
          .split(",")
          .map((i) => i.trim())
          .filter(Boolean),
        language: currentLang,
        user_id: user?.id || null, // Add authenticated user ID
      };

      // Prepare headers with authentication if user is logged in
      const headers = {
        "Content-Type": "application/json",
      };

      // Add authentication header if user is logged in
      if (user && session?.access_token) {
        headers.Authorization = `Bearer ${session.access_token}`;
      }

      const res = await axios.post("http://127.0.0.1:8000/plan_trip", payload, {
        headers,
      });

      // Handle backend response structure
      const aiResponse = res.data.ai_message || "No plan returned";
      const itineraryData = res.data.itinerary || null;
      const docId = res.data.doc_id || null;

      console.log('🔥 Backend Response:', res.data); // Debug log

      setAiMessage(aiResponse);
      setItinerary(itineraryData);

      // Show success message if plan was saved to user's history by backend
      if (docId && user) {
        console.log(`✅ Travel plan automatically saved to your history with ID: ${docId}`);
      }
    } catch (err) {
      console.error('❌ Backend Error:', err.response?.data || err.message);

      // Handle backend error responses
      if (err.response?.data?.detail) {
        setError(`Backend Error: ${err.response.data.detail}`);
      } else if (err.response?.status === 503) {
        setError("🔧 Backend services are starting up. Please try again in a moment.");
      } else if (err.response?.status === 500) {
        setError("🤖 AI model is processing. This may take a moment for the first request.");
      } else {
        setError(`Connection Error: ${err.message}`);
      }
    } finally {
      setLoading(false);
    }
  };

  const sliderSettings = {
    dots: true,
    infinite: true,
    speed: 600,
    slidesToShow: 1,
    slidesToScroll: 1,
    autoplay: true,
    autoplaySpeed: 2500,
    arrows: true,
    beforeChange: () => setCaptionFade(true),
    afterChange: (idx) => {
      setCurrentSlide(idx);
      setCaptionFade(false);
    },
  };

  const t = translations[currentLang] || translations.en;
  const captions = slideshowCaptions[currentLang] || slideshowCaptions.en;

  // PDF download handler
  const handleDownloadPDF = async () => {
    if (!pdfRef.current) return;
    const element = pdfRef.current;
    // Use html2canvas to render the output section
    const canvas = await html2canvas(element, { scale: 2, useCORS: true });
    const imgData = canvas.toDataURL("image/png");
    const pdf = new jsPDF({
      orientation: "portrait",
      unit: "px",
      format: [canvas.width, canvas.height],
    });
    pdf.addImage(imgData, "PNG", 0, 0, canvas.width, canvas.height);
    pdf.save("YatraAI_Trip_Plan.pdf");
  };

  return (
    <div className="app-container">
      {/* Header */}
      <div className="header-bar">
        <span className="logo" style={{ display: "flex", alignItems: "center", gap: "8px" }}>
          <img
            src="/inno_logo.png"
            alt="Yatra AI Logo"
            style={{ height: "60px", width: "60px", objectFit: "contain" }}
          />
          Yatra AI
        </span>
        <span style={{ fontSize: "1.06rem", fontWeight: 600, color: "#247881" }}>
          {t.smartTravel}
        </span>
        <div className="header-controls" style={{ gap: 12, display: "flex", alignItems: "center" }}>
          {/* Language select */}
          <select
            className="lang-dropdown"
            value={currentLang}
            onChange={(e) => setCurrentLang(e.target.value)}
          >
            {languageOptions.map((lang) => (
              <option key={lang.code} value={lang.code}>
                {lang.name}
              </option>
            ))}
          </select>
          {/* Theme toggle */}
          <button
            type="button"
            onClick={toggleTheme}
            className={`theme-toggle-wrapper ${darkMode ? "active" : ""}`}
          >
            <span className="icon sun">☀</span>
            <span className="icon moon">🌙</span>
            <span className="knob" />
          </button>
          {/* Login Button - only show if not logged in */}
          {!user && onShowAuth && (
            <button
              onClick={onShowAuth}
              className="modern-cta-btn"
              style={{
                padding: '0.5rem 1rem',
                fontSize: '0.85rem',
                whiteSpace: 'nowrap'
              }}
            >
              Login / Sign Up
            </button>
          )}
        </div>
      </div>

      {/* Hero */}
      <div className="hero">
        <div className="hero-content">
          <h1>{t.heroTitle}</h1>
          <p className="ai-text">
            {t.heroSubtitle} <br />
            <span style={{ color: "var(--accent)", fontWeight: 700 }}>{t.heroHighlight}</span>
          </p>
          <span className="market-tag">{t.marketTag}</span>
        </div>
        <div className="slideshow-container">
          <Slider {...sliderSettings}>
            {slideshowImages.map((item, idx) => (
              <div key={idx} className="slide">
                <img src={item.src} alt={captions[idx] || item.caption} />
                <div className="caption fixed-caption">{captions[idx] || item.caption}</div>
              </div>
            ))}
          </Slider>
        </div>
      </div>

      {/* Planner Card */}
      <div className="form-glass-card wide-card">
        <div className="form-card-header horizontal">
          <span className="form-header-icon"></span>
          <h2 className="form-header-title">{t.formTitle}</h2>
          <span className="form-header-mini">{t.allFields}</span>
        </div>
        <form className="modern-form-row" onSubmit={handleSubmit}>
          {/* Destination */}
          <div className="form-block destination-block">
            <label>{t.destination}</label>
            <input
              className="modern-input"
              placeholder={t.destination}
              type="text"
              name="destination"
              value={form.destination}
              onChange={handleChange}
              required
            />
          </div>
          {/* Days */}
          <div className="form-block days-block">
            <label>{t.days}</label>
            <input
              type="range"
              className="modern-slider"
              name="days"
              min={1}
              max={90}
              step={1}
              value={form.days}
              onChange={handleChange}
              style={{ width: "100%" }}
            />
            <div className="slider-label">
              {form.days} {t.days}
            </div>
          </div>
          {/* Dates */}
          <div className="form-block fromto-block">
            <label>{t.from}</label>
            <input
              className="modern-input"
              type="date"
              name="start_date"
              value={form.start_date}
              onChange={handleChange}
              required
            />
            <label style={{ marginTop: 4 }}>{t.to}</label>
            <input
              className="modern-input"
              type="date"
              name="return_date"
              value={form.return_date}
              onChange={handleChange}
              required
            />
          </div>
          {/* Budget */}
          <div className="form-block budget-block">
            <label>{t.budget}</label>
            <input
              type="number"
              className="modern-input"
              name="budget"
              min="0"
              placeholder="e.g. 50000"
              value={form.budget}
              onChange={handleChange}
              required
            />
          </div>
          {/* Interests */}
          <div className="form-block interests-block">
            <label>{t.interests}</label>
            <input
              className="modern-input"
              type="text"
              name="interests"
              placeholder={t.interestsPlaceholder}
              value={form.interests}
              onChange={handleChange}
              autoComplete="off"
            />
          </div>
          {/* Submit */}
          <div className="plan-btn-block">
            <button className="modern-cta-btn" type="submit" disabled={loading}>
              ✈️ {loading ? "Planning..." : t.submit}
            </button>
          </div>
        </form>
      </div>
      {/* Output */}
      {(error || aiMessage || (itinerary && Object.keys(itinerary).length > 0)) && (
        <>
          {/* Download PDF Button */}
          <div style={{ display: "flex", justifyContent: "center", margin: "1.5em 0" }}>
            <button
              className="modern-cta-btn download-pdf-btn"
              style={{ minWidth: 220, padding: "1em 2.8em", fontSize: "1.13em" }}
              onClick={handleDownloadPDF}
            >
              📄 Download PDF
            </button>
          </div>
          <div
            className="ai-glass-output"
            ref={pdfRef}
            style={{
              display: "flex",
              flexDirection: "column",
              gap: "1.8rem",
              alignItems: "center",
              overflowX: "auto",
              padding: "2.5em 0",
            }}
          >
            {error && (
              <div style={{ ...sectionStyle, color: "red", fontWeight: 600 }}>
                {error}
              </div>
            )}

            {/* Trip Summary */}
            {itinerary && (
              <div style={{
                ...sectionStyle,
                background: "linear-gradient(135deg, rgba(67, 206, 162, 0.15) 0%, rgba(67, 206, 162, 0.05) 100%)",
                border: "2px solid rgba(67, 206, 162, 0.3)",
                textAlign: "center"
              }}>
                <h2 style={{
                  color: "var(--accent)",
                  marginBottom: "1em",
                  fontSize: "1.5em",
                  textShadow: "0 0 10px rgba(67, 206, 162, 0.3)"
                }}>
                  ✈️ {itinerary.destination || form.destination} Trip Summary
                </h2>
                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(auto-fit, minmax(150px, 1fr))",
                  gap: "1em",
                  marginBottom: "1em"
                }}>
                  <div>
                    <div style={{ fontSize: "1.2em", marginBottom: "0.3em" }}>📅</div>
                    <div><strong>{itinerary.days || form.days} Days</strong></div>
                  </div>
                  <div>
                    <div style={{ fontSize: "1.2em", marginBottom: "0.3em" }}>💰</div>
                    <div><strong>{itinerary.currency || '$'}{itinerary.total_budget || form.budget} Total</strong></div>
                    {itinerary.per_day_budget && (
                      <div style={{ fontSize: "0.9em", opacity: 0.8 }}>
                        {itinerary.currency || '$'}{itinerary.per_day_budget}/day
                      </div>
                    )}
                  </div>
                  <div>
                    <div style={{ fontSize: "1.2em", marginBottom: "0.3em" }}>🎯</div>
                    <div><strong>Personalized</strong></div>
                    <div style={{ fontSize: "0.9em", opacity: 0.8 }}>AI Generated</div>
                  </div>
                </div>
              </div>
            )}

            {/* 1. AI Message - Enhanced Glass Box */}
            {aiMessage && (
              <div
                style={{
                  ...sectionStyle,
                  background: "rgba(67, 206, 162, 0.1)",
                  border: "1px solid rgba(67, 206, 162, 0.3)",
                  color: "var(--accent)",
                  fontWeight: 600,
                  whiteSpace: "pre-line",
                  fontSize: "1.15em",
                  lineHeight: "1.6",
                  textShadow: "0 0 10px rgba(67, 206, 162, 0.3)",
                }}
              >
                <div style={{ display: "flex", alignItems: "center", marginBottom: "1em" }}>
                  <span style={{ fontSize: "1.5em", marginRight: "0.5em" }}></span>
                  <strong>AI Travel Assistant</strong>
                </div>
                {renderAiMessage(aiMessage)}
              </div>
            )}

            {/* 2. Hotels - Enhanced Display */}
            {itinerary?.hotels && itinerary.hotels.length > 0 && (
              <div style={{ ...sectionStyle, background: "rgba(255, 255, 255, 0.08)" }}>
                <h3 style={{ marginBottom: "1em", color: "var(--accent)", display: "flex", alignItems: "center" }}>
                  <span style={{ fontSize: "1.4em", marginRight: "0.5em" }}>🏨</span>
                  Recommended Hotels
                </h3>
                <div style={{ display: "grid", gap: "1em" }}>
                  {itinerary.hotels.map((h, idx) => (
                    <div key={idx} style={{
                      background: "rgba(255, 255, 255, 0.05)",
                      padding: "1em",
                      borderRadius: "12px",
                      border: "1px solid rgba(67, 206, 162, 0.2)"
                    }}>
                      <div style={{ fontWeight: 700, fontSize: "1.1em", marginBottom: "0.5em", color: "var(--accent)" }}>
                        {h.name || `Hotel ${idx + 1}`}
                      </div>
                      <div style={{ marginBottom: "0.7em", lineHeight: "1.5" }}>
                        {h.description || "Great accommodation option"}
                      </div>
                      {h.link && (
                        <a
                          href={h.link}
                          target="_blank"
                          rel="noopener noreferrer"
                          style={{
                            fontWeight: 600,
                            color: "var(--accent)",
                            textDecoration: "none",
                            fontSize: "0.9em"
                          }}
                        >
                          🔗 View Hotel Details
                        </a>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* 3. Daily Plan - Enhanced Display */}
            {itinerary?.cities && itinerary.cities.length > 0 && (
              <div style={{ ...sectionStyle, background: "rgba(255, 255, 255, 0.08)" }}>
                <h3 style={{ marginBottom: "1em", color: "var(--accent)", display: "flex", alignItems: "center" }}>
                  <span style={{ fontSize: "1.4em", marginRight: "0.5em" }}>📅</span>
                  Daily Itinerary
                </h3>
                {itinerary.cities.map((day, idx) => (
                  <div key={idx} style={{
                    marginBottom: "2em",
                    background: "rgba(255, 255, 255, 0.05)",
                    padding: "1.5em",
                    borderRadius: "12px",
                    border: "1px solid rgba(67, 206, 162, 0.2)"
                  }}>
                    <div style={{
                      fontWeight: 700,
                      fontSize: "1.2em",
                      marginBottom: "1em",
                      color: "var(--accent)",
                      borderBottom: "2px solid rgba(67, 206, 162, 0.3)",
                      paddingBottom: "0.5em"
                    }}>
                      Day {idx + 1}: {day.date || `Day ${idx + 1}`}
                    </div>

                    {/* Activities */}
                    {day.activities && day.activities.length > 0 && (
                      <div style={{ marginBottom: "1.5em" }}>
                        <h4 style={{ color: "var(--accent)", marginBottom: "0.8em" }}>🎯 Activities</h4>
                        <div style={{ display: "grid", gap: "1em" }}>
                          {day.activities.map((act, i) => (
                            <div key={i} style={{
                              background: "rgba(255, 255, 255, 0.03)",
                              padding: "1em",
                              borderRadius: "8px",
                              borderLeft: "3px solid var(--accent)"
                            }}>
                              <div style={{ fontWeight: 600, color: "var(--accent)", marginBottom: "0.5em" }}>
                                {act.time || "Flexible timing"}
                              </div>
                              <div style={{ fontWeight: 700, marginBottom: "0.5em" }}>
                                {act.location || act.description}
                              </div>
                              {act.description && act.location && (
                                <div style={{ marginBottom: "0.7em", lineHeight: "1.5" }}>
                                  {act.description}
                                </div>
                              )}
                              {act.link && (
                                <a
                                  href={act.link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    fontWeight: 600,
                                    color: "var(--accent)",
                                    textDecoration: "none",
                                    fontSize: "0.9em"
                                  }}
                                >
                                  📍 View on Map
                                </a>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Restaurants (new format) */}
                    {day.restaurants && day.restaurants.length > 0 && (
                      <div style={{ marginBottom: "1.5em" }}>
                        <h4 style={{ color: "var(--accent)", marginBottom: "0.8em" }}>🍽️ Recommended Restaurants</h4>
                        <div style={{ display: "grid", gap: "1em" }}>
                          {day.restaurants.map((restaurant, i) => (
                            <div key={i} style={{
                              background: "rgba(255, 255, 255, 0.03)",
                              padding: "1em",
                              borderRadius: "8px",
                              borderLeft: "3px solid var(--accent)"
                            }}>
                              <div style={{ fontWeight: 600, color: "var(--accent)", marginBottom: "0.5em" }}>
                                {restaurant.meal}
                              </div>
                              <div style={{ fontWeight: 700, marginBottom: "0.5em" }}>
                                {restaurant.name}
                              </div>
                              {restaurant.description && (
                                <div style={{ marginBottom: "0.7em", lineHeight: "1.5" }}>
                                  {restaurant.description}
                                </div>
                              )}
                              {restaurant.link && (
                                <a
                                  href={restaurant.link}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  style={{
                                    fontWeight: 600,
                                    color: "var(--accent)",
                                    textDecoration: "none",
                                    fontSize: "0.9em"
                                  }}
                                >
                                  🔗 View on Google
                                </a>
                              )}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Meals (fallback for old format) */}
                    {day.meals && day.meals.length > 0 && !day.restaurants && (
                      <div style={{ marginBottom: "1.5em" }}>
                        <h4 style={{ color: "var(--accent)", marginBottom: "0.8em" }}>🍽️ Recommended Meals</h4>
                        <div style={{ paddingLeft: "1em" }}>
                          {day.meals.map((meal, i) => (
                            <div key={i} style={{ marginBottom: "0.5em", lineHeight: "1.5" }}>
                              • {meal}
                            </div>
                          ))}
                        </div>
                      </div>
                    )}


                  </div>
                ))}
              </div>
            )}

            {/* 4. Weather Insights */}
            {itinerary?.weather?.forecast && itinerary.weather.forecast.length > 0 && (
              <div style={sectionStyle}>
                <h3 style={{ marginBottom: "0.7em" }}>🌦 Weather Insights</h3>
                <ul style={{ paddingLeft: "1.2em" }}>
                  {itinerary.weather.forecast.map((day, idx) => (
                    <li key={idx} style={{ marginBottom: "0.5em" }}>
                      <strong>{day.date}:</strong> {day.day_condition}, High {day.temp_high}°C, Low{" "}
                      {day.temp_low}°C, Precipitation {day.precipitation_chance}%
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
};

// Main App component with authentication
const App = () => {
  const [showAuth, setShowAuth] = useState(false);
  const [userProfile, setUserProfile] = useState(null);
  const [saveTravelPlanFn, setSaveTravelPlanFn] = useState(null);

  return (
    <AuthProvider>
      <AppContent
        showAuth={showAuth}
        setShowAuth={setShowAuth}
        userProfile={userProfile}
        setUserProfile={setUserProfile}
        saveTravelPlanFn={saveTravelPlanFn}
        setSaveTravelPlanFn={setSaveTravelPlanFn}
      />
    </AuthProvider>
  );
};

// App content component that uses auth context
const AppContent = ({
  showAuth,
  setShowAuth,
  userProfile,
  setUserProfile,
  saveTravelPlanFn,
  setSaveTravelPlanFn
}) => {
  const { user, session, loading } = useAuth();

  const handleAuthSuccess = (authenticatedUser, profile) => {
    setUserProfile(profile);
    setShowAuth(false);
  };

  const handleLogout = () => {
    setUserProfile(null);
    setShowAuth(false);
    setSaveTravelPlanFn(null);
  };

  const handleSaveTravelPlanFn = (saveFn) => {
    setSaveTravelPlanFn(() => saveFn);
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '100vh',
        background: '#1a1a1a',
        color: '#e5e7eb'
      }}>
        <div>Loading...</div>
      </div>
    );
  }

  // Show auth page if user wants to login/signup or if they're not authenticated
  if (showAuth && !user) {
    return <AuthPage
      onAuthSuccess={handleAuthSuccess}
      onBack={() => setShowAuth(false)}
    />;
  }

  return (
    <div>
      {/* User Dashboard - only show if user is logged in */}
      {user && (
        <UserDashboard
          onLogout={handleLogout}
          userProfile={userProfile}
          onSaveTravelPlan={handleSaveTravelPlanFn}
        />
      )}

      {/* Main Travel Planner */}
      <TravelPlanner
        user={user}
        userProfile={userProfile}
        saveTravelPlan={saveTravelPlanFn}
        onShowAuth={!user ? () => setShowAuth(true) : null}
        session={session}
      />
    </div>
  );
};

export default App;
