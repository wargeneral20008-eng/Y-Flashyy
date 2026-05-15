import { motion } from 'motion/react';

interface FlashCardProps {
  front: string;
  back: string;
  isFlipped: boolean;
  onFlip: () => void;
  deckColor?: string;
}

export function FlashCard({ front, back, isFlipped, onFlip, deckColor = "#8b5cf6" }: FlashCardProps) {
  return (
    <div className="relative w-full aspect-[1.3] md:aspect-[1.5] cursor-pointer perspective-[1200px]" onClick={onFlip}>
      <motion.div
        animate={{ rotateY: isFlipped ? 180 : 0 }}
        transition={{ duration: 0.6, type: 'spring', stiffness: 260, damping: 20 }}
        className="w-full h-full relative preserve-3d"
      >
        {/* Front */}
        <div 
          className="absolute inset-0 backface-hidden rounded-3xl overflow-hidden shadow-2xl flex flex-col items-center justify-center p-8 bg-surface-card border border-outline-subtle"
        >
          <div 
            className="absolute top-4 left-4 px-2.5 py-1 rounded-lg text-[10px] font-black tracking-wider"
            style={{ backgroundColor: `${deckColor}30`, color: deckColor }}
          >
            FRONT
          </div>
          <p className="text-2xl font-bold text-content-main text-center leading-snug">{front}</p>
          {!isFlipped && (
            <div className="absolute bottom-4 text-xs text-content-subtle animate-pulse">Tap to flip</div>
          )}
        </div>

        {/* Back */}
        <div 
          className="absolute inset-0 backface-hidden rounded-3xl overflow-hidden shadow-2xl flex flex-col items-center justify-center p-8 pb-10 border border-outline-subtle"
          style={{ transform: 'rotateY(180deg)', background: `linear-gradient(to bottom right, ${deckColor}22, ${deckColor}08)` }}
        >
          <div 
            className="absolute top-4 left-4 px-2.5 py-1 rounded-lg text-[10px] font-black tracking-wider"
            style={{ backgroundColor: `${deckColor}40`, color: deckColor }}
          >
            BACK
          </div>
          <div className="text-2xl font-semibold text-content-main text-center leading-snug overflow-y-auto w-full pt-4">
            {back}
          </div>
          <div 
            className="absolute bottom-0 left-0 right-0 h-1.5"
            style={{ backgroundColor: deckColor }}
          />
        </div>
      </motion.div>
    </div>
  );
}
