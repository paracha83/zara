import { useEffect, useState } from 'react';

interface KaraokeTextProps {
  text: string;
  isPlaying: boolean;
  className?: string;
}

export function KaraokeText({
  text,
  isPlaying,
  className = '',
}: KaraokeTextProps) {
  const words = text.split(' ').filter(Boolean);
  const [revealedCount, setRevealedCount] = useState(isPlaying ? 1 : words.length);

  useEffect(() => {
    if (!isPlaying) {
      setRevealedCount(words.length);
      return;
    }
    setRevealedCount(1);
    const interval = window.setInterval(() => {
      setRevealedCount((prev) => {
        if (prev >= words.length) {
          window.clearInterval(interval);
          return prev;
        }
        return prev + 1;
      });
    }, 240);
    return () => window.clearInterval(interval);
  }, [text, isPlaying, words.length]);

  return (
    <span className={className}>
      {words.map((word, idx) => (
        <span
          key={`${word}-${idx}`}
          className={`transition-colors duration-150 ${
            idx < revealedCount ? 'text-on-surface' : 'text-on-surface-variant'
          }`}
        >
          {word}
          {idx < words.length - 1 ? ' ' : ''}
        </span>
      ))}
    </span>
  );
}
