import React, { useEffect, useState } from 'react';
import { createBrowserRouter, Navigate, useLocation, Outlet } from 'react-router-dom';
import { AppShell } from '../components/layout/AppShell';
import { Home } from '../pages/Home';
import { Decks } from '../pages/Decks';
import { Study } from '../pages/Study';
import { Stats } from '../pages/Stats';
import { SettingsConfig } from '../pages/Settings';
import { DeckDetail } from '../pages/DeckDetail';
import { StudySession } from '../pages/StudySession';
import { Onboarding } from '../pages/Onboarding';
import { SettingsProvider, useSettings } from '../context/SettingsContext';
import { GameProvider, useGame } from '../context/GameContext';
import { FlashcardProvider, useFlashcards } from '../context/FlashcardContext';
import { NotificationProvider, useNotification } from '../context/NotificationContext';
import { usePlatformStorage } from '../hooks/usePlatformStorage';
import { ErrorBoundary } from '../components/ErrorBoundary';

function BackgroundTasks() {
  const { stats } = useGame();
  const { decks } = useFlashcards();
  const { settings } = useSettings();
  const { notify, scheduleNativeReminder, cancelNativeReminders } = useNotification();
  const { isLoaded } = useSettings();
  const [prevLevel, setPrevLevel] = useState<number | null>(null);

  useEffect(() => {
    if (prevLevel === null) {
      setPrevLevel(stats.level);
    } else if (stats.level > prevLevel) {
      notify('Level Up! 🎉', `You're now Level ${stats.level}! Keep it up!`, 'achievement');
      setPrevLevel(stats.level);
    }
  }, [stats.level, prevLevel, notify]);

  useEffect(() => {
    if (!isLoaded) return;
    if (settings.dailyReminder) {
      scheduleNativeReminder();
    } else {
      cancelNativeReminders();
    }
  }, [settings.dailyReminder, scheduleNativeReminder, cancelNativeReminders, isLoaded]);

  useEffect(() => {
    if (!isLoaded || !settings.dailyReminder) return;
    
    const todayStr = new Date().toDateString();
    const notifiedKey = `flashy_notified_${todayStr}`;
    if (localStorage.getItem(notifiedKey)) return;
    
    // Check if hasn't studied today
    const today = new Date().setHours(0, 0, 0, 0);
    const lastStudy = stats.lastStudyDate ? new Date(stats.lastStudyDate).setHours(0, 0, 0, 0) : null;
    
    if (lastStudy !== today) {
      const totalDue = decks.reduce((acc, deck) => acc + deck.cards.filter(c => !c.nextReview || c.nextReview <= Date.now()).length, 0);
      
      if (totalDue > 0) {
        const timeout = setTimeout(() => {
          notify(
            "It's study time! 🧠", 
            `You have ${totalDue} cards waiting for review. Keep your streak alive!`,
            'reminder'
          );
          localStorage.setItem(notifiedKey, 'today');
        }, 1500); // Slight delay after app load to be noticeable
        return () => clearTimeout(timeout);
      }
    }
  }, [stats.lastStudyDate, decks, settings.dailyReminder, notify]);

  return null;
}

function LoadingGuard({ children }: { children: React.ReactNode }) {
  const { isLoaded: settingsLoaded } = useSettings();
  const { isLoaded: gameLoaded } = useGame();
  const { isLoaded: flashcardsLoaded } = useFlashcards();
  const [onboarded, , isLoaded] = usePlatformStorage('flashy_onboarded', false);
  const location = useLocation();

  if (!settingsLoaded || !gameLoaded || !flashcardsLoaded || !isLoaded) {
    return (
      <div className="flex items-center justify-center h-screen bg-surface-base">
        <div className="w-12 h-12 border-4 border-violet-500 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!onboarded && location.pathname !== '/onboarding') {
    return <Navigate to="/onboarding" replace />;
  }

  if (onboarded && location.pathname === '/onboarding') {
    return <Navigate to="/" replace />;
  }

  return (
    <>
      <BackgroundTasks />
      {children}
    </>
  );
}

// Wrap all routes with global providers here so they are accessible everywhere
const RootProvider = ({ children }: { children: React.ReactNode }) => (
  <SettingsProvider>
    <GameProvider>
      <FlashcardProvider>
        <NotificationProvider>
          <LoadingGuard>
            {children}
          </LoadingGuard>
        </NotificationProvider>
      </FlashcardProvider>
    </GameProvider>
  </SettingsProvider>
);

export const router = createBrowserRouter([
  {
    path: '/',
    element: <RootProvider><Outlet /></RootProvider>,
    errorElement: <ErrorBoundary />,
    children: [
      {
        path: '',
        element: <AppShell />,
        children: [
          { index: true, element: <Home /> },
          { path: 'decks', element: <Decks /> },
          { path: 'study', element: <Study /> },
          { path: 'stats', element: <Stats /> },
          { path: 'settings', element: <SettingsConfig /> },
          { path: '*', element: <Navigate to="/" replace /> },
        ]
      },
      {
        path: 'onboarding',
        element: <Onboarding />,
      },
      {
        path: 'decks/:id',
        element: <DeckDetail />,
      },
      {
        path: 'study/:id',
        element: <StudySession />,
      }
    ],
  }
]);

