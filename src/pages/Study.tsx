import { useFlashcards } from '../context/FlashcardContext';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from '../hooks/useTranslation';

export function Study() {
  const { decks } = useFlashcards();
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <div className="p-6 pb-24 h-full flex flex-col">
      <header className="mb-10">
        <h1 className="text-3xl font-bold text-content-main mb-2">{t('nav.study')}</h1>
        <p className="text-content-subtle text-base">{t('study.chooseDeck')}</p>
      </header>

      {decks.length === 0 ? (
        <div className="flex-1 flex flex-col items-center justify-center pb-20 text-center">
          <div className="w-20 h-20 rounded-full bg-surface-card flex items-center justify-center mb-5 border border-outline-subtle shadow-inner">
            <svg className="w-10 h-10 text-content-subtle" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5">
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6.253v13m0-13C10.832 5.477 9.246 5 7.5 5S4.168 5.477 3 6.253v13C4.168 18.477 5.754 18 7.5 18s3.332.477 4.5 1.253m0-13C13.168 5.477 14.754 5 16.5 5c1.747 0 3.332.477 4.5 1.253v13C19.832 18.477 18.247 18 16.5 18c-1.746 0-3.332.477-4.5 1.253" />
            </svg>
          </div>
          <h3 className="text-2xl font-bold text-content-main mb-2">{t('study.noDecks')}</h3>
          <p className="text-content-subtle text-base mb-8">{t('study.createDeckSub')}</p>
          <button onClick={() => navigate('/decks')} className="bg-violet-500 hover:bg-violet-600 text-content-main font-semibold py-3.5 px-8 rounded-full shadow-lg shadow-violet-500/25 transition-all outline-none text-lg">
            {t('study.createDeckBtn')}
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 overflow-y-auto">
          {decks.map(deck => {
            const dueCards = deck.cards.filter(c => !c.nextReview || c.nextReview <= Date.now()).length;
            
            return (
              <div 
                key={deck.id} 
                onClick={() => dueCards > 0 ? navigate(`/study/${deck.id}`) : navigate(`/decks/${deck.id}`)}
                className="bg-surface-card p-5 rounded-xl border border-outline-subtle active:scale-[0.98] transition-transform cursor-pointer shadow-lg shadow-black/20 flex justify-between items-center group relative overflow-hidden"
              >
                <div className="absolute inset-0 bg-gradient-to-tr from-white/0 via-white/[0.03] to-white/0 opacity-0 group-hover:opacity-100 transition-opacity" />
                
                <div>
                  <h3 className="text-content-main font-medium text-lg">{deck.title}</h3>
                  <p className={`text-sm mt-1 font-medium ${dueCards > 0 ? 'text-amber-400' : 'text-emerald-400'}`}>
                    {dueCards > 0 ? `${dueCards} ${t('study.cardsReady')}` : t('study.allCaughtUp')}
                  </p>
                </div>
                
                {dueCards > 0 && (
                  <div className="w-10 h-10 rounded-full bg-violet-500/20 text-violet-400 flex items-center justify-center group-hover:bg-violet-500 group-hover:text-content-main transition-colors rtl:rotate-180">
                    <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                      <path strokeLinecap="round" strokeLinejoin="round" d="M14.752 11.168l-3.197-2.132A1 1 0 0010 9.87v4.263a1 1 0 001.555.832l3.197-2.132a1 1 0 000-1.664z" />
                      <path strokeLinecap="round" strokeLinejoin="round" d="M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
