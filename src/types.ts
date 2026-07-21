export interface GameConfig {
  id: string;
  title: string;
  topic: string;
  words: string[];
  difficulty: 'easy' | 'medium' | 'hard' | 'extreme';
  timerEnabled: boolean;
  timerDuration: number; // in seconds
  hintsEnabled: boolean;
  hintType: 'first_letter' | 'num_letters' | 'definition';
  maxAttempts: 'unlimited' | number;
  caseSensitive: boolean;
  autoNext: boolean;
  randomOrder: boolean;
  isCustom: boolean;
  createdAt: string;
}

export interface RecentGame {
  id: string;
  title: string;
  topic: string;
  score: number;
  correctCount: number;
  totalCount: number;
  timeSpent: number;
  date: string;
}

export interface Stats {
  gamesPlayed: number;
  highestScore: number;
  averageScore: number;
  fastestTime: number; // min seconds per completed game (with >0 score)
  recentGames: RecentGame[];
}

export interface AppSettings {
  darkMode: boolean;
  themeColor: 'sky' | 'indigo' | 'emerald' | 'rose' | 'amber' | 'violet';
  animationSpeed: 'slow' | 'normal' | 'fast';
  soundsEnabled: boolean;
  musicEnabled: boolean;
  musicVolume: number; // 0 to 1
  defaultWordCount: number;
  defaultTimer: number;
  fontSize: 'sm' | 'md' | 'lg' | 'xl';
  language: 'English' | 'Spanish' | 'Tagalog';
}
