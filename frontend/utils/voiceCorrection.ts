/**
 * Processes a final voice transcript chunk and applies smart corrections.
 *
 * Returns { text, correctedBody } where:
 *   - text: the cleaned text to append (may be empty string if fully consumed)
 *   - correctedBody: if non-null, the entire body should be REPLACED with this value
 *     (used when a correction targets already-committed text)
 */

// Patterns that indicate the speaker is correcting themselves WITHIN the same utterance.
// e.g. "set alarm for 8 pm not 10 pm" → "set alarm for 10 pm"
const INLINE_NOT_PATTERN =
  /^(.*?)\s+(?:no,?\s+not|not)\s+(.+)$/i;

// "X, I mean Y" / "X I mean Y" / "X I meant Y"
const INLINE_I_MEAN_PATTERN =
  /^(.*?),?\s+i\s+mean[t]?\s+(.+)$/i;

// "X, actually Y" — keeps Y
const INLINE_ACTUALLY_PATTERN =
  /^(.*?),?\s+actually\s+(.+)$/i;

// Commands that operate on already-committed body text
const DELETE_COMMANDS = /^(delete\s+that|scratch\s+that|remove\s+that|undo\s+that|cancel\s+that)\.?$/i;

// "I mean X" / "I meant X" / "correction X" / "no wait X" / "actually X" — standalone correction
const STANDALONE_REPLACE_PATTERN =
  /^(?:i\s+mean[t]?|correction[:\s]|no\s+wait|scratch\s+that,?\s*i\s+mean)\s+(.+)$/i;

// "replace X with Y"
const REPLACE_WITH_PATTERN =
  /^replace\s+(.+?)\s+with\s+(.+)$/i;

// "change X to Y"
const CHANGE_TO_PATTERN =
  /^change\s+(.+?)\s+to\s+(.+)$/i;

function trimPunctuation(s: string): string {
  return s.replace(/[.,!?;:\s]+$/, '').trim();
}

/** Remove the last sentence/phrase from the committed body. */
function deleteLastPhrase(body: string): string {
  const trimmed = body.trimEnd();
  // Try to find last sentence boundary
  const sentenceEnd = Math.max(
    trimmed.lastIndexOf('. '),
    trimmed.lastIndexOf('? '),
    trimmed.lastIndexOf('! '),
    trimmed.lastIndexOf('\n'),
  );
  if (sentenceEnd > 0) {
    return trimmed.slice(0, sentenceEnd + 1).trimEnd();
  }
  // If no sentence boundary, clear everything
  return '';
}

/** Replace last occurrence of `target` in body (case-insensitive). */
function replaceLastOccurrence(body: string, target: string, replacement: string): string {
  const lower = body.toLowerCase();
  const idx = lower.lastIndexOf(target.toLowerCase());
  if (idx === -1) return body;
  return body.slice(0, idx) + replacement + body.slice(idx + target.length);
}

export function processVoiceChunk(
  rawTranscript: string,
  currentBody: string,
): { appendText: string; newBody: string | null } {
  const t = rawTranscript.trim();
  if (!t) return { appendText: '', newBody: null };

  // 1. "delete that" / "scratch that" alone — delete last phrase from committed body
  if (DELETE_COMMANDS.test(t)) {
    return { appendText: '', newBody: deleteLastPhrase(currentBody) };
  }

  // 2. "replace X with Y" — find X in body and replace with Y
  const replaceWithMatch = t.match(REPLACE_WITH_PATTERN);
  if (replaceWithMatch) {
    const target = replaceWithMatch[1].trim();
    const replacement = replaceWithMatch[2].trim();
    const newBody = replaceLastOccurrence(currentBody, target, replacement);
    return { appendText: '', newBody };
  }

  // 3. "change X to Y" — same as replace
  const changeToMatch = t.match(CHANGE_TO_PATTERN);
  if (changeToMatch) {
    const target = changeToMatch[1].trim();
    const replacement = changeToMatch[2].trim();
    const newBody = replaceLastOccurrence(currentBody, target, replacement);
    return { appendText: '', newBody };
  }

  // 4. Standalone "I mean X" / "I meant X" / "correction X" / "no wait X"
  // These mean: delete last phrase from body, append X instead
  const standaloneMatch = t.match(STANDALONE_REPLACE_PATTERN);
  if (standaloneMatch) {
    const correction = trimPunctuation(standaloneMatch[1]);
    const clearedBody = deleteLastPhrase(currentBody);
    return { appendText: correction, newBody: clearedBody };
  }

  // 5. Inline "X not Y" — speaker corrects themselves within one utterance
  // e.g. "set alarm for 8 pm not 10 pm" → append "set alarm for 10 pm"
  const inlineNotMatch = t.match(INLINE_NOT_PATTERN);
  if (inlineNotMatch) {
    const kept = trimPunctuation(inlineNotMatch[2]);
    // Check if the "X" part exists in the committed body — if so, replace it there
    const discarded = trimPunctuation(inlineNotMatch[1]);
    if (discarded && currentBody.toLowerCase().includes(discarded.toLowerCase())) {
      const newBody = replaceLastOccurrence(currentBody, discarded, kept);
      return { appendText: '', newBody };
    }
    // Otherwise just append the corrected part
    return { appendText: kept, newBody: null };
  }

  // 6. Inline "X I mean Y" / "X I meant Y"
  const inlineIMeanMatch = t.match(INLINE_I_MEAN_PATTERN);
  if (inlineIMeanMatch) {
    const kept = trimPunctuation(inlineIMeanMatch[2]);
    const discarded = trimPunctuation(inlineIMeanMatch[1]);
    if (discarded && currentBody.toLowerCase().includes(discarded.toLowerCase())) {
      const newBody = replaceLastOccurrence(currentBody, discarded, kept);
      return { appendText: '', newBody };
    }
    return { appendText: kept, newBody: null };
  }

  // 7. Inline "X actually Y"
  const inlineActuallyMatch = t.match(INLINE_ACTUALLY_PATTERN);
  if (inlineActuallyMatch) {
    const kept = trimPunctuation(inlineActuallyMatch[2]);
    const discarded = trimPunctuation(inlineActuallyMatch[1]);
    if (discarded && currentBody.toLowerCase().includes(discarded.toLowerCase())) {
      const newBody = replaceLastOccurrence(currentBody, discarded, kept);
      return { appendText: '', newBody };
    }
    return { appendText: kept, newBody: null };
  }

  // No correction detected — pass through as-is
  return { appendText: t, newBody: null };
}
