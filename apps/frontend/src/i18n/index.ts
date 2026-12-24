import i18next from 'i18next';
import { initReactI18next } from 'react-i18next';
import fr from './locales/fr.json';

/** Add a language by adding its file and an entry here. */
const locales = {
  fr: { translation: fr },
} as const;

export const i18n = i18next.createInstance();

i18n.on('languageChanged', (language) => {
  document.documentElement.lang = language;
  document.documentElement.dir = i18n.dir(language);
});

void i18n.use(initReactI18next).init({
  lng: 'fr',
  fallbackLng: 'fr',
  resources: locales,
  interpolation: { escapeValue: false }, // React already escapes.
});
