export interface CardPracticeData {
  interval: number;
  repetition: number;
  easeFactor: number;
}

/**
 * SuperMemo-2 (SM-2) Algorithm implementation (used by Anki).
 * @param quality 0 (Again), 1 (Hard), 2 (Good), 3 (Easy)
 * @param card The current practice data for the card
 * @returns The new practice data for the card
 */
export function calculateSM2(
  quality: number,
  card: Partial<CardPracticeData>
): CardPracticeData {
  let { interval = 0, repetition = 0, easeFactor = 2.5 } = card;

  // Map our UI qualities (0=Again, 1=Hard, 2=Good, 3=Easy) to SM-2 qualities (0-5)
  // SM2 Qualities:
  // 0: Complete blackout
  // 1: Incorrect, but remembered the correct one
  // 2: Incorrect, but seemed easy to recall
  // 3: Correct response recalled with difficulty
  // 4: Correct response recalled with hesitation
  // 5: Perfect response
  
  let sm2Quality = 0;
  if (quality === 0) sm2Quality = 1; // Again
  else if (quality === 1) sm2Quality = 3; // Hard
  else if (quality === 2) sm2Quality = 4; // Good
  else if (quality === 3) sm2Quality = 5; // Easy

  if (sm2Quality < 3) {
    // User forgot the card
    repetition = 0;
    interval = 1; // 1 day
  } else {
    // User remembered the card
    if (repetition === 0) {
      interval = 1;
    } else if (repetition === 1) {
      interval = 6;
    } else {
      interval = Math.round(interval * easeFactor);
    }
    repetition++;
  }

  // Update ease factor
  easeFactor = easeFactor + (0.1 - (5 - sm2Quality) * (0.08 + (5 - sm2Quality) * 0.02));
  if (easeFactor < 1.3) {
    easeFactor = 1.3;
  }

  return {
    interval,
    repetition,
    easeFactor,
  };
}

/**
 * Returns the timestamp for the next review date based on the interval.
 */
export function getNextReviewDate(intervalDays: number): number {
  return Date.now() + intervalDays * 24 * 60 * 60 * 1000;
}

/**
 * Shuffles an array of cards randomly.
 */
export function shuffleCards<T>(cards: T[]): T[] {
  const shuffled = [...cards];
  for (let i = shuffled.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [shuffled[i], shuffled[j]] = [shuffled[j], shuffled[i]];
  }
  return shuffled;
}
