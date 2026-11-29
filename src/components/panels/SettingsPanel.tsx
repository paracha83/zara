import { useEffect, useState } from 'react';
import { isTauri } from '@tauri-apps/api/core';
import { useNavigate } from 'react-router-dom';
import { useVoxaStore } from '../../store/voxaStore';
import type { GlobalGender, LanguageStyle } from '../../types/database';
import { BracketButton } from '../ui/BracketButton';

export function SettingsPanel() {
  const navigate = useNavigate();
  const profile = useVoxaStore((s) => s.profile);
  const characters = useVoxaStore((s) => s.characters);
  const updateProfileSettings = useVoxaStore((s) => s.updateProfileSettings);
  const setGlobalGender = useVoxaStore((s) => s.setGlobalGender);
  const toggleMusic = useVoxaStore((s) => s.toggleMusic);
  const clearAllMemories = useVoxaStore((s) => s.clearAllMemories);
  const exportUserData = useVoxaStore((s) => s.exportUserData);
  const deleteAccount = useVoxaStore((s) => s.deleteAccount);
  const signOut = useVoxaStore((s) => s.signOut);
  const showToast = useVoxaStore((s) => s.showToast);

  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [desktopAvailable, setDesktopAvailable] = useState(false);
  const [autostartEnabled, setAutostartEnabled] = useState(false);
  const [autostartBusy, setAutostartBusy] = useState(false);

  useEffect(() => {
    if (!isTauri()) return;
    let cancelled = false;
    setDesktopAvailable(true);
    void import('@tauri-apps/plugin-autostart')
      .then(async ({ isEnabled }) => {
        const enabled = await isEnabled();
        if (!cancelled) setAutostartEnabled(enabled);
      })
      .catch(() => undefined);
    return () => { cancelled = true; };
  }, []);

  const activeChar =
    characters.find((c) => c.id === profile.active_character_id) || characters[0];

  const handleExport = () => {
    const json = exportUserData();
    const blob = new Blob([json], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `voxa-export-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Exported VOXA data JSON', 'success');
  };

  const handleToggleAutostart = async () => {
    if (!desktopAvailable || autostartBusy) return;
    setAutostartBusy(true);
    try {
      const plugin = await import('@tauri-apps/plugin-autostart');
      if (autostartEnabled) await plugin.disable();
      else await plugin.enable();
      const enabled = await plugin.isEnabled();
      setAutostartEnabled(enabled);
      updateProfileSettings({ launch_at_startup: enabled });
      showToast(
        enabled ? 'Zara will open when you sign in.' : 'Zara startup launch is disabled.',
        'success',
      );
    } catch (error) {
      showToast(error instanceof Error ? error.message : 'Could not update startup settings.', 'error');
    } finally {
      setAutostartBusy(false);
    }
  };

  const handleDeleteAccount = () => {
    if (deleteConfirmText.trim() !== 'DELETE') return;
    deleteAccount();
    setDeleteModalOpen(false);
    navigate('/');
  };

  return (
    <div className="relative min-h-screen overflow-y-auto bg-surface text-on-surface flex flex-col">
      <header className="w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl pt-gutter-lg pb-gutter-md border-b border-outline-variant flex items-center justify-between">
        <div className="flex items-center gap-gutter-sm">
          <span className="w-3 h-3 rounded-full bg-accent-settings" aria-hidden="true" />
          <h1 className="font-headline text-headline-lg-mobile md:text-headline-lg text-on-surface uppercase tracking-wider">
            Settings
          </h1>
        </div>
        <button
          type="button"
          onClick={() => navigate('/app')}
          aria-label="Close settings"
          className="w-10 h-10 border border-outline-variant bg-surface-container flex items-center justify-center text-on-surface-variant hover:border-accent-settings hover:text-on-surface"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            close
          </span>
        </button>
      </header>

      <main className="flex-1 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg md:py-gutter-xl grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        {/* Voice */}
        <section className="bg-surface-container-low border border-outline-variant p-gutter-lg rounded-sm flex flex-col gap-gutter-md">
          <h2 className="font-label text-label-md text-accent-settings uppercase">Voice</h2>
          <div className="flex items-center justify-between gap-gutter-sm">
            <span className="font-body text-body-md text-on-surface">Global Voice Mode</span>
            <div className="inline-flex border border-outline-variant bg-surface-container p-1">
              {(['male', 'female', 'auto'] as GlobalGender[]).map((g) => (
                <button
                  key={g}
                  type="button"
                  onClick={() => setGlobalGender(g)}
                  className={`px-gutter-sm py-0.5 font-label text-label-sm uppercase ${
                    profile.global_gender === g
                      ? 'bg-accent-settings text-on-primary'
                      : 'text-on-surface-variant hover:text-on-surface'
                  }`}
                >
                  {g}
                </button>
              ))}
            </div>
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between">
              <label htmlFor="settings-speed" className="font-body text-body-md text-on-surface-variant">
                Speed
              </label>
              <span className="font-label text-label-sm text-on-surface tabular-nums">
                {profile.voice_speed.toFixed(1)}x
              </span>
            </div>
            <input
              id="settings-speed"
              type="range"
              min="0.5"
              max="1.5"
              step="0.1"
              value={profile.voice_speed}
              onChange={(e) =>
                updateProfileSettings({ voice_speed: Number(e.target.value) })
              }
              className="w-full accent-accent-settings"
            />
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between">
              <label htmlFor="settings-volume" className="font-body text-body-md text-on-surface-variant">
                Volume
              </label>
              <span className="font-label text-label-sm text-on-surface tabular-nums">
                {Math.round(profile.volume * 100)}%
              </span>
            </div>
            <input
              id="settings-volume"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={profile.volume}
              onChange={(e) =>
                updateProfileSettings({ volume: Number(e.target.value) })
              }
              className="w-full accent-accent-settings"
            />
          </div>
        </section>

        {/* Listening */}
        <section className="bg-surface-container-low border border-outline-variant p-gutter-lg rounded-sm flex flex-col gap-gutter-md">
          <h2 className="font-label text-label-md text-accent-settings uppercase">Listening</h2>

          <div className="flex items-center justify-between">
            <span className="font-body text-body-md text-on-surface">
              Wake word (&quot;Hey {activeChar?.name || 'Zara'}&quot;)
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={Boolean(profile.wake_word_enabled)}
              aria-label="Toggle wake word"
              onClick={() =>
                updateProfileSettings({
                  wake_word_enabled: !profile.wake_word_enabled,
                })
              }
              className={`inline-flex items-center w-11 h-6 rounded-full p-0.5 transition-colors ${
                profile.wake_word_enabled
                  ? 'bg-accent-settings justify-end'
                  : 'bg-surface-container border border-outline-variant justify-start'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full ${
                  profile.wake_word_enabled ? 'bg-on-primary' : 'bg-on-surface-variant'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="font-body text-body-md text-on-surface">Noise filter</span>
            <button
              type="button"
              role="switch"
              aria-checked={profile.noise_filter}
              aria-label="Toggle noise filter"
              onClick={() =>
                updateProfileSettings({ noise_filter: !profile.noise_filter })
              }
              className={`inline-flex items-center w-11 h-6 rounded-full p-0.5 transition-colors ${
                profile.noise_filter
                  ? 'bg-accent-settings justify-end'
                  : 'bg-surface-container border border-outline-variant justify-start'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full ${
                  profile.noise_filter ? 'bg-on-primary' : 'bg-on-surface-variant'
                }`}
              />
            </button>
          </div>

          <div className="flex items-center justify-between">
            <span className="font-body text-body-md text-on-surface">Push-to-talk</span>
            <button
              type="button"
              role="switch"
              aria-checked={profile.listening_mode === 'push_to_talk'}
              aria-label="Toggle push to talk"
              onClick={() =>
                updateProfileSettings({
                  listening_mode:
                    profile.listening_mode === 'push_to_talk' ? 'tap' : 'push_to_talk',
                })
              }
              className={`inline-flex items-center w-11 h-6 rounded-full p-0.5 transition-colors ${
                profile.listening_mode === 'push_to_talk'
                  ? 'bg-accent-settings justify-end'
                  : 'bg-surface-container border border-outline-variant justify-start'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full ${
                  profile.listening_mode === 'push_to_talk'
                    ? 'bg-on-primary'
                    : 'bg-on-surface-variant'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Desktop startup */}
        <section className="bg-surface-container-low border border-outline-variant p-gutter-lg rounded-sm flex flex-col gap-gutter-md">
          <h2 className="font-label text-label-md text-accent-settings uppercase">
            Desktop &amp; Startup
          </h2>
          <div className="flex items-center justify-between gap-gutter-md">
            <div className="flex flex-col gap-1">
              <span className="font-body text-body-md text-on-surface">
                Launch Zara when I sign in
              </span>
              <span className="font-body text-body-sm text-on-surface-variant">
                Opens the desktop app after Windows starts and you sign in.
              </span>
            </div>
            <button
              type="button"
              role="switch"
              aria-checked={autostartEnabled}
              aria-label="Launch Zara at system startup"
              disabled={!desktopAvailable || autostartBusy}
              onClick={() => void handleToggleAutostart()}
              className={`inline-flex shrink-0 items-center w-11 h-6 rounded-full p-0.5 transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                autostartEnabled
                  ? 'bg-accent-settings justify-end'
                  : 'bg-surface-container border border-outline-variant justify-start'
              }`}
            >
              <span className={`w-5 h-5 rounded-full ${
                autostartEnabled ? 'bg-on-primary' : 'bg-on-surface-variant'
              }`} />
            </button>
          </div>
          <p className="font-body text-body-sm text-on-surface-variant">
            {desktopAvailable
              ? 'You control this setting. The camera and microphone remain off until you enable them.'
              : 'Install the Zara Windows desktop app to enable automatic startup. The browser version cannot register itself with Windows.'}
          </p>
        </section>

        {/* Language & Emotions */}
        <section className="bg-surface-container-low border border-outline-variant p-gutter-lg rounded-sm flex flex-col gap-gutter-md">
          <h2 className="font-label text-label-md text-accent-settings uppercase">
            Language &amp; Emotions
          </h2>
          <div className="flex flex-wrap gap-gutter-xs">
            {(['urdu', 'hindi', 'english', 'mix'] as LanguageStyle[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => updateProfileSettings({ ui_language: lang })}
                className={`px-gutter-md py-1 font-label text-label-sm uppercase border ${
                  profile.ui_language === lang
                    ? 'bg-accent-settings text-on-primary border-accent-settings'
                    : 'bg-surface-container border-outline-variant text-on-surface-variant'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>

          <div className="flex flex-col gap-1">
            <div className="flex justify-between">
              <label htmlFor="settings-emotion" className="font-body text-body-md text-on-surface-variant">
                Emotion Intensity
              </label>
              <span className="font-label text-label-sm text-on-surface tabular-nums">
                {Math.round(profile.emotion_intensity * 100)}%
              </span>
            </div>
            <input
              id="settings-emotion"
              type="range"
              min="0"
              max="1"
              step="0.05"
              value={profile.emotion_intensity}
              onChange={(e) =>
                updateProfileSettings({ emotion_intensity: Number(e.target.value) })
              }
              className="w-full accent-accent-settings"
            />
          </div>

          <div className="flex items-center justify-between pt-1">
            <span className="font-body text-body-md text-on-surface">
              Background Ambient Music
            </span>
            <button
              type="button"
              role="switch"
              aria-checked={profile.music_on}
              aria-label="Toggle background ambient music"
              onClick={toggleMusic}
              className={`inline-flex items-center w-11 h-6 rounded-full p-0.5 transition-colors ${
                profile.music_on
                  ? 'bg-accent-settings justify-end'
                  : 'bg-surface-container border border-outline-variant justify-start'
              }`}
            >
              <span
                className={`w-5 h-5 rounded-full ${
                  profile.music_on ? 'bg-on-primary' : 'bg-on-surface-variant'
                }`}
              />
            </button>
          </div>
        </section>

        {/* Auto-updates, Privacy & Account */}
        <section className="bg-surface-container-low border border-outline-variant p-gutter-lg rounded-sm flex flex-col justify-between gap-gutter-md">
          <div className="flex flex-col gap-gutter-md">
            <h2 className="font-label text-label-md text-accent-settings uppercase">
              Updates, Privacy &amp; Account
            </h2>
            <div className="flex items-center justify-between">
              <span className="font-body text-body-md text-on-surface">
                Keep assistant updated
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={profile.keep_updated}
                aria-label="Keep assistant updated"
                onClick={() =>
                  updateProfileSettings({ keep_updated: !profile.keep_updated })
                }
                className={`inline-flex items-center w-11 h-6 rounded-full p-0.5 transition-colors ${
                  profile.keep_updated
                    ? 'bg-accent-settings justify-end'
                    : 'bg-surface-container border border-outline-variant justify-start'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full ${
                    profile.keep_updated ? 'bg-on-primary' : 'bg-on-surface-variant'
                  }`}
                />
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span className="font-body text-body-md text-on-surface-variant">
                Account: {profile.display_name || 'Aarav'} ({profile.whatsapp_number || 'PK +92 300 4128950'})
              </span>
              <button
                type="button"
                onClick={async () => {
                  await signOut();
                  navigate('/');
                }}
                className="font-label text-label-sm text-accent-settings underline uppercase"
              >
                Sign out
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-sm border-t border-outline-variant">
            <button
              type="button"
              onClick={handleExport}
              className="px-gutter-md py-gutter-xs border border-outline-variant text-on-surface font-label text-label-sm uppercase hover:border-outline"
            >
              Export data
            </button>
            <button
              type="button"
              onClick={() => {
                clearAllMemories();
                showToast('Memory cleared', 'info');
              }}
              className="px-gutter-md py-gutter-xs border border-error text-error font-label text-label-sm uppercase hover:bg-error hover:text-on-error"
            >
              Clear memory
            </button>
            <button
              type="button"
              onClick={() => setDeleteModalOpen(true)}
              className="px-gutter-md py-gutter-xs border border-error/60 text-error font-label text-label-sm uppercase hover:bg-error hover:text-on-error"
            >
              Delete account
            </button>
          </div>
        </section>
      </main>

      {deleteModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-account-title"
          className="fixed inset-0 z-50 bg-surface/80 backdrop-blur-sm flex items-center justify-center p-gutter-md"
        >
          <div className="w-full max-w-md bg-surface-container-low border border-error p-gutter-xl flex flex-col gap-gutter-md">
            <h2 id="delete-account-title" className="font-headline text-headline-md text-error uppercase">
              Delete Account
            </h2>
            <p className="font-body text-body-md text-on-surface-variant">
              Type <strong className="text-on-surface">DELETE</strong> below to permanently erase
              your local profile, characters, memories, and history.
            </p>
            <input
              type="text"
              value={deleteConfirmText}
              onChange={(e) => setDeleteConfirmText(e.target.value)}
              placeholder="Type DELETE"
              aria-label="Type DELETE to confirm"
              className="bg-surface-container border border-error px-gutter-md py-gutter-sm font-label text-label-md text-on-surface focus:outline-none"
            />
            <div className="flex justify-end gap-gutter-sm">
              <BracketButton variant="secondary" onClick={() => setDeleteModalOpen(false)}>
                Cancel
              </BracketButton>
              <BracketButton
                variant="danger"
                disabled={deleteConfirmText.trim() !== 'DELETE'}
                onClick={handleDeleteAccount}
              >
                Confirm Delete
              </BracketButton>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
