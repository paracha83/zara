import { useEffect } from 'react';
import { ambientMusic } from '../../features/voice/audioClient';
import { useVoxaStore } from '../../store/voxaStore';

export function MusicToggle() {
  const musicOn = useVoxaStore((s) => s.profile.music_on);
  const toggleMusic = useVoxaStore((s) => s.toggleMusic);

  useEffect(() => {
    ambientMusic.setEnabled(musicOn);
  }, [musicOn]);

  return (
    <button
      type="button"
      onClick={toggleMusic}
      aria-pressed={musicOn}
      className="inline-flex items-center gap-gutter-xs font-label text-label-md text-on-surface-variant hover:text-primary uppercase transition-colors duration-state-change"
    >
      <span className="material-symbols-outlined text-title-md" aria-hidden="true">
        {musicOn ? 'music_note' : 'music_off'}
      </span>
      {musicOn ? 'Music on' : 'Music off'}
    </button>
  );
}
