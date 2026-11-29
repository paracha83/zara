import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { VOXA_IMAGES } from '../assets/images';
import { BracketButton } from '../components/ui/BracketButton';
import { HexTab } from '../components/ui/HexTab';
import { HologramBust } from '../components/ui/HologramBust';
import { VoxaBackground } from '../components/ui/VoxaBackground';
import { Waveform } from '../components/ui/Waveform';
import { useVoxaStore } from '../store/voxaStore';

const NAV_INFO: Record<string, { title: string; body: string }> = {
  about: {
    title: 'About VOXA',
    body: 'VOXA is a calm, voice-first AI companion crafted for late-night focus, creative ideation, and multilingual Roman Urdu, Hindi, and English conversations.',
  },
  pricing: {
    title: 'Early Access',
    body: 'VOXA Preview includes real-time voice sessions, persistent memory, custom character creation, Round-Table multi-AI discussions, and modular skills.',
  },
  download: {
    title: 'Web & Mobile Ready',
    body: 'Install VOXA on desktop or mobile directly from your browser for full-screen holographic voice sessions with zero setup.',
  },
  guide: {
    title: 'Quick Start Guide',
    body: '1. Create your account. 2. Choose your companion’s voice, look, and vibe. 3. Tap the glowing mic to speak naturally or invite multiple characters into Round-Table mode.',
  },
  contact: {
    title: 'Support & Feedback',
    body: 'Need help configuring microphone permissions or custom voices? Open Settings after signing in to export data or manage your workspace.',
  },
};

