import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, CheckCircle2, Award, Zap, Undo2 } from "lucide-react";
import { useFlashcards } from "../context/FlashcardContext";
import { useGame } from "../context/GameContext";
import { motion, AnimatePresence } from "motion/react";
import confetti from "canvas-confetti";
import { Haptics, ImpactStyle } from "@capacitor/haptics";
import { sounds } from "../lib/sounds";
import { ProgressBar } from "../components/ProgressBar";
import { FlashCard } from "../components/FlashCard";
import { shuffleCards } from "../lib/Algorithm";
import { Flashcard } from "../types";

export function StudySession() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { decks, recordCardReview, revertCardState } = useFlashcards();
  const { addXp, recordStudySession } = useGame();

  const deck = decks.find((d) => d.id === id);

  const [sessionCards] = useState(() => {
    if (!deck) return [];
    const due = deck.cards.filter((c) => !c.nextReview || c.nextReview <= Date.now());
    const cardsToStudy = due.length > 0 ? due : deck.cards;
    return shuffleCards(cardsToStudy);
  });

  const [currentIndex, setCurrentIndex] = useState(0);
  const [isFlipped, setIsFlipped] = useState(false);
  const [cardsStudied, setCardsStudied] = useState(0);
  const [cardHistory, setCardHistory] = useState<{ id: string, state: Partial<Flashcard> }[]>([]);

  if (!deck) {
    return (
      <div className="p-6 text-content-main text-center">Deck not found</div>
    );
  }

  if (sessionCards.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center h-screen max-w-md mx-auto bg-surface-base text-content-main p-6 text-center">
        <CheckCircle2 size={64} className="text-emerald-500 mb-6" />
        <h2 className="text-2xl font-bold text-content-main mb-2">
          All caught up!
        </h2>
        <p className="text-content-subtle mb-8">
          You've studied all due cards for this deck. Check back tomorrow!
        </p>
        <button
          onClick={() => navigate(-1)}
          className="bg-violet-600 hover:bg-violet-500 text-content-main font-bold py-3 px-8 rounded-full shadow-lg transition-all"
        >
          Done
        </button>
      </div>
    );
  }

  const handleReview = (quality: number) => {
    sounds.playTap();
    const card = sessionCards[currentIndex];
    
    setCardHistory(prev => [...prev, {
      id: card.id,
      state: {
        interval: card.interval,
        repetition: card.repetition,
        easeFactor: card.easeFactor,
        lastReviewed: card.lastReviewed,
        nextReview: card.nextReview,
      }
    }]);

    recordCardReview(deck.id, card.id, quality);
    setIsFlipped(false);
    setCardsStudied((prev) => prev + 1);

    setTimeout(() => {
      setCurrentIndex((prev) => prev + 1);
    }, 150);
  };

  const handleUndo = () => {
    if (currentIndex > 0 && cardHistory.length > 0) {
      const lastHistory = cardHistory[cardHistory.length - 1];
      revertCardState(deck.id, lastHistory.id, lastHistory.state);
      
      setCardHistory(prev => prev.slice(0, -1));
      setCurrentIndex((prev) => prev - 1);
      setIsFlipped(false);
      setCardsStudied((prev) => Math.max(0, prev - 1));
    }
  };

  const isComplete = currentIndex >= sessionCards.length;

  if (isComplete) {
    if (cardsStudied > 0) {
      // Session finished
      const xpGained = cardsStudied * 15;

      // Delay to avoid strict mode double triggers, just one dispatch makes sense here conceptually
      // We could use an effect to run this once when isComplete becomes true.
    }

    return (
      <SessionComplete
        deckId={deck.id}
        xpGained={cardsStudied * 15}
        cardsCount={cardsStudied}
      />
    );
  }

  const currentCard = sessionCards[currentIndex];
  const progress = currentIndex / sessionCards.length;

  return (
    <div className="flex flex-col h-screen max-w-md mx-auto bg-surface-base text-content-main">
      <header className="flex items-center gap-4 p-4 mb-4">
        <button
          onClick={() => navigate(`/decks/${deck.id}`)}
          className="text-content-subtle hover:text-content-main transition"
        >
          <ArrowLeft size={24} />
        </button>
        <div className="flex-1">
          <ProgressBar progress={progress} color="#8b5cf6" />
        </div>
        <div className="flex items-center gap-2">
          {currentIndex > 0 && cardHistory.length > 0 && (
            <button
              onClick={handleUndo}
              className="flex items-center gap-1.5 text-content-subtle hover:text-violet-500 transition px-2 py-1 bg-surface-card border border-outline-subtle rounded-md shadow-sm"
              aria-label="Previous Card"
            >
              <Undo2 size={16} />
              <span className="text-xs font-bold">Previous</span>
            </button>
          )}
          <span className="text-sm font-bold text-content-subtle min-w-[36px] text-right">
            {currentIndex + 1}/{sessionCards.length}
          </span>
        </div>
      </header>

      <div className="flex-1 px-6 pb-20 flex flex-col justify-center">
        <motion.div
          key={currentCard.id}
          initial={{ opacity: 0, x: 50, scale: 0.95 }}
          animate={{ opacity: 1, x: 0, scale: 1 }}
          exit={{ opacity: 0, x: -50, scale: 0.95 }}
          transition={{ duration: 0.3 }}
        >
          <FlashCard
            front={currentCard.front}
            back={currentCard.back}
            isFlipped={isFlipped}
            onFlip={() => {
              if (!isFlipped) {
                setIsFlipped(true);
                sounds.playFlip();
                Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
              }
            }}
          />
        </motion.div>
      </div>

      {/* Controls */}
      <div className="fixed bottom-0 left-0 w-full p-6 bg-gradient-to-t from-surface-base via-surface-base to-transparent h-40 flex items-end justify-center pointer-events-none">
        <div className="w-full max-w-md mx-auto flex gap-3 pointer-events-auto">
          {isFlipped ? (
            <motion.div
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              className="w-full grid grid-cols-4 gap-2"
            >
              <ReviewButton
                label="Again"
                sub="<1m"
                color="bg-red-500/20 text-red-400 border-red-500/30"
                onClick={() => handleReview(0)}
              />
              <ReviewButton
                label="Hard"
                sub="2d"
                color="bg-amber-500/20 text-amber-400 border-amber-500/30"
                onClick={() => handleReview(1)}
              />
              <ReviewButton
                label="Good"
                sub="4d"
                color="bg-emerald-500/20 text-emerald-400 border-emerald-500/30"
                onClick={() => handleReview(2)}
              />
              <ReviewButton
                label="Easy"
                sub="7d"
                color="bg-sky-500/20 text-sky-400 border-sky-500/30"
                onClick={() => handleReview(3)}
              />
            </motion.div>
          ) : (
            <motion.button
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              onClick={() => {
                setIsFlipped(true);
                sounds.playFlip();
                Haptics.impact({ style: ImpactStyle.Light }).catch(() => {});
              }}
              className="w-full py-4 rounded-2xl bg-overlay-strong text-content-main font-bold hover:bg-overlay-heavy transition backdrop-blur-md border border-outline-subtle shadow-xl"
            >
              Show Answer
            </motion.button>
          )}
        </div>
      </div>
    </div>
  );
}

