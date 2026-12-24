import { useState } from 'react';

/** Language of lessons, quizzes and tools. The interface itself stays in French. */
export type ContentLanguage = 'fr' | 'en';
const KEY = 'atc-content-language';

function stored(): ContentLanguage {
  try {
    return localStorage.getItem(KEY) === 'en' ? 'en' : 'fr';
  } catch {
    return 'fr'; // Storage can be blocked; the choice then lasts for the page only.
  }
}

/** `available`: an English version exists. Without one, French is shown whatever the choice. */
export function useContentLanguage(available: boolean) {
  const [chosen, setChosen] = useState(stored);
  const choose = (language: ContentLanguage) => {
    setChosen(language);
    try {
      localStorage.setItem(KEY, language);
    } catch {
      // See above.
    }
  };
  return { language: available ? chosen : 'fr', choose } as const;
}
