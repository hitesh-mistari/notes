import { useState, useRef, useCallback, useEffect } from 'react';
import { Platform } from 'react-native';
import { processVoiceChunk } from '../utils/voiceCorrection';
import { 
  ExpoSpeechRecognitionModule, 
  useSpeechRecognitionEvent
} from 'expo-speech-recognition';

type VoiceCallbacks = {
  onAppend: (text: string) => void;
  onReplaceBody: (newBody: string) => void;
  getBody: () => string;
};

export function useVoiceRecognition(callbacks: VoiceCallbacks) {
  const [listening, setListening] = useState(false);
  const [partial, setPartial] = useState('');
  const [error, setError] = useState<string | null>(null);

  const callbacksRef = useRef(callbacks);
  const webRecogRef = useRef<any>(null);

  useEffect(() => { callbacksRef.current = callbacks; });

  // Native Listeners (only active on iOS/Android)
  useSpeechRecognitionEvent('start', () => {
    if (Platform.OS !== 'web') setListening(true);
  });

  useSpeechRecognitionEvent('result', (event: any) => {
    if (Platform.OS === 'web') return;
    
    // In continuous mode, results may be delivered segment by segment.
    // event.isFinal indicates if the current segment (results[0]) is finalized.
    if (event.isFinal) {
      const transcript = event.results[0]?.transcript || '';
      if (transcript.trim()) {
        try {
          const currentBody = callbacksRef.current.getBody();
          const { appendText, newBody } = processVoiceChunk(transcript, currentBody);
          if (newBody !== null) {
            callbacksRef.current.onReplaceBody(newBody);
            if (appendText) {
              // Delay slightly to ensure onReplaceBody state is settled.
              setTimeout(() => callbacksRef.current.onAppend(appendText), 0);
            }
          } else if (appendText) {
            callbacksRef.current.onAppend(appendText);
          }
        } catch (e) {
          console.warn('Voice correction failed, falling back to raw transcript', e);
          callbacksRef.current.onAppend(transcript);
        }
      }
      setPartial('');
    } else {
      // Show interim results
      setPartial(event.results[0]?.transcript || '');
    }
  });

  useSpeechRecognitionEvent('nomatch', () => {
    if (Platform.OS === 'web') return;
    setPartial('Try speaking again...');
    setTimeout(() => setPartial(''), 1500);
  });

  useSpeechRecognitionEvent('error', (event: any) => {
    if (Platform.OS === 'web') return;
    setListening(false);
    setPartial('');
    
    if (event.error === 'aborted' || event.error === 'no-speech') return;
    
    let msg = event.message || event.error;
    if (event.error === 'network') msg = 'Network connection lost. Speech recognition requires internet.';
    if (event.error === 'not-allowed') msg = 'Microphone permission denied.';
    
    setError(`Mic error: ${msg}`);
  });

  useSpeechRecognitionEvent('end', () => {
    if (Platform.OS === 'web') return;
    setListening(false);
    setPartial('');
  });

  const start = useCallback(async () => {
    setError(null);
    setPartial('');

    if (Platform.OS === 'web') {
      try {
        const SpeechRecognition = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
        if (!SpeechRecognition) {
          setError('Browser not supported. Try Chrome/Edge.');
          return;
        }

        setListening(true);
        setPartial('Starting...');

        const r = new SpeechRecognition();
        r.continuous = true;
        r.interimResults = true;
        r.lang = 'en-US';

        r.onstart = () => {
          setListening(true);
          setPartial('Listening...');
        };

        r.onresult = (event: any) => {
          let finalTranscript = '';
          let interimTranscript = '';
          for (let i = event.resultIndex; i < event.results.length; ++i) {
            if (event.results[i].isFinal) {
              finalTranscript += event.results[i][0].transcript;
            } else {
              interimTranscript += event.results[i][0].transcript;
            }
          }
          
          if (finalTranscript) {
            const currentBody = callbacksRef.current.getBody();
            const { appendText, newBody } = processVoiceChunk(finalTranscript, currentBody);
            if (newBody !== null) {
              callbacksRef.current.onReplaceBody(newBody);
              if (appendText) callbacksRef.current.onAppend(appendText);
            } else if (appendText) {
              callbacksRef.current.onAppend(appendText);
            }
          }
          setPartial(interimTranscript);
        };

        r.onerror = (e: any) => {
          setListening(false);
          setPartial('');
          if (e.error === 'network') {
            setError('Network Error: Your firewall/network is blocking the speech server.');
          } else if (e.error === 'not-allowed') {
            setError('Permission Denied: Please allow microphone access in your browser.');
          } else {
            setError(`Mic Error: ${e.error}`);
          }
        };

        r.onend = () => {
          setListening(false);
          setPartial('');
        };

        r.start();
        webRecogRef.current = r;
      } catch (err: any) {
        setError(`Error: ${err.message}`);
        setListening(false);
      }
    } else {
      // Native Platform Start
      try {
        const perms = await ExpoSpeechRecognitionModule.requestPermissionsAsync();
        if (!perms.granted) {
          setError('Microphone permission not granted.');
          return;
        }
        
        // Start listening
        setListening(true);
        setPartial('Listening...');
        
        ExpoSpeechRecognitionModule.start({
          lang: 'en-US',
          interimResults: true,
          continuous: true,
          addsPunctuation: true,
          androidIntentOptions: {
            EXTRA_LANGUAGE_MODEL: "free_form",
            EXTRA_MASK_OFFENSIVE_WORDS: false,
          }
        });
      } catch (err: any) {
        setError(err.message || 'Failed to start speech recognition');
        setListening(false);
      }
    }
  }, []);

  const stop = useCallback(() => {
    if (Platform.OS === 'web') {
      if (webRecogRef.current) {
        webRecogRef.current.stop();
        webRecogRef.current = null;
      }
    } else {
      ExpoSpeechRecognitionModule.stop();
    }
    setListening(false);
    setPartial('');
  }, []);

  const clearError = useCallback(() => setError(null), []);

  return { listening, partial, error, start, stop, clearError };
}
