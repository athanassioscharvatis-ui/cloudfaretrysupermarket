import { createContext, createElement, useContext, useEffect, useState, type ReactNode } from 'react';

export type GreekVoiceStatus = 'checking' | 'ready' | 'missing' | 'unsupported';

export const APP_SPEECH_RESET_EVENT = 'supermarket-speech-reset';

interface AutoReadContextValue {
  enabled: boolean;
  active: boolean;
}

const AutoReadContext = createContext<AutoReadContextValue>({
  enabled: false,
  active: true,
});

export function AutoReadProvider({
  enabled,
  active = true,
  children,
}: {
  enabled: boolean;
  active?: boolean;
  children: ReactNode;
}) {
  return createElement(
    AutoReadContext.Provider,
    { value: { enabled, active } },
    children
  );
}

export function AutoReadScope({
  active,
  children,
}: {
  active: boolean;
  children: ReactNode;
}) {
  const parent = useContext(AutoReadContext);
  return createElement(
    AutoReadContext.Provider,
    { value: { enabled: parent.enabled, active: parent.active && active } },
    children
  );
}

export function useAutoRead(): AutoReadContextValue {
  return useContext(AutoReadContext);
}

export function isSpeechSupported(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    'SpeechSynthesisUtterance' in window
  );
}

export function findGreekVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  const greekVoices = voices.filter((voice) => {
    const lang = (voice.lang || '').toLowerCase().replace('_', '-');
    return lang === 'el' || lang.startsWith('el-');
  });
  if (greekVoices.length === 0) return null;

  const exactElGr = greekVoices.find((v) => v.lang.toLowerCase().replace('_', '-') === 'el-gr');
  if (exactElGr) return exactElGr;
  return greekVoices[0];
}

export function stopAllGreekSpeech(): void {
  if (isSpeechSupported()) {
    window.speechSynthesis.cancel();
  }
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(APP_SPEECH_RESET_EVENT, { detail: { sourceId: null } }));
  }
}

let lastAutoSpokenText = '';
let lastAutoSpokenAt = 0;

export function speakGreekText(
  text: string,
  options: {
    sourceId: string;
    isAuto?: boolean;
    onEnd: () => void;
    onError: (isRealFailure: boolean) => void;
  }
): boolean {
  if (!isSpeechSupported() || !text.trim()) return false;

  if (options.isAuto) {
    const now = Date.now();
    if (text === lastAutoSpokenText && now - lastAutoSpokenAt < 350) {
      return false;
    }
    lastAutoSpokenText = text;
    lastAutoSpokenAt = now;
  }

  const synth = window.speechSynthesis;
  const voices = typeof synth.getVoices === 'function' ? synth.getVoices() : [];
  const greekVoice = findGreekVoice(voices);

  window.dispatchEvent(
    new CustomEvent(APP_SPEECH_RESET_EVENT, { detail: { sourceId: options.sourceId } })
  );
  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = 'el-GR';
  if (greekVoice) {
    utterance.voice = greekVoice;
  }
  utterance.onend = options.onEnd;
  utterance.onerror = (event) => {
    const errCode = event && 'error' in event ? String(event.error) : '';
    const benign =
      errCode === 'canceled' ||
      errCode === 'interrupted' ||
      (options.isAuto && errCode === 'not-allowed');
    options.onError(!benign);
  };
  synth.speak(utterance);
  return true;
}

export function useGreekVoiceStatus(): {
  speechSupported: boolean;
  voiceStatus: GreekVoiceStatus;
} {
  const supported = isSpeechSupported();

  const [voiceStatus, setVoiceStatus] = useState<GreekVoiceStatus>(() => {
    if (!supported) return 'unsupported';
    const voices =
      typeof window.speechSynthesis.getVoices === 'function'
        ? window.speechSynthesis.getVoices()
        : [];
    if (voices.length === 0) return 'checking';
    return findGreekVoice(voices) ? 'ready' : 'missing';
  });

  useEffect(() => {
    if (!supported) {
      setVoiceStatus('unsupported');
      return;
    }

    const synth = window.speechSynthesis;
    const evaluate = (isFinalCheck: boolean) => {
      const voices = typeof synth.getVoices === 'function' ? synth.getVoices() : [];
      if (voices.length === 0) {
        if (isFinalCheck) {
          setVoiceStatus('missing');
        }
        return;
      }
      setVoiceStatus(findGreekVoice(voices) ? 'ready' : 'missing');
    };

    evaluate(false);

    const handleVoicesChanged = () => evaluate(true);
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', handleVoicesChanged);
    }

    const fallbackTimer = window.setTimeout(() => evaluate(true), 800);

    return () => {
      window.clearTimeout(fallbackTimer);
      if (typeof synth.removeEventListener === 'function') {
        synth.removeEventListener('voiceschanged', handleVoicesChanged);
      }
    };
  }, [supported]);

  return { speechSupported: supported, voiceStatus };
}
