import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { getCharacterImage } from '../../assets/images';
import { getVoicesForGender } from '../../features/characters/voiceCatalog';
import { playVoiceClip } from '../../features/voice/audioClient';
import { useVoxaStore } from '../../store/voxaStore';
import type { CharacterGender, LanguageStyle } from '../../types/database';
import { BracketButton } from '../ui/BracketButton';

const EMOTION_TAGS = ['khushi', 'hamdardi', 'josh', 'udaasi', 'hairat'];

export function CharacterManager() {
  const navigate = useNavigate();
  const characters = useVoxaStore((s) => s.characters);
  const profile = useVoxaStore((s) => s.profile);

  const createCharacter = useVoxaStore((s) => s.createCharacter);
  const updateCharacter = useVoxaStore((s) => s.updateCharacter);
  const deleteCharacter = useVoxaStore((s) => s.deleteCharacter);
  const duplicateCharacter = useVoxaStore((s) => s.duplicateCharacter);
  const setActiveCharacter = useVoxaStore((s) => s.setActiveCharacter);
  const applyToAll = useVoxaStore((s) => s.applyToAll);
  const showToast = useVoxaStore((s) => s.showToast);

  const initialSelected =
    characters.find((c) => c.id === profile.active_character_id) || characters[0];
  const [selectedId, setSelectedId] = useState(initialSelected.id);

  const selected =
    characters.find((c) => c.id === selectedId) || characters[0];

  const [applyAllEnabled, setApplyAllEnabled] = useState(false);
  const [overrideGenderAndVoice, setOverrideGenderAndVoice] = useState(true);
  const [confirmApplyOpen, setConfirmApplyOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [previewing, setPreviewing] = useState(false);

  const isSystem = selected.is_system;
  const availableVoices = getVoicesForGender(selected.gender);

  const handleFieldUpdate = (patch: Parameters<typeof updateCharacter>[1]) => {
    if (isSystem) return;
    updateCharacter(selected.id, patch);
  };

  const handleGenderChange = (gender: CharacterGender) => {
    if (isSystem) return;
    const valid = getVoicesForGender(gender);
    updateCharacter(selected.id, {
      gender,
      voice_name: valid.includes(selected.voice_name) ? selected.voice_name : valid[0],
    });
  };

  const handleToggleEmotion = (tag: string) => {
    if (isSystem) return;
    const has = selected.emotions.includes(tag);
    const next = has
      ? selected.emotions.filter((e) => e !== tag)
      : [...selected.emotions, tag];
    updateCharacter(selected.id, { emotions: next });
  };

  const handleNewCharacter = () => {
    const created = createCharacter({
      name: 'Aria',
      gender: 'female',
      voice_name: 'Leda',
      vibe: 'Caring',
      personality: 'Warm, articulate companion ready for voice brainstorming.',
    });
    setSelectedId(created.id);
    showToast(`Created ${created.name}`, 'success');
  };

  const handleDuplicate = () => {
    const copy = duplicateCharacter(selected.id);
    if (copy) {
      setSelectedId(copy.id);
      showToast(`Created editable copy: ${copy.name}`, 'success');
    }
  };

  const handlePreviewVoice = async () => {
    setPreviewing(true);
    const res = await playVoiceClip({
      text: `Assalam-o-Alaikum, main ${selected.name} hoon.`,
      voiceName: selected.voice_name,
      style: selected.vibe,
    });
    setPreviewing(false);
    if (!res.usedServerTts && res.error) {
      showToast(res.error, 'error');
    }
  };

  const handleSave = () => {
    if (applyAllEnabled) {
      setConfirmApplyOpen(true);
      return;
    }
    showToast(`Saved ${selected.name}`, 'success');
  };

  const handleConfirmApplyToAll = () => {
    const count = applyToAll(selected.id, overrideGenderAndVoice);
    setConfirmApplyOpen(false);
    showToast(`Applied settings to ${count} characters`, 'success');
  };

  const handleConfirmDelete = () => {
    const ok = deleteCharacter(selected.id);
    setConfirmDeleteOpen(false);
    if (!ok) {
      showToast('You must keep at least one custom character.', 'error');
      return;
    }
    const next = useVoxaStore.getState().characters[0];
    if (next) setSelectedId(next.id);
    showToast('Character deleted', 'info');
  };

  return (
    <div className="relative min-h-screen overflow-y-auto bg-surface text-on-surface flex flex-col justify-between">
      <header className="w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl pt-gutter-lg pb-gutter-md border-b border-outline-variant flex items-center justify-between">
        <div className="flex items-center gap-gutter-sm">
          <span className="w-3 h-3 rounded-full bg-accent-character" aria-hidden="true" />
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase tracking-wider">
            Character Manager
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate('/app')}
          aria-label="Close character manager"
          className="w-10 h-10 border border-outline-variant bg-surface-container flex items-center justify-center text-on-surface-variant hover:border-accent-character hover:text-accent-character"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            close
          </span>
        </button>
      </header>

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl">
        {/* Left: Character Roster */}
        <aside className="lg:col-span-4 flex flex-col gap-gutter-md">
          {characters.map((c) => {
            const isSelected = c.id === selected.id;
            const isActive = c.id === profile.active_character_id || c.is_active;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setSelectedId(c.id)}
                className={`p-gutter-md rounded-sm flex items-center gap-gutter-md text-left border transition-colors ${
                  isSelected
                    ? 'bg-surface-container border-accent-character'
                    : 'bg-surface-container-low border-outline-variant hover:border-accent-character/60'
                }`}
              >
                <img
                  src={getCharacterImage(c.look_id, c.name)}
                  alt={c.name}
                  className="w-14 h-16 object-cover object-top rounded-sm mix-blend-lighten shrink-0"
                />
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <h3 className="font-title text-title-lg text-on-surface truncate">
                      {c.name}
                    </h3>
                    {c.is_system && (
                      <span className="font-label text-label-sm text-on-surface-variant border border-outline-variant px-1.5 uppercase">
                        System
                      </span>
                    )}
                  </div>
                  <p
                    className={`font-label text-label-sm uppercase ${
                      isActive ? 'text-accent-character' : 'text-on-surface-variant'
                    }`}
                  >
                    {isActive ? 'Active' : c.vibe} · {c.voice_name}
                  </p>
                </div>
              </button>
            );
          })}

          <button
            type="button"
            onClick={handleNewCharacter}
            className="border border-dashed border-accent-character/70 bg-surface-container-low p-gutter-md flex items-center justify-center gap-gutter-xs text-accent-character font-label text-label-md uppercase hover:bg-surface-container"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              add
            </span>
            + New character
          </button>
        </aside>

        {/* Right: Edit Form */}
        <section className="lg:col-span-8 bg-surface-container-low border border-outline-variant p-gutter-lg rounded-sm flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b border-outline-variant pb-gutter-sm">
            <div>
              <span className="font-label text-label-sm text-accent-character uppercase">
                {isSystem ? 'Read-Only System Preset' : 'Custom Character'}
              </span>
              {isSystem && (
                <p className="font-body text-body-md text-on-surface-variant">
                  Duplicate this preset to customize its voice, personality, or speed.
                </p>
              )}
            </div>
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => {
                  setActiveCharacter(selected.id);
                  showToast(`${selected.name} is now active`, 'success');
                }}
                className="px-gutter-md py-gutter-xs border border-primary text-primary font-label text-label-sm uppercase hover:bg-primary hover:text-on-primary"
              >
                {selected.id === profile.active_character_id ? 'Active' : 'Set Active'}
              </button>
              {isSystem && (
                <button
                  type="button"
                  onClick={handleDuplicate}
                  className="px-gutter-md py-gutter-xs bg-accent-character text-on-error font-label text-label-sm uppercase"
                >
                  Duplicate to Edit
                </button>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="char-name" className="font-label text-label-sm text-accent-character uppercase">
                Name
              </label>
              <input
                id="char-name"
                type="text"
                disabled={isSystem}
                value={selected.name}
                onChange={(e) => handleFieldUpdate({ name: e.target.value })}
                className="bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm font-title text-title-md text-on-surface focus:border-accent-character focus:outline-none disabled:opacity-60"
              />
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <span className="font-label text-label-sm text-accent-character uppercase">
                Gender
              </span>
              <div className="grid grid-cols-2 border border-outline-variant bg-surface-container p-1">
                {(['male', 'female'] as const).map((g) => (
                  <button
                    key={g}
                    type="button"
                    disabled={isSystem}
                    onClick={() => handleGenderChange(g)}
                    className={`py-1 font-label text-label-sm uppercase transition-colors ${
                      selected.gender === g
                        ? 'bg-accent-character text-on-error'
                        : 'text-on-surface-variant hover:text-on-surface'
                    } disabled:opacity-60`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="char-voice" className="font-label text-label-sm text-accent-character uppercase">
                Voice ({selected.gender})
              </label>
              <div className="flex items-center gap-gutter-xs">
                <select
                  id="char-voice"
                  disabled={isSystem}
                  value={selected.voice_name}
                  onChange={(e) => handleFieldUpdate({ voice_name: e.target.value })}
                  className="flex-1 bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-accent-character focus:outline-none disabled:opacity-60"
                >
                  {availableVoices.map((v) => (
                    <option key={v} value={v}>
                      {v}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => void handlePreviewVoice()}
                  aria-label="Preview voice"
                  className="px-gutter-md py-gutter-sm border border-accent-character text-accent-character hover:bg-accent-character hover:text-on-error"
                >
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    {previewing ? 'graphic_eq' : 'play_arrow'}
                  </span>
                </button>
              </div>
            </div>

            <div className="flex flex-col gap-gutter-xs">
              <label htmlFor="char-lang" className="font-label text-label-sm text-accent-character uppercase">
                Language Style
              </label>
              <select
                id="char-lang"
                disabled={isSystem}
                value={selected.language_style}
                onChange={(e) =>
                  handleFieldUpdate({ language_style: e.target.value as LanguageStyle })
                }
                className="bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-accent-character focus:outline-none disabled:opacity-60"
              >
                <option value="mix">Mix (Urdu / Hindi / English)</option>
                <option value="urdu">Urdu</option>
                <option value="hindi">Hindi</option>
                <option value="english">English</option>
              </select>
            </div>
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <label htmlFor="char-personality" className="font-label text-label-sm text-accent-character uppercase">
              Personality
            </label>
            <textarea
              id="char-personality"
              rows={2}
              disabled={isSystem}
              value={selected.personality}
              onChange={(e) => handleFieldUpdate({ personality: e.target.value })}
              className="bg-surface-container border border-outline-variant px-gutter-md py-gutter-sm font-body text-body-md text-on-surface focus:border-accent-character focus:outline-none disabled:opacity-60"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <div className="flex items-center justify-between">
              <label htmlFor="char-speed" className="font-label text-label-sm text-accent-character uppercase">
                Speaking Speed
              </label>
              <span className="font-label text-label-sm text-on-surface tabular-nums">
                {selected.speaking_speed.toFixed(2)}x
              </span>
            </div>
            <input
              id="char-speed"
              type="range"
              min="0.5"
              max="1.5"
              step="0.05"
              disabled={isSystem}
              value={selected.speaking_speed}
              onChange={(e) =>
                handleFieldUpdate({ speaking_speed: Number(e.target.value) })
              }
              className="w-full accent-accent-character"
            />
          </div>

          <div className="flex flex-col gap-gutter-xs">
            <span className="font-label text-label-sm text-accent-character uppercase">
              Emotions
            </span>
            <div className="flex flex-wrap items-center gap-gutter-xs">
              {EMOTION_TAGS.map((tag) => {
                const active = selected.emotions.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    disabled={isSystem}
                    onClick={() => handleToggleEmotion(tag)}
                    className={`px-gutter-md py-1 font-label text-label-sm uppercase border transition-colors ${
                      active
                        ? 'bg-accent-character text-on-error border-accent-character'
                        : 'bg-surface-container border-outline-variant text-on-surface-variant'
                    }`}
                  >
                    {tag}
                  </button>
                );
              })}
            </div>
          </div>
        </section>
      </main>

      {/* Sticky Bottom Bar */}
      <footer className="sticky bottom-0 z-20 w-full bg-surface-container border-t border-accent-character/60 px-gutter-md md:px-gutter-xl py-gutter-md">
        <div className="max-w-[1280px] mx-auto flex flex-col sm:flex-row items-start sm:items-center justify-between gap-gutter-md">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-gutter-sm">
              <button
                type="button"
                role="switch"
                aria-checked={applyAllEnabled}
                aria-label="Apply to all characters"
                onClick={() => setApplyAllEnabled((v) => !v)}
                className={`inline-flex items-center w-11 h-6 rounded-full p-0.5 transition-colors ${
                  applyAllEnabled
                    ? 'bg-accent-character justify-end'
                    : 'bg-surface-container-low border border-outline-variant justify-start'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full ${
                    applyAllEnabled ? 'bg-on-error' : 'bg-on-surface-variant'
                  }`}
                />
              </button>
              <span className="font-label text-label-md text-on-surface uppercase">
                APPLY TO ALL
              </span>
            </div>
            <label className="inline-flex items-center gap-gutter-xs font-body text-body-md text-on-surface-variant cursor-pointer">
              <input
                type="checkbox"
                checked={overrideGenderAndVoice}
                onChange={(e) => setOverrideGenderAndVoice(e.target.checked)}
                className="bg-surface border-outline-variant text-accent-character focus:ring-0"
              />
              Also override gender and voice for all characters
            </label>
          </div>
          <div className="flex items-center gap-gutter-sm">
            {!isSystem && (
              <button
                type="button"
                onClick={() => setConfirmDeleteOpen(true)}
                className="px-gutter-lg py-gutter-sm border border-error text-error font-label text-label-md uppercase hover:bg-error hover:text-on-error"
              >
                Delete
              </button>
            )}
            <button
              type="button"
              onClick={handleSave}
              className="px-gutter-xl py-gutter-sm bg-accent-character text-on-error font-label text-label-md uppercase hover:opacity-90"
            >
              Save
            </button>
          </div>
        </div>
      </footer>

      {/* Confirm Apply to All Modal */}
      {confirmApplyOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="apply-all-title"
          className="fixed inset-0 z-50 bg-surface/80 backdrop-blur-sm flex items-center justify-center p-gutter-md"
        >
          <div className="w-full max-w-md bg-surface-container-low border border-accent-character p-gutter-xl flex flex-col gap-gutter-md">
            <h2 id="apply-all-title" className="font-headline text-headline-md text-accent-character uppercase">
              Apply to all custom characters?
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              This will copy {selected.name}&apos;s language style, speed, and emotions
              {overrideGenderAndVoice ? ' (including gender & voice)' : ''} to all your custom
              characters. System presets stay protected.
            </p>
            <div className="flex justify-end gap-gutter-sm">
              <BracketButton variant="secondary" onClick={() => setConfirmApplyOpen(false)}>
                Cancel
              </BracketButton>
              <BracketButton onClick={handleConfirmApplyToAll}>
                Confirm Apply
              </BracketButton>
            </div>
          </div>
        </div>
      )}

      {/* Confirm Delete Modal */}
      {confirmDeleteOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-char-title"
          className="fixed inset-0 z-50 bg-surface/80 backdrop-blur-sm flex items-center justify-center p-gutter-md"
        >
          <div className="w-full max-w-md bg-surface-container-low border border-error p-gutter-xl flex flex-col gap-gutter-md">
            <h2 id="delete-char-title" className="font-headline text-headline-md text-error uppercase">
              Delete {selected.name}?
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              This custom character will be removed from your roster.
            </p>
            <div className="flex justify-end gap-gutter-sm">
              <BracketButton variant="secondary" onClick={() => setConfirmDeleteOpen(false)}>
                Cancel
              </BracketButton>
              <BracketButton variant="danger" onClick={handleConfirmDelete}>
                Delete Character
              </BracketButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
