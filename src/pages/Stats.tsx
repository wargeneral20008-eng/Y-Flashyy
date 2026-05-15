import { PiFireFill, PiTrophyFill, PiBookOpenTextFill, PiClockFill, PiCardsFill, PiCopyFill, PiStarFill } from 'react-icons/pi';
import { useFlashcards } from '../context/FlashcardContext';
import { useGame } from '../context/GameContext';
import { ReactNode } from 'react';

export function Stats() {
  const { stats } = useGame();
  const { decks } = useFlashcards();

  return (
    <div className="p-6 pb-24">
      <header className="mb-6">
        <h1 className="text-3xl font-bold text-content-main">Statistics</h1>
      </header>

      <div className="bg-surface-card border border-outline-subtle rounded-2xl p-5 shadow-soft mb-6 flex items-center gap-5">
        <div className="text-5xl font-black text-violet-500">{stats.level}</div>
        <div className="flex-1">
          <div className="flex justify-between items-end mb-2">
            <span className="text-content-main font-bold">{stats.xp} XP</span>
            <span className="text-content-subtle text-xs font-semibold">{stats.xpToNextLevel} XP to next level</span>
          </div>
          <div className="h-2.5 w-full bg-surface-muted border border-outline-subtle shadow-inner rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-violet-500 to-fuchsia-500 rounded-full" 
              style={{ width: `${(stats.xp / stats.xpToNextLevel) * 100}%` }}
            />
          </div>
          <div className="text-content-subtle text-xs mt-2 font-bold uppercase tracking-wider">Level Progress</div>
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4 mb-4">
        <StatCard 
          icon={<PiFireFill size={24} className="text-pink-500" />} 
          value={`${stats.currentStreak}d`} 
          label="Current Streak" 
          bgColor="bg-pink-500/10"
        />
        <StatCard 
          icon={<PiTrophyFill size={24} className="text-amber-500" />} 
          value={`${stats.longestStreak}d`} 
          label="Longest Streak" 
          bgColor="bg-amber-500/10"
        />
        <StatCard 
          icon={<PiBookOpenTextFill size={24} className="text-violet-500" />} 
          value={stats.totalStudied.toString()} 
          label="Total Studied" 
          bgColor="bg-violet-500/10"
        />
        <StatCard 
          icon={<PiClockFill size={24} className="text-sky-500" />} 
          value={stats.sessions.toString()} 
          label="Sessions" 
          bgColor="bg-sky-500/10"
        />
      </div>

      <div className="grid grid-cols-3 gap-4 mb-8">
        <StatCardSmall 
          icon={<PiCardsFill size={20} className="text-emerald-500" />} 
          value={decks.length.toString()} 
          label="Decks" 
        />
        <StatCardSmall 
          icon={<PiCopyFill size={20} className="text-fuchsia-500" />} 
          value={decks.reduce((acc, curr) => acc + curr.cards.length, 0).toString()} 
          label="Cards" 
        />
        <StatCardSmall 
          icon={<PiStarFill size={20} className="text-amber-500" />} 
          value={`${[decks.length > 0, decks.some(d => d.cards.length > 0), stats.longestStreak >= 3, stats.level >= 5, stats.sessions >= 10, stats.totalStudied >= 100].filter(Boolean).length}/6`} 
          label="Completed" 
        />
      </div>

      <div>
        <h2 className="text-xl font-bold text-content-main mb-4 tracking-tight">Achievements</h2>
        <div className="grid grid-cols-3 gap-4">
          <AchievementCard icon={<PiCardsFill size={28} />} label="First Deck" achieved={decks.length > 0} />
          <AchievementCard icon={<PiCopyFill size={28} />} label="First Card" achieved={decks.some(d => d.cards.length > 0)} />
          <AchievementCard icon={<PiFireFill size={28} />} label="3-Day Streak" achieved={stats.longestStreak >= 3} />
          <AchievementCard icon={<PiTrophyFill size={28} />} label="Level 5" achieved={stats.level >= 5} />
          <AchievementCard icon={<PiClockFill size={28} />} label="10 Sessions" achieved={stats.sessions >= 10} />
          <AchievementCard icon={<PiBookOpenTextFill size={28} />} label="100 Cards" achieved={stats.totalStudied >= 100} />
        </div>
      </div>
    </div>
  );
}

function StatCard({ icon, value, label, bgColor }: { icon: ReactNode, value: string, label: string, bgColor: string }) {
  return (
    <div className="bg-surface-card border border-outline-subtle rounded-3xl p-5 flex flex-col items-center justify-center text-center shadow-soft">
      <div className={`w-12 h-12 rounded-full ${bgColor} flex items-center justify-center mb-3 shadow-inner`}>
        {icon}
      </div>
      <div className="text-3xl font-black text-content-main mb-1">{value}</div>
      <div className="text-content-subtle text-sm font-bold">{label}</div>
    </div>
  );
}

function StatCardSmall({ icon, value, label }: { icon: ReactNode, value: string, label: string }) {
  return (
    <div className="bg-surface-card border border-outline-subtle rounded-2xl p-4 flex flex-col items-center justify-center text-center shadow-soft">
      <div className="mb-2 opacity-80">{icon}</div>
      <div className="text-xl font-black text-content-main mb-1">{value}</div>
      <div className="text-content-subtle text-[11px] font-bold uppercase tracking-wider">{label}</div>
    </div>
  );
}

function AchievementCard({ icon, label, achieved }: { icon: ReactNode, label: string, achieved: boolean }) {
  return (
    <div className={`bg-surface-card border border-outline-subtle rounded-2xl p-4 flex flex-col items-center justify-center text-center shadow-soft transition-all ${achieved ? 'border-amber-400/50 shadow-[0_0_15px_rgba(251,191,36,0.15)] ring-1 ring-amber-400/30' : 'opacity-60 saturate-0'}`}>
      <div className={`mb-3 ${achieved ? 'text-amber-400 drop-shadow-md' : 'text-content-subtle/70'}`}>{icon}</div>
      <div className="text-content-main text-xs font-bold leading-tight">{label}</div>
    </div>
  );
}
