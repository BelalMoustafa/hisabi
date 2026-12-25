import { useCallback, useRef, useState } from 'react';
import type { Lang } from '../types';

type SpeechCtor = new () => SpeechRecognition;

function getSpeechRecognition(): SpeechCtor | null {
  const w = window as Window & {
    SpeechRecognition?: SpeechCtor;
    webkitSpeechRecognition?: SpeechCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

export function useSpeech(lang: Lang) {
  const [listening, setListening] = useState(false);
  const [supported] = useState(() => !!getSpeechRecognition());
  const [transcript, setTranscript] = useState('');
  const recRef = useRef<SpeechRecognition | null>(null);

  const start = useCallback(
    (onResult: (text: string) => void) => {
      const Ctor = getSpeechRecognition();
      if (!Ctor) return;
      const rec = new Ctor();
      rec.lang = lang === 'ar' ? 'ar-EG' : 'en-US';
      rec.interimResults = false;
      rec.maxAlternatives = 1;
      rec.onresult = (e: SpeechRecognitionEvent) => {
        const text = e.results[0]?.[0]?.transcript ?? '';
        setTranscript(text);
        onResult(text);
      };
      rec.onend = () => setListening(false);
      rec.onerror = () => setListening(false);
      recRef.current = rec;
      setListening(true);
      rec.start();
    },
    [lang]
  );

  const stop = useCallback(() => {
    recRef.current?.stop();
    setListening(false);
  }, []);

  return { listening, supported, transcript, start, stop };
}