function ReviewButton({
  label,
  sub,
  color,
  onClick,
}: {
  label: string;
  sub: string;
  color: string;
  onClick: () => void;
}) {
  return (
    <button
      onClick={onClick}
      className={`flex flex-col items-center justify-center p-3 rounded-xl border ${color} hover:brightness-110 active:scale-95 transition-all`}
    >
      <span className="font-bold text-sm tracking-wide">{label}</span>
      <span className="text-[10px] opacity-70 mt-0.5">{sub}</span>
    </button>
  );
}

// Separate component for complete state to handle effects safely
function SessionComplete({
  deckId,
  xpGained,
  cardsCount,
}: {
  deckId: string;
  xpGained: number;
  cardsCount: number;
}) {
  const navigate = useNavigate();
  const { addXp, recordStudySession } = useGame();
  const [recorded, setRecorded] = useState(false);

  useEffect(() => {
    if (!recorded && cardsCount > 0) {
      addXp(xpGained);
      recordStudySession(cardsCount);
      setRecorded(true);

      Haptics.impact({ style: ImpactStyle.Heavy }).catch(() => {});
      sounds.playSuccess();

      // Confetti effect
      confetti({
        particleCount: 100,
        spread: 70,
        origin: { y: 0.6 },
        colors: ["#8b5cf6", "#d946ef", "#10b981"],
      });
    }
  }, [recorded, cardsCount, addXp, recordStudySession, xpGained]);

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.9 }}
      animate={{ opacity: 1, scale: 1 }}
      className="flex flex-col items-center justify-center h-screen max-w-md mx-auto bg-surface-base text-content-main p-6 text-center"
    >
      <div className="w-24 h-24 bg-gradient-to-br from-emerald-400 to-sky-500 rounded-full flex items-center justify-center shadow-[0_0_40px_rgba(52,211,153,0.4)] mb-8">
        <CheckCircle2 size={48} className="text-content-main" />
      </div>
      <h1 className="text-3xl font-black mb-3">Session Complete!</h1>
      <p className="text-content-subtle mb-10 text-lg">
        You reviewed{" "}
        <span className="text-content-main font-bold">{cardsCount}</span> cards.
      </p>

      <div className="bg-surface-card border border-outline-subtle p-6 rounded-3xl w-full flex justify-between items-center mb-10 shadow-xl">
        <div className="flex items-center gap-4">
          <div className="p-3 bg-amber-500/20 text-amber-400 rounded-xl">
            <Award size={28} />
          </div>
          <div className="text-left">
            <p className="text-sm text-content-subtle font-bold uppercase tracking-wider">
              XP Earned
            </p>
            <p className="text-2xl font-black text-content-main">+{xpGained}</p>
          </div>
        </div>
        <Zap size={32} className="text-amber-500/50" />
      </div>

      <button
        onClick={() => navigate(`/decks/${deckId}`)}
        className="w-full bg-violet-600 hover:bg-violet-500 text-content-main font-bold py-4 px-6 rounded-2xl shadow-lg transition-all"
      >
        Back to Deck
      </button>
    </motion.div>
  );
}
