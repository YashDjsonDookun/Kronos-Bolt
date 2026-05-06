import { useState } from 'react';
import { Language } from '../types';

export const useLanguage = () => {
  const [language, setLanguage] = useState<Language>('EN');
  const toggleLanguage = () => setLanguage(l => l === 'EN' ? 'FR' : 'EN');
  return { language, toggleLanguage };
};
