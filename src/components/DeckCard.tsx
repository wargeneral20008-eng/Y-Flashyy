import { Library } from 'lucide-react';
import { Deck } from '../types';
import { motion } from 'motion/react';

interface DeckCardProps {
  deck: Deck;
  cardCount: number;
  dueCount: number;
  onPress: () => void;
  onStudy?: () => void;
  color?: string;
}

export function DeckCard({ deck, cardCount, dueCount, onPress, onStudy, color = "#8b5cf6" }: DeckCardProps) {
  return (
    <motion.div
      whileHover={{ scale: 1.02 }}
      whileTap={{ scale: 0.98 }}
      onClick={onPress}
      className="bg-surface-card border border-outline-subtle rounded-2xl mb-3 flex cursor-pointer shadow-lg shadow-black/20"
      style={{ borderLeftColor: color, borderLeftWidth: 4 }}
    >
      <div className="flex-1 p-4 flex flex-col gap-2">
        <div className="flex justify-between items-center">
          <div 
            className="w-10 h-10 flex items-center justify-center rounded-xl"
            style={{ backgroundColor: `${color}20`, color: color }}
          >
            <Library size={20} />
          </div>
          {dueCount > 0 && (
            <div className="bg-rose-500/20 border border-rose-500/30 text-rose-400 rounded-full px-2 lg:px-3 py-1 text-xs font-bold shadow-lg">
              {dueCount} due
            </div>
          )}
        </div>
        
        <div className="mt-1">
          <h3 className="text-content-main font-bold text-[17px] leading-tight">{deck.title}</h3>
          {deck.description && (
            <p className="text-content-subtle text-sm mt-1 truncate">{deck.description}</p>
          )}
        </div>

        <div className="flex justify-between items-center mt-1">
          <span className="text-content-subtle text-xs font-semibold uppercase tracking-wider">{cardCount} cards total</span>
          {cardCount > 0 && onStudy && (
            <button
              onClick={(e) => {
                e.stopPropagation();
                onStudy();
              }}
              className="text-violet-400 font-bold text-sm bg-violet-500/10 hover:bg-violet-500/20 px-3 py-1.5 rounded-full transition"
            >
              Study
            </button>
          )}
        </div>
      </div>
    </motion.div>
  );
}
