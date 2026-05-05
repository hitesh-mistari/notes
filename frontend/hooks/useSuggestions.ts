const SUGGESTIONS: Record<string, string[]> = {
  // Sentence starters (triggered after punctuation)
  '.': ['Next, I want to ', 'I also felt ', 'Looking back, ', 'Tomorrow, I plan to ', 'On another note, ', 'The most interesting part was '],
  "!": ["It was so ", "I couldn't believe ", "What a ", "I am definitely "],
  '?': ['Maybe I should ', 'I wonder if ', 'Next time, ', 'Thinking about it, '],

  // Phrase continuations
  'today was a': ['wonderful day', 'productive day', 'challenging day', 'quiet day'],
  'i feel': ['grateful today', 'hopeful', 'tired but good', 'energized'],
  'i am': ['thankful for', 'excited about', 'learning to', 'thinking about'],
  'the weather': ['was beautiful today', 'was gloomy', 'made me feel alive'],
  'i want to': ['remember this moment', 'be better tomorrow', 'focus more', 'do more'],
  'today i': ['accomplished something new', 'met someone interesting', 'felt at peace'],
  'i love': ['how simple life can be', 'these quiet moments', 'my family'],
  'it was': ['a beautiful morning', 'an unexpected surprise', 'worth it'],
  'feeling': ['grateful for small things', 'hopeful about the future', 'calm and collected'],
  'the best part': ['of today was', 'of this week was', 'about this is'],
};

export function getSuggestion(text: string): string | null {
  if (!text) return null;
  
  const trimmed = text.trimEnd();
  const lower = trimmed.toLowerCase();
  
  // 1. Check for sentence endings first (suggesting the "Next Sentence")
  const lastChar = trimmed.slice(-1);
  if (['.', '!', '?'].includes(lastChar)) {
    const options = SUGGESTIONS[lastChar];
    return options[Math.floor(Math.random() * options.length)];
  }

  // 2. Check for phrase continuations
  // We check from longest keys to shortest to get the best match
  const keys = Object.keys(SUGGESTIONS).filter(k => k.length > 1).sort((a, b) => b.length - a.length);
  
  for (const key of keys) {
    if (lower.endsWith(key)) {
      const options = SUGGESTIONS[key];
      // Filter out options the user might have already typed in this sentence
      const availableOptions = options.filter(opt => !lower.includes(opt));
      const finalOptions = availableOptions.length > 0 ? availableOptions : options;
      
      return finalOptions[Math.floor(Math.random() * finalOptions.length)];
    }
  }
  
  return null;
}
