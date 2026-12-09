import { useEffect, useId, useRef, useState } from 'react';
import {
  APP_SPEECH_RESET_EVENT,
  isSpeechSupported,
  speakGreekText,
  stopAllGreekSpeech,
  useAutoRead,
} from '../utils/greekSpeech';

interface SpeakButtonProps {
  text: string;
  label?: string;
  className?: string;
  autoRead?: boolean;
}

export function SpeakButton({
  text,
  label,
  className = '',
  autoRead = true,
}: SpeakButtonProps) {
  const [speaking, setSpeaking] = useState(false);
  const isSpeakingRef = useRef(false);
  const sourceId = useId();
  const supported = isSpeechSupported();
  const { enabled: autoReadGlobal, active: scopeActive } = useAutoRead();
  const shouldAutoRead =
    supported && autoReadGlobal && scopeActive && autoRead && Boolean(text.trim());

  useEffect(() => {
    const handleReset = (event: Event) => {
      const detail = (event as CustomEvent<{ sourceId?: string | null }>).detail;
      if (detail?.sourceId !== sourceId) {
        isSpeakingRef.current = false;
        setSpeaking(false);
      }
    };
    window.addEventListener(APP_SPEECH_RESET_EVENT, handleReset);
    return () => {
      window.removeEventListener(APP_SPEECH_RESET_EVENT, handleReset);
    };
  }, [sourceId]);

  useEffect(() => {
    if (!shouldAutoRead) {
      if (isSpeakingRef.current) {
        stopAllGreekSpeech();
        isSpeakingRef.current = false;
        setSpeaking(false);
      }
      return () => {
        if (isSpeakingRef.current) {
          stopAllGreekSpeech();
          isSpeakingRef.current = false;
        }
      };
    }

    isSpeakingRef.current = true;
    setSpeaking(true);
    const started = speakGreekText(text, {
      sourceId,
      isAuto: true,
      onEnd: () => {
        isSpeakingRef.current = false;
        setSpeaking(false);
      },
      onError: (isRealFailure) => {
        isSpeakingRef.current = false;
        setSpeaking(false);
        if (isRealFailure) {
          window.dispatchEvent(new CustomEvent('supermarket-speech-failed'));
        }
      },
    });
    if (!started) {
      isSpeakingRef.current = false;
      setSpeaking(false);
    }

    return () => {
      if (isSpeakingRef.current) {
        stopAllGreekSpeech();
        isSpeakingRef.current = false;
      }
    };
  }, [shouldAutoRead, text, sourceId]);

  if (!supported || !text.trim()) return null;

  const handleToggle = () => {
    if (speaking) {
      stopAllGreekSpeech();
      isSpeakingRef.current = false;
      setSpeaking(false);
      return;
    }
    isSpeakingRef.current = true;
    setSpeaking(true);
    const started = speakGreekText(text, {
      sourceId,
      isAuto: false,
      onEnd: () => {
        isSpeakingRef.current = false;
        setSpeaking(false);
      },
      onError: (isRealFailure) => {
        isSpeakingRef.current = false;
        setSpeaking(false);
        if (isRealFailure) {
          window.dispatchEvent(new CustomEvent('supermarket-speech-failed'));
        }
      },
    });
    if (!started) {
      isSpeakingRef.current = false;
      setSpeaking(false);
    }
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={speaking ? 'Σταμάτησε την εκφώνηση μηνύματος' : 'Άκουσε το μήνυμα'}
      title={speaking ? 'Σταμάτησε' : 'Άκουσε το μήνυμα'}
      className={`inline-flex min-h-[2.25rem] shrink-0 items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1 text-[0.84rem] font-black transition ${
        speaking
          ? 'border-[var(--brand)] bg-[var(--brand)] text-white'
          : 'border-[var(--line)] bg-white text-[var(--ink)] hover:bg-[#eef1f8]'
      } ${className}`}
    >
      <span aria-hidden="true">{speaking ? '■' : '🔊'}</span>
      {label && <span>{speaking ? 'Σταμάτησε' : label}</span>}
    </button>
  );
}
