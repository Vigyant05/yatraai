import i18n from "i18next";
import { initReactI18next } from "react-i18next";

i18n
  .use(initReactI18next)
  .init({
    lng: "en", // default language
    fallbackLng: "en",
    interpolation: { escapeValue: false },
    resources: {}, // empty, we'll load from public/locales
    backend: {
      loadPath: "/locales/{{lng}}/translation.json",
    },
  });

export default i18n;
