import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { Brain, Trophy, ChevronRight } from 'lucide-react';
import { usePlatformStorage } from '../hooks/usePlatformStorage';
import { Haptics, ImpactStyle } from '@capacitor/haptics';
import { YLogo } from '../components/YLogo';

const SLIDES = [
  {
    isLogo: true,
    color: 'text-violet-500',
    bgColor: 'bg-transparent',
    title: 'Welcome to Flashy',
    sub: 'Create and organize your flashcard decks effortlessly.',
  },
  {
    icon: Brain,
    color: 'text-sky-400',
    bgColor: 'bg-sky-400/20',
    title: 'Study Smart',
    sub: 'Flashy uses spaced repetition to help you memorize effectively.',
  },
  {
    icon: Trophy,
    color: 'text-amber-400',
    bgColor: 'bg-amber-400/20',
    title: 'Gamify Learning',
    sub: 'Earn XP, level up, and maintain streaks by studying daily.',
  },
];

export function Onboarding() {
  const navigate = useNavigate();
  const [slide, setSlide] = useState(0);
  const [, setOnboarded] = usePlatformStorage('flashy_onboarded', false);

  const goNext = async () => {
    Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
    if (slide < 2) {
      setSlide(slide + 1);
    } else {
      await setOnboarded(true);
      navigate('/');
    }
  };

  const skip = async () => {
    await setOnboarded(true);
    navigate('/');
  };

  const current = SLIDES[slide];
  const Icon = current.icon;

  return (
    <div className="flex flex-col h-screen bg-surface-base text-content-main">
      <div className="p-6 flex justify-end">
        <button onClick={skip} className="text-content-subtle hover:text-content-main font-medium transition">
          Skip
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center p-8">
        <AnimatePresence mode="wait">
          <motion.div
            key={slide}
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -20 }}
            transition={{ duration: 0.3 }}
            className="flex flex-col items-center text-center max-w-sm"
          >
            {current.isLogo ? (
              <div className="mb-8">
                <YLogo size={120} animated={true} />
              </div>
            ) : (
              <div className={`w-32 h-32 rounded-full ${current.bgColor} flex items-center justify-center mb-8 border border-outline-subtle`}>
                {Icon && <Icon size={64} className={current.color} />}
              </div>
            )}
            <h1 className="text-3xl font-black mb-4">{current.title}</h1>
            <p className="text-content-subtle text-lg leading-relaxed">{current.sub}</p>
          </motion.div>
        </AnimatePresence>
      </div>

      <div className="p-8 flex flex-col items-center">
        <div className="flex gap-2 mb-8">
          {SLIDES.map((_, i) => (
            <div 
              key={i} 
              className={`h-2 rounded-full transition-all duration-300 ${i === slide ? 'w-6 bg-content-main' : 'w-2 bg-overlay-heavy'}`} 
            />
          ))}
        </div>

        <button 
          onClick={goNext}
          className="w-full max-w-sm bg-gradient-to-r from-violet-600 to-fuchsia-600 hover:from-violet-500 hover:to-fuchsia-500 text-content-main font-bold py-4 rounded-full shadow-lg shadow-fuchsia-500/20 transition flex items-center justify-center gap-2"
        >
          {slide === 2 ? 'Get Started' : 'Next'}
          <ChevronRight size={20} />
        </button>
      </div>
    </div>
  );
}
