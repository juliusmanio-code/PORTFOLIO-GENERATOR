/**
 * Scramble a word based on difficulty.
 */
export function scrambleWord(word: string, difficulty: 'easy' | 'medium' | 'hard' | 'extreme'): string {
  const clean = word.trim().toUpperCase();
  if (clean.length <= 1) return clean;

  const shuffleArray = (arr: any[]): any[] => {
    const res = [...arr];
    for (let i = res.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [res[i], res[j]] = [res[j], res[i]];
    }
    return res;
  };

  // Helper to ensure we don't accidentally return the original word if possible
  const shuffleAndVerify = (chars: string[], original: string): string => {
    let result = shuffleArray(chars).join('');
    let limit = 10;
    while (result === original && limit > 0) {
      result = shuffleArray(chars).join('');
      limit--;
    }
    return result;
  };

  switch (difficulty) {
    case 'easy': {
      // Keep first and last letter fixed, scramble only the middle letters
      if (clean.length <= 3) {
        // Just reverse middle or swap
        return clean.length === 3 ? clean[0] + clean[2] + clean[1] : clean.split('').reverse().join('');
      }
      const first = clean[0];
      const last = clean[clean.length - 1];
      const middle = clean.substring(1, clean.length - 1).split('');
      const scrambledMiddle = shuffleAndVerify(middle, clean.substring(1, clean.length - 1));
      return first + scrambledMiddle + last;
    }

    case 'medium': {
      // Scramble all letters, but verify it doesn't match original
      return shuffleAndVerify(clean.split(''), clean);
    }

    case 'hard': {
      // Completely scramble all letters aggressively. Plus, split the word and reverse sections to make it extra disorienting
      const shuffled = shuffleAndVerify(clean.split(''), clean);
      if (shuffled.length > 5) {
        const half = Math.floor(shuffled.length / 2);
        return shuffled.substring(half) + shuffled.substring(0, half);
      }
      return shuffled;
    }

    case 'extreme': {
      // High-entropy complete scramble, then reverse the entire output, or interleave characters.
      let shuffled = shuffleAndVerify(clean.split(''), clean);
      shuffled = shuffled.split('').reverse().join('');
      // Alternate uppercase/lowercase styling can be done on the frontend.
      return shuffled;
    }

    default:
      return shuffleAndVerify(clean.split(''), clean);
  }
}
