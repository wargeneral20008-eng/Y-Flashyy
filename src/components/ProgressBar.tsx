import { motion } from 'motion/react';

interface ProgressBarProps {
  progress: number;
  height?: number;
  color?: string;
  showLabel?: boolean;
  label?: string;
}

export function ProgressBar({ progress, height = 8, color = "#8b5cf6", showLabel = false, label }: ProgressBarProps) {
  return (
    <div className="w-full flex flex-col gap-1.5">
      {showLabel && (
        <div className="flex justify-between items-center text-xs">
          {label && <span className="text-content-subtle">{label}</span>}
          <span className="font-bold" style={{ color }}>{Math.round(progress * 100)}%</span>
        </div>
      )}
      <div 
        className="w-full bg-surface-muted rounded-full overflow-hidden"
        style={{ height }}
      >
        <motion.div 
          className="h-full rounded-full"
          style={{ backgroundColor: color, boxShadow: `0 0 10px ${color}80` }}
          initial={{ width: 0 }}
          animate={{ width: `${progress * 100}%` }}
          transition={{ duration: 0.5, type: 'spring', damping: 20 }}
        />
      </div>
    </div>
  );
}
