import { useEffect, useState } from 'react';

interface SpeakButtonProps {
  text: string;
  label?: string;
  className?: string;
}

export function SpeakButton({ text, label, className = '' }: SpeakButtonProps) {
  const [speaking, setSpeaking] = useState(false);

  const supported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    'SpeechSynthesisUtterance' in window;

  useEffect(() => {
    setSpeaking(false);
    return () => {
      if (supported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [text, supported]);

  if (!supported || !text.trim()) return null;

  const handleToggle = () => {
    if (speaking) {
      window.speechSynthesis.cancel();
      setSpeaking(false);
      return;
    }
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'el-GR';
    utterance.onend = () => setSpeaking(false);
    utterance.onerror = () => setSpeaking(false);
    setSpeaking(true);
    window.speechSynthesis.speak(utterance);
  };

  return (
    <button
      type="button"
      onClick={handleToggle}
      aria-label={speaking ? 'Σταμάτησε την εκφώνηση μηνύματος' : 'Άκουσε το μήνυμα'}
      title={speaking ? 'Σταμάτησε' : 'Άκουσε το μήνυμα'}
      className={`inline-flex min-h-[36px] shrink-0 items-center justify-center gap-1.5 rounded-lg border px-2.5 py-1 text-[0.84rem] font-black transition ${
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
