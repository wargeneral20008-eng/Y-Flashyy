import { createContext, useContext, ReactNode } from 'react';
import { usePlatformStorage } from '../hooks/usePlatformStorage';
import { Deck, Flashcard } from '../types';
import { calculateSM2, getNextReviewDate } from '../lib/Algorithm';

export interface CardData {
  front: string;
  back: string;
}

interface FlashcardContextType {
  decks: Deck[];
  addDeck: (title: string, description?: string, initialCards?: CardData[]) => string;
  deleteDeck: (id: string) => void;
  addCard: (deckId: string, front: string, back: string) => void;
  addMultipleCards: (deckId: string, cards: CardData[]) => void;
  updateCard: (deckId: string, cardId: string, front: string, back: string) => void;
  deleteCard: (deckId: string, cardId: string) => void;
  toggleFavorite: (deckId: string, cardId: string) => void;
  recordCardReview: (deckId: string, cardId: string, quality: number) => void;
  revertCardState: (deckId: string, cardId: string, previousState: Partial<Flashcard>) => void;
  isLoaded: boolean;
}

const FlashcardContext = createContext<FlashcardContextType | undefined>(undefined);

export function FlashcardProvider({ children }: { children: ReactNode }) {
  const [decks, setDecks, isLoaded] = usePlatformStorage<Deck[]>('flashy_decks', []);

  const addDeck = (title: string, description?: string, initialCards?: CardData[]) => {
    const id = Math.random().toString(36).substring(7);
    const newDeck: Deck = {
      id,
      title,
      description,
      cards: initialCards ? initialCards.map(c => ({
        id: Math.random().toString(36).substring(7),
        front: c.front,
        back: c.back,
      })) : [],
      createdAt: Date.now(),
    };
    setDecks(prevDecks => [...prevDecks, newDeck]);
    return id;
  };

  const deleteDeck = (id: string) => {
    setDecks(prevDecks => prevDecks.filter((d) => d.id !== id));
  };

  const addCard = (deckId: string, front: string, back: string) => {
    setDecks((prevDecks) => prevDecks.map(deck => {
      if (deck.id === deckId) {
        return {
          ...deck,
          cards: [...deck.cards, {
            id: Math.random().toString(36).substring(7),
            front,
            back,
          }]
        };
      }
      return deck;
    }));
  };

  const addMultipleCards = (deckId: string, cards: CardData[]) => {
    setDecks((prevDecks) => prevDecks.map(deck => {
      if (deck.id === deckId) {
        const newCards = cards.map(c => ({
          id: Math.random().toString(36).substring(7),
          front: c.front,
          back: c.back,
        }));
        return {
          ...deck,
          cards: [...deck.cards, ...newCards]
        };
      }
      return deck;
    }));
  };

  const updateCard = (deckId: string, cardId: string, front: string, back: string) => {
    setDecks(prevDecks => prevDecks.map(deck => {
      if (deck.id === deckId) {
        return {
          ...deck,
          cards: deck.cards.map(c => c.id === cardId ? { ...c, front, back } : c)
        };
      }
      return deck;
    }));
  };

  const toggleFavorite = (deckId: string, cardId: string) => {
    setDecks(prevDecks => prevDecks.map(deck => {
      if (deck.id === deckId) {
        return {
          ...deck,
          cards: deck.cards.map(c => c.id === cardId ? { ...c, isFavorite: !c.isFavorite } : c)
        };
      }
      return deck;
    }));
  };

  const deleteCard = (deckId: string, cardId: string) => {
    setDecks(prevDecks => prevDecks.map(deck => {
      if (deck.id === deckId) {
        return { ...deck, cards: deck.cards.filter(c => c.id !== cardId) };
      }
      return deck;
    }));
  };

  const recordCardReview = (deckId: string, cardId: string, quality: number) => {
    setDecks(prevDecks => prevDecks.map(deck => {
      if (deck.id !== deckId) return deck;
      return {
        ...deck,
        cards: deck.cards.map(c => {
          if (c.id !== cardId) return c;
          
          const result = calculateSM2(quality, c);
          const nextReview = getNextReviewDate(result.interval);
          
          return {
            ...c,
            ...result,
            lastReviewed: Date.now(),
            nextReview
          };
        })
      };
    }));
  };

  const revertCardState = (deckId: string, cardId: string, previousState: Partial<Flashcard>) => {
    setDecks(prevDecks => prevDecks.map(deck => {
      if (deck.id !== deckId) return deck;
      return {
        ...deck,
        cards: deck.cards.map(c => {
          if (c.id !== cardId) return c;
          return {
            ...c,
            ...previousState
          };
        })
      };
    }));
  };

  return (
    <FlashcardContext.Provider value={{ decks, addDeck, deleteDeck, addCard, addMultipleCards, updateCard, deleteCard, toggleFavorite, recordCardReview, revertCardState, isLoaded }}>
      {children}
    </FlashcardContext.Provider>
  );
}

export function useFlashcards() {
  const context = useContext(FlashcardContext);
  if (context === undefined) {
    throw new Error('useFlashcards must be used within a FlashcardProvider');
  }
  return context;
}