export function LandingPage() {
  const navigate = useNavigate();
  const isAuthenticated = useVoxaStore((s) => s.isAuthenticated);
  const profile = useVoxaStore((s) => s.profile);
  const loadDemoWorkspace = useVoxaStore((s) => s.loadDemoWorkspace);
  const [modalKey, setModalKey] = useState<string | null>(null);

  const handleGetStarted = () => {
    if (isAuthenticated && profile.onboarding_completed) {
      navigate('/app');
      return;
    }
    navigate('/onboarding/signup');
  };

  const handleSignIn = () => {
    if (isAuthenticated && profile.onboarding_completed) {
      navigate('/app');
      return;
    }
    navigate('/onboarding/signup?mode=signin');
  };

  const handleInstantPreview = () => {
    loadDemoWorkspace();
    navigate('/app');
  };

  const activeInfo = modalKey ? NAV_INFO[modalKey] : null;

  return (
    <VoxaBackground radialPosition="68%_45%">
      {/* Top Floating Glass Navbar */}
      <header className="relative z-20 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl pt-gutter-md md:pt-gutter-lg">
        <nav
          aria-label="Primary"
          className="flex items-center justify-between gap-gutter-md px-gutter-md md:px-gutter-lg py-gutter-sm md:py-gutter-md bg-surface-container-low/80 backdrop-blur-md border border-outline-variant rounded-sm"
        >
          {/* Brand Mark */}
          <a href="#home" className="flex items-center gap-gutter-sm shrink-0">
            <span className="inline-flex items-center justify-center w-8 h-8 border border-outline bg-primary-container/50 text-primary">
              <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                graphic_eq
              </span>
            </span>
            <span className="font-headline text-headline-md tracking-wider text-on-surface">
              VOXA
            </span>
          </a>

          {/* Center Navigation Links (Desktop) */}
          <ul className="hidden lg:flex items-center gap-gutter-xl">
            <li>
              <a
                href="#home"
                onClick={(e) => {
                  e.preventDefault();
                  setModalKey(null);
                }}
                className="font-body text-body-md text-on-surface transition-colors duration-state-change hover:text-primary"
              >
                Home
              </a>
            </li>
            {(['about', 'pricing', 'download', 'guide', 'contact'] as const).map((item) => (
              <li key={item}>
                <button
                  type="button"
                  onClick={() => setModalKey(item)}
                  className="font-body text-body-md text-on-surface-variant capitalize transition-colors duration-state-change hover:text-on-surface"
                >
                  {item}
                </button>
              </li>
            ))}
          </ul>

          {/* Right Auth & Primary Pill CTA */}
          <div className="flex items-center gap-gutter-md md:gap-gutter-lg shrink-0">
            <button
              type="button"
              onClick={handleSignIn}
              className="font-body text-body-md text-on-surface-variant transition-colors duration-state-change hover:text-on-surface"
            >
              Sign in
            </button>
            <button
              type="button"
              onClick={handleGetStarted}
              className="inline-flex items-center justify-center gap-gutter-sm px-gutter-md md:px-gutter-lg py-gutter-xs md:py-gutter-sm bg-on-surface text-on-primary rounded-full transition-colors duration-state-change ease-state-change hover:bg-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
            >
              <span className="font-body text-body-md font-medium">Get Started</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_forward
              </span>
            </button>
          </div>
        </nav>
      </header>

      {/* Main Hero Two-Column Split */}
      <main
        id="home"
        className="relative z-10 flex-1 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-xl md:py-section grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl"
      >
        {/* Left Column: Hologram Bust Showcase Panel with 4 Hex Tabs & Circuit Lines */}
        <section className="lg:col-span-7 relative flex flex-col items-center justify-center">
          <div className="relative w-full max-w-[660px] bg-surface-container-low/75 border border-outline-variant p-gutter-md md:p-gutter-xl rounded-sm">
            {/* Corner-bracket accents */}
            <span
              className="pointer-events-none absolute -top-px -left-px w-4 h-4 border-t-2 border-l-2 border-outline"
              aria-hidden="true"
            />
            <span
              className="pointer-events-none absolute -top-px -right-px w-4 h-4 border-t-2 border-r-2 border-outline"
              aria-hidden="true"
            />
            <span
              className="pointer-events-none absolute -bottom-px -left-px w-4 h-4 border-b-2 border-l-2 border-outline"
              aria-hidden="true"
            />
            <span
              className="pointer-events-none absolute -bottom-px -right-px w-4 h-4 border-b-2 border-r-2 border-outline"
              aria-hidden="true"
            />

            {/* Hologram + Hex Tabs Stage */}
            <div className="relative grid grid-cols-1 md:grid-cols-12 items-center min-h-[340px] md:min-h-[440px] gap-gutter-md">
              {/* Glowing Circuit Lines SVG Overlay (Desktop) */}
              <svg
                className="pointer-events-none hidden md:block absolute inset-0 w-full h-full"
                viewBox="0 0 600 440"
                fill="none"
                aria-hidden="true"
              >
                <polyline
                  points="118,92 188,92 228,150"
                  stroke="#3FD0E0"
                  strokeWidth="1.25"
                  strokeOpacity="0.85"
                />
                <circle cx="228" cy="150" r="3" fill="#3FD0E0" />
                <polyline
                  points="118,340 188,340 228,282"
                  stroke="#34D399"
                  strokeWidth="1.25"
                  strokeOpacity="0.85"
                />
                <circle cx="228" cy="282" r="3" fill="#34D399" />
                <polyline
                  points="482,92 412,92 372,150"
                  stroke="#F87171"
                  strokeWidth="1.25"
                  strokeOpacity="0.85"
                />
                <circle cx="372" cy="150" r="3" fill="#F87171" />
                <polyline
                  points="482,340 412,340 372,282"
                  stroke="#CBD5E1"
                  strokeWidth="1.25"
                  strokeOpacity="0.85"
                />
                <circle cx="372" cy="282" r="3" fill="#CBD5E1" />
              </svg>

              {/* Left Hex Tabs */}
              <div className="order-2 md:order-1 md:col-span-3 grid grid-cols-2 md:flex md:flex-col justify-between md:h-[300px] gap-gutter-sm z-10">
                <HexTab
                  label="Memory"
                  accent="memory"
                  align="left"
                  onClick={() => setModalKey('guide')}
                />
                <HexTab
                  label="Skills"
                  accent="skills"
                  align="left"
                  onClick={() => setModalKey('guide')}
                />
              </div>

              {/* Center Hologram Bust + Circular HUD Ring */}
              <div className="order-1 md:order-2 md:col-span-6 flex flex-col items-center justify-center z-10">
                <HologramBust
                  src={VOXA_IMAGES.wavy_hair}
                  alt="Zara holographic AI bust on glowing cyan pedestal"
                  size="md"
                  speaking
                />
              </div>

              {/* Right Hex Tabs */}
              <div className="order-3 md:col-span-3 grid grid-cols-2 md:flex md:flex-col justify-between md:h-[300px] gap-gutter-sm z-10">
                <HexTab
                  label="Character"
                  accent="character"
                  align="right"
                  onClick={() => setModalKey('guide')}
                />
                <HexTab
                  label="Setting"
                  accent="settings"
                  align="right"
                  onClick={() => setModalKey('guide')}
                />
              </div>
            </div>

            {/* Speaking Status Pill below the bust */}
            <div className="mt-gutter-md flex justify-center">
              <div className="inline-flex items-center gap-gutter-sm sm:gap-gutter-md px-gutter-md sm:px-gutter-lg py-gutter-sm rounded-full bg-surface-container border border-outline/70 shadow-[0_0_20px_rgba(63,208,224,0.18)]">
                <span className="material-symbols-outlined text-primary text-title-md shrink-0" aria-hidden="true">
                  mic
                </span>
                <Waveform active level={0.7} bars={5} className="h-4 shrink-0" />
                <span className="font-label text-label-md text-on-surface whitespace-nowrap">
                  Zara is speaking
                </span>
                <span
                  className="material-symbols-outlined text-on-surface-variant text-title-md shrink-0"
                  aria-hidden="true"
                >
                  power_settings_new
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Right Column: Hero Copy & 4 Module Bullets */}
        <section className="lg:col-span-5 flex flex-col items-start gap-gutter-lg">
          <span className="font-label text-label-md text-primary uppercase">
            The Character
          </span>

          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance">
            Meet the mind <span className="text-on-surface-variant">you talk to.</span>
          </h1>

          <p className="font-body text-body-lg text-on-surface-variant text-pretty max-w-prose">
            VOXA gives your voice assistant a living presence—one that remembers your story,
            masters practical skills, and adapts its personality to every moment.
          </p>

          {/* 4 Module Bullets with Colored Dots */}
          <ul className="grid grid-cols-2 gap-x-gutter-xl gap-y-gutter-md pt-gutter-sm w-full">
            <li className="flex items-center gap-gutter-sm">
              <span
                className="inline-block w-2.5 h-2.5 rounded-full bg-primary shrink-0"
                aria-hidden="true"
              />
              <span className="font-title text-title-md text-on-surface">Memory</span>
            </li>
            <li className="flex items-center gap-gutter-sm">
              <span
                className="inline-block w-2.5 h-2.5 rounded-full bg-accent-skills shrink-0"
                aria-hidden="true"
              />
              <span className="font-title text-title-md text-on-surface">Skills</span>
            </li>
            <li className="flex items-center gap-gutter-sm">
              <span
                className="inline-block w-2.5 h-2.5 rounded-full bg-accent-character shrink-0"
                aria-hidden="true"
              />
              <span className="font-title text-title-md text-on-surface">Character</span>
            </li>
            <li className="flex items-center gap-gutter-sm">
              <span
                className="inline-block w-2.5 h-2.5 rounded-full bg-accent-settings shrink-0"
                aria-hidden="true"
              />
              <span className="font-title text-title-md text-on-surface">Settings</span>
            </li>
          </ul>

          {/* Primary Action CTA */}
          <div className="pt-gutter-md flex flex-wrap items-center gap-gutter-md w-full sm:w-auto">
            <BracketButton onClick={handleGetStarted} className="w-full sm:w-auto">
              <span>Start Voice Setup</span>
              <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                arrow_forward
              </span>
            </BracketButton>
            <button
              type="button"
              onClick={handleInstantPreview}
              className="font-label text-label-md text-on-surface-variant hover:text-primary uppercase underline underline-offset-4"
            >
              Launch Demo Workspace
            </button>
          </div>
        </section>
      </main>

      {/* Bottom Bar: Floating Help Button Bottom-Right */}
      <footer className="relative z-20 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl pb-gutter-lg flex items-center justify-between">
        <span className="font-label text-label-sm text-on-surface-variant uppercase">
          VOXA NEURAL INTERFACE v1.0
        </span>
        <button
          type="button"
          onClick={() => setModalKey('guide')}
          aria-label="Open help guide"
          className="inline-flex items-center justify-center w-12 h-12 rounded-full bg-surface-container border border-outline text-primary transition-colors duration-state-change ease-state-change hover:bg-primary hover:text-on-primary focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"
        >
          <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
            help
          </span>
        </button>
      </footer>

      {/* Info Modal */}
      {activeInfo && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="landing-info-title"
          className="fixed inset-0 z-50 bg-surface/80 backdrop-blur-sm flex items-center justify-center p-gutter-md"
        >
          <div className="relative w-full max-w-md bg-surface-container-low border border-outline p-gutter-xl rounded-sm flex flex-col gap-gutter-md">
            <div className="flex items-center justify-between border-b border-outline-variant pb-gutter-sm">
              <h2
                id="landing-info-title"
                className="font-headline text-headline-md text-primary uppercase"
              >
                {activeInfo.title}
              </h2>
              <button
                type="button"
                onClick={() => setModalKey(null)}
                aria-label="Close guide"
                className="text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-title-lg" aria-hidden="true">
                  close
                </span>
              </button>
            </div>
            <p className="font-body text-body-md text-on-surface-variant">
              {activeInfo.body}
            </p>
            <div className="flex justify-end pt-gutter-sm">
              <BracketButton onClick={() => setModalKey(null)}>Close</BracketButton>
            </div>
          </div>
        </div>
      )}
    </VoxaBackground>
  );
}
