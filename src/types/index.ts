export interface Flashcard {
  id: string;
  front: string;
  back: string;
  lastReviewed?: number;
  nextReview?: number;
  interval?: number;
  easeFactor?: number;
  isFavorite?: boolean;
  difficulty?: 'easy' | 'medium' | 'hard';
}

export interface Deck {
  id: string;
  title: string;
  description?: string;
  cards: Flashcard[];
  createdAt: number;
}

export interface GameStats {
  level: number;
  xp: number;
  xpToNextLevel: number;
  currentStreak: number;
  longestStreak: number;
  totalStudied: number;
  sessions: number;
  lastStudyDate?: number;
}

export interface Settings {
  theme: 'dark' | 'light' | 'system';
  language: 'en' | 'ar';
  dailyReminder: boolean;
  soundEffects: boolean;
  geminiApiKey?: string;
}
