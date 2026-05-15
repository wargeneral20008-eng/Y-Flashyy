import { Outlet, useLocation } from 'react-router-dom';
import { TabBar } from './TabBar';
import { AnimatePresence, motion } from 'motion/react';

export function AppShell() {
  const location = useLocation();

  return (
    <div className="flex flex-col h-screen bg-surface-base text-content-main font-sans antialiased overflow-hidden selection:bg-violet-500/30 font-['Inter']">
      <main className="flex-1 overflow-y-auto w-full max-w-md mx-auto relative pb-20 scrollbar-hide">
        <AnimatePresence mode="wait">
          <motion.div
            key={location.pathname}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            transition={{ duration: 0.2 }}
            className="h-full"
          >
            <Outlet />
          </motion.div>
        </AnimatePresence>
      </main>
      
      <TabBar />
    </div>
  );
}
