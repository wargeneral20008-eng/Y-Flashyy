import { createContext, useContext, ReactNode, useEffect } from 'react';
import { usePlatformStorage } from '../hooks/usePlatformStorage';
import { GameStats } from '../types';

interface GameContextType {
  stats: GameStats;
  addXp: (amount: number) => void;
  recordStudySession: (cardsStudied: number) => void;
  isLoaded: boolean;
}

const defaultStats: GameStats = {
  level: 1,
  xp: 0,
  xpToNextLevel: 400,
  currentStreak: 0,
  longestStreak: 0,
  totalStudied: 0,
  sessions: 0,
};

const GameContext = createContext<GameContextType | undefined>(undefined);

export function GameProvider({ children }: { children: ReactNode }) {
  const [stats, setStats, isLoaded] = usePlatformStorage<GameStats>('flashy_gamestats', defaultStats);

  // Check streak on mount
  useEffect(() => {
    if (stats.lastStudyDate) {
      const lastDate = new Date(stats.lastStudyDate);
      const today = new Date();
      lastDate.setHours(0, 0, 0, 0);
      today.setHours(0, 0, 0, 0);
      
      const diffTime = Math.abs(today.getTime() - lastDate.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
      
      if (diffDays > 1) {
        // Break streak
        setStats(prev => ({ ...prev, currentStreak: 0 }));
      }
    }
  }, []);

  const addXp = (amount: number) => {
    setStats(prev => {
      let newXp = prev.xp + amount;
      let newLevel = prev.level;
      let newXpToNext = prev.xpToNextLevel;

      while (newXp >= newXpToNext) {
        newXp -= newXpToNext;
        newLevel++;
        newXpToNext = Math.floor(newXpToNext * 1.5);
      }

      return {
        ...prev,
        level: newLevel,
        xp: newXp,
        xpToNextLevel: newXpToNext,
      };
    });
  };

  const recordStudySession = (cardsStudied: number) => {
    setStats(prev => {
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      let newStreak = prev.currentStreak;
      
      if (!prev.lastStudyDate) {
        newStreak = 1;
      } else {
        const lastDate = new Date(prev.lastStudyDate);
        lastDate.setHours(0, 0, 0, 0);
        const diffTime = Math.abs(today.getTime() - lastDate.getTime());
        const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24)); 
        
        if (diffDays === 1) {
           newStreak += 1;
        } else if (diffDays > 1) {
           newStreak = 1;
        }
      }

      return {
        ...prev,
        currentStreak: newStreak,
        longestStreak: Math.max(prev.longestStreak, newStreak),
        totalStudied: prev.totalStudied + cardsStudied,
        sessions: prev.sessions + 1,
        lastStudyDate: Date.now(),
      };
    });
  };

  return (
    <GameContext.Provider value={{ stats, addXp, recordStudySession, isLoaded }}>
      {children}
    </GameContext.Provider>
  );
}

export function useGame() {
  const context = useContext(GameContext);
  if (context === undefined) {
    throw new Error('useGame must be used within a GameProvider');
  }
  return context;
}
