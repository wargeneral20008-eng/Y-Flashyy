import { useEffect, useState } from 'react';
import { motion, useAnimation } from 'motion/react';
import darkThemeIcon from '../assets/lightappicon.png';
import lightThemeIcon from '../assets/darkappicon.png';
import { useSettings } from '../context/SettingsContext';

interface YLogoProps {
  size?: number;
  animated?: boolean;
}

export function YLogo({ size = 80, animated: doAnimate = true }: YLogoProps) {
  const controls = useAnimation();
  const { settings, isLoaded } = useSettings();
  const [isDark, setIsDark] = useState(false);

  useEffect(() => {
    if (!isLoaded) return;
    const checkTheme = () => {
      try {
        if (settings.theme === 'dark') setIsDark(true);
        else if (settings.theme === 'light') setIsDark(false);
        else {
          setIsDark(window.matchMedia('(prefers-color-scheme: dark)').matches);
        }
      } catch (error) {
        setIsDark(false);
      }
    };
    
    checkTheme();
    
    if (settings.theme === 'system') {
      try {
        const mediaQuery = window.matchMedia('(prefers-color-scheme: dark)');
        const handleChange = (e: MediaQueryListEvent) => setIsDark(e.matches);
        mediaQuery.addEventListener('change', handleChange);
        return () => mediaQuery.removeEventListener('change', handleChange);
      } catch (error) {
        console.error("MatchMedia not supported", error);
      }
    }
  }, [settings.theme, isLoaded]);

  useEffect(() => {
    if (doAnimate) {
      controls.start({
        opacity: [0.8, 1, 0.8],
        scale: [1, 1.02, 1],
        boxShadow: [
          '0 4px 12px rgba(139, 92, 246, 0.15)',
          '0 8px 24px rgba(139, 92, 246, 0.3)',
          '0 4px 12px rgba(139, 92, 246, 0.15)',
        ],
        transition: {
          duration: 2.4,
          repeat: Infinity,
          ease: "easeInOut"
        }
      });
    } else {
      controls.stop();
      controls.set({ opacity: 1, scale: 1, boxShadow: '0 4px 12px rgba(139, 92, 246, 0.15)' });
    }
  }, [doAnimate, controls]);

  const radius = size * 0.22;

  return (
    <motion.div 
      animate={controls}
      className="relative flex items-center justify-center shrink-0 overflow-hidden shadow-soft"
      style={{ width: size, height: size, borderRadius: radius }}
    >
      <img src={isDark ? darkThemeIcon : lightThemeIcon} alt="Flashy Logo" className="absolute inset-0 w-full h-full object-cover" />
    </motion.div>
  );
}
