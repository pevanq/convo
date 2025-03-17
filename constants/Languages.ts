export type LanguageCode = string;

export interface Language {
  code: LanguageCode;
  displayName: string;
  // Add more properties as needed, such as:
  // flag: string; // Flag emoji or icon
  // rtl: boolean; // Right-to-left text direction
}

// Define all available languages
export const LANGUAGES: Language[] = [
  { code: 'en', displayName: 'English' },
  { code: 'zh', displayName: 'Chinese' },
  { code: 'es', displayName: 'Spanish' },
  { code: 'fr', displayName: 'French' },
  // Add more languages here as needed
  { code: 'de', displayName: 'German' },
  { code: 'ja', displayName: 'Japanese' },
  { code: 'ko', displayName: 'Korean' },
  { code: 'ru', displayName: 'Russian' },
  { code: 'ar', displayName: 'Arabic' },
  { code: 'hi', displayName: 'Hindi' },
  { code: 'pt', displayName: 'Portuguese' },
  { code: 'it', displayName: 'Italian' },
];

// Helper function to get a language by code
export function getLanguageByCode(code: LanguageCode): Language | undefined {
  return LANGUAGES.find(lang => lang.code === code);
}

// Helper function to get a language display name by code
export function getLanguageDisplayName(code: LanguageCode): string {
  const language = getLanguageByCode(code);
  return language ? language.displayName : code;
}

// Default languages for the application
export const DEFAULT_LEFT_LANGUAGE: LanguageCode = 'en';
export const DEFAULT_RIGHT_LANGUAGE: LanguageCode = 'zh';
