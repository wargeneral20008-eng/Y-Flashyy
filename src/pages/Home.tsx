import { PiFireFill, PiLightningFill, PiCardsFill, PiCaretRightBold } from 'react-icons/pi';
import { useFlashcards } from '../context/FlashcardContext';
import { useGame } from '../context/GameContext';
import { useNavigate } from 'react-router-dom';
import { YLogo } from '../components/YLogo';
import { sounds } from '../lib/sounds';
import { useTranslation } from '../hooks/useTranslation';

export function Home() {
  const { decks } = useFlashcards();
  const { stats } = useGame();
  const navigate = useNavigate();
  const { t } = useTranslation();

  const totalDue = decks.reduce((acc, deck) => acc + deck.cards.filter(c => !c.nextReview || c.nextReview <= Date.now()).length, 0);

  const handleNav = (path: string) => {
    sounds.playTap();
    navigate(path);
  };

  return (
    <div className="p-6 pb-24 space-y-6 max-w-4xl mx-auto w-full">
      <header className="mb-8 pt-4">
        <p className="text-content-subtle text-sm font-medium mb-1">{t('home.welcome')}</p>
        <div className="flex justify-between items-center">
          <div className="flex items-center gap-3">
            <YLogo size={40} animated={false} />
            <h1 className="text-2xl font-black tracking-tight bg-clip-text text-transparent bg-gradient-to-br from-violet-600 to-fuchsia-500">Flashy</h1>
          </div>
          <div className="flex items-center gap-1.5 bg-surface-muted border border-outline-subtle px-3 py-1.5 rounded-full" dir="ltr">
            <PiFireFill size={18} className="text-pink-500" />
            <span className="text-pink-500 font-bold text-sm">{stats.currentStreak} d</span>
          </div>
        </div>
      </header>

        {/* Gamification Head */}
      <div className="relative bg-surface-card border border-outline-subtle rounded-3xl p-5 shadow-soft overflow-hidden group">
        <div className="absolute top-0 right-0 w-32 h-32 bg-violet-500/10 rounded-full blur-3xl -mr-10 -mt-10 pointer-events-none" />
        
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-4">
            <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-violet-500 to-fuchsia-500 flex items-center justify-center shadow-lg shadow-violet-500/30 text-content-main font-black text-2xl" dir="ltr">
               {stats.level}
            </div>
            <div dir="ltr">
              <p className="text-content-main font-bold text-lg leading-tight">Level {stats.level}</p>
              <p className="text-violet-400 dark:text-violet-300 text-sm font-medium mt-1">{stats.xp} / {stats.xpToNextLevel} XP</p>
            </div>
          </div>
          <PiLightningFill size={28} className="text-amber-400" />
        </div>
        
        <div className="relative h-2.5 w-full bg-surface-base rounded-full overflow-hidden mt-2 border border-outline-subtle shadow-inner" dir="ltr">
          <div 
            className="absolute top-0 left-0 h-full bg-gradient-to-r from-violet-500 to-fuchsia-500 rounded-full shadow-[0_0_10px_rgba(139,92,246,0.5)] transition-all duration-500" 
            style={{ width: `${(stats.xp / stats.xpToNextLevel) * 100}%` }}
          />
        </div>
      </div>

      <div className="grid grid-cols-2 gap-4">
        {/* Weekly Goal - Simplified */}
        <div className="bg-surface-card border border-outline-subtle rounded-2xl p-5 shadow-soft flex flex-col justify-between">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-sm font-bold text-content-muted">{t('home.cardsCounter')}</h2>
            <PiCardsFill size={20} className="text-emerald-500 dark:text-emerald-400" />
          </div>
          <div className="text-3xl font-black text-content-main" dir="ltr">
            {decks.reduce((acc, d) => acc + d.cards.length, 0)}
          </div>
        </div>
        {/* Total due */}
        <div className="bg-surface-card border border-outline-subtle rounded-2xl p-5 shadow-soft flex flex-col justify-between cursor-pointer active:scale-95 transition-transform" onClick={() => handleNav('/study')} role="button">
           <div className="flex justify-between items-center mb-6">
            <h2 className="text-sm font-bold text-content-muted">Due Reviews</h2>
            <div className="w-2 h-2 rounded-full bg-amber-500 dark:bg-amber-400 animate-pulse" />
          </div>
          <div className="text-3xl font-black text-amber-500 dark:text-amber-400" dir="ltr">
            {totalDue}
          </div>
        </div>
      </div>

      <div>
        <div className="flex justify-between items-center mb-4">
          <h2 className="text-lg font-bold text-content-main tracking-tight">{t('home.recentDecks')}</h2>
          <button onClick={() => handleNav('/decks')} className="text-violet-500 dark:text-violet-400 text-sm font-semibold hover:text-violet-600 dark:hover:text-violet-300 transition hover:underline">{t('home.viewAll')}</button>
        </div>

        {decks.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 text-center bg-surface-card border border-outline-subtle rounded-3xl shadow-soft">
            <div className="w-16 h-16 rounded-full bg-surface-muted flex items-center justify-center mb-4 border border-outline-subtle shadow-inner">
              <PiCardsFill className="w-8 h-8 text-content-subtle" />
            </div>
            <h3 className="text-xl font-bold text-content-main mb-2">{t('decks.emptyState')}</h3>
            <button onClick={() => handleNav('/decks')} className="bg-overlay-strong hover:bg-overlay-heavy text-content-main font-bold py-3 px-8 rounded-full transition-all text-sm mt-2 border border-outline-subtle">
              {t('decks.createDeck')}
            </button>
          </div>
        ) : (
          <div className="grid gap-3">
            {decks.slice(0, 3).map(deck => (
              <div 
                key={deck.id} 
                onClick={() => handleNav(`/decks/${deck.id}`)}
                className="bg-surface-card p-5 rounded-2xl border border-outline-subtle active:scale-[0.98] transition-transform cursor-pointer shadow-soft flex justify-between items-center group relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-br from-violet-500/0 via-violet-500/0 to-fuchsia-500/[0.05] opacity-0 group-hover:opacity-100 transition-opacity" />
                
                <div>
                  <h3 className="text-content-main font-semibold text-[17px]">{deck.title}</h3>
                  <p className="text-content-subtle text-xs mt-1 font-medium" dir="ltr">{deck.cards.length} cards</p>
                </div>
                
                <div className={`w-8 h-8 rounded-full bg-overlay-base text-content-muted flex items-center justify-center group-hover:bg-violet-500 group-hover:text-content-main transition-colors rtl:rotate-180`}>
                  <PiCaretRightBold className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}

