import { lazy, Suspense, useEffect, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { getRouteForOnboardingStep } from './features/onboarding/steps';
import { useVoxaStore } from './store/voxaStore';

// Defer every page until its route is opened so the entry bundle stays small.
const LandingPage = lazy(() => import('./pages/LandingPage').then((module) => ({ default: module.LandingPage })));
const CharacterManager = lazy(() => import('./components/panels/CharacterManager').then((module) => ({ default: module.CharacterManager })));
const MemoryPanel = lazy(() => import('./components/panels/MemoryPanel').then((module) => ({ default: module.MemoryPanel })));
const SettingsPanel = lazy(() => import('./components/panels/SettingsPanel').then((module) => ({ default: module.SettingsPanel })));
const SkillsPanel = lazy(() => import('./components/panels/SkillsPanel').then((module) => ({ default: module.SkillsPanel })));
const MainVoiceHomePage = lazy(() => import('./pages/app/MainVoiceHomePage').then((module) => ({ default: module.MainVoiceHomePage })));
const RoundTablePage = lazy(() => import('./pages/app/RoundTablePage').then((module) => ({ default: module.RoundTablePage })));
const ChooseLookPage = lazy(() => import('./pages/onboarding/ChooseLookPage').then((module) => ({ default: module.ChooseLookPage })));
const ChooseVoicePage = lazy(() => import('./pages/onboarding/ChooseVoicePage').then((module) => ({ default: module.ChooseVoicePage })));
const IntroPage = lazy(() => import('./pages/onboarding/IntroPage').then((module) => ({ default: module.IntroPage })));
const NameAssistantPage = lazy(() => import('./pages/onboarding/NameAssistantPage').then((module) => ({ default: module.NameAssistantPage })));
const NicknamePage = lazy(() => import('./pages/onboarding/NicknamePage').then((module) => ({ default: module.NicknamePage })));
const PersonaPage = lazy(() => import('./pages/onboarding/PersonaPage').then((module) => ({ default: module.PersonaPage })));
const QuizPage = lazy(() => import('./pages/onboarding/QuizPage').then((module) => ({ default: module.QuizPage })));
const SignUpPage = lazy(() => import('./pages/onboarding/SignUpPage').then((module) => ({ default: module.SignUpPage })));

function RouteLoading() {
  return (
    <div
      className="grid min-h-screen place-items-center bg-[#070910] px-6 text-sm text-white/70"
      role="status"
      aria-live="polite"
    >
      Loading Zara...
    </div>
  );
}

function RequireAuth({
  children,
  requireCompletedOnboarding = false,
}: {
  children: ReactNode;
  requireCompletedOnboarding?: boolean;
}) {
  const location = useLocation();
  const isAuthenticated = useVoxaStore((s) => s.isAuthenticated);
  const profile = useVoxaStore((s) => s.profile);
  const loadDemoWorkspace = useVoxaStore((s) => s.loadDemoWorkspace);

  const search = new URLSearchParams(location.search);
  const hasAutostart = search.get('autostart') === '1';

  useEffect(() => {
    if (hasAutostart) {
      loadDemoWorkspace();
    }
  }, [hasAutostart, loadDemoWorkspace]);

  if (hasAutostart) {
    return <>{children}</>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/onboarding/signup" replace />;
  }

  if (requireCompletedOnboarding && !profile.onboarding_completed) {
    return <Navigate to={getRouteForOnboardingStep(profile)} replace />;
  }

  return <>{children}</>;
}

export function AppRoutes() {
  return (
    <Suspense fallback={<RouteLoading />}>
      <Routes>
        <Route path="/" element={<LandingPage />} />

        {/* Onboarding */}
        <Route path="/onboarding/signup" element={<SignUpPage />} />
        <Route
          path="/onboarding/voice"
          element={
            <RequireAuth>
              <ChooseVoicePage />
            </RequireAuth>
          }
        />
        <Route
          path="/onboarding/look"
          element={
            <RequireAuth>
              <ChooseLookPage />
            </RequireAuth>
          }
        />
        <Route
          path="/onboarding/name"
          element={
            <RequireAuth>
              <NameAssistantPage />
            </RequireAuth>
          }
        />
        <Route
          path="/onboarding/persona"
          element={
            <RequireAuth>
              <PersonaPage />
            </RequireAuth>
          }
        />
        <Route
          path="/onboarding/nickname"
          element={
            <RequireAuth>
              <NicknamePage />
            </RequireAuth>
          }
        />
        <Route
          path="/onboarding/intro"
          element={
            <RequireAuth>
              <IntroPage />
            </RequireAuth>
          }
        />
        <Route
          path="/onboarding/quiz"
          element={
            <RequireAuth>
              <QuizPage />
            </RequireAuth>
          }
        />
        <Route
          path="/onboarding/mic"
          element={
            <RequireAuth>
              <IntroPage />
            </RequireAuth>
          }
        />
        <Route
          path="/onboarding/ready"
          element={
            <RequireAuth>
              <IntroPage />
            </RequireAuth>
          }
        />

        {/* Main Authenticated App & Slide-over Module Routes */}
        <Route
          path="/app"
          element={
            <RequireAuth requireCompletedOnboarding>
              <MainVoiceHomePage />
            </RequireAuth>
          }
        />
        <Route
          path="/app/memory"
          element={
            <RequireAuth requireCompletedOnboarding>
              <MemoryPanel />
            </RequireAuth>
          }
        />
        <Route
          path="/app/skills"
          element={
            <RequireAuth requireCompletedOnboarding>
              <SkillsPanel />
            </RequireAuth>
          }
        />
        <Route
          path="/app/characters"
          element={
            <RequireAuth requireCompletedOnboarding>
              <CharacterManager />
            </RequireAuth>
          }
        />
        <Route
          path="/app/settings"
          element={
            <RequireAuth requireCompletedOnboarding>
              <SettingsPanel />
            </RequireAuth>
          }
        />
        <Route
          path="/app/roundtable"
          element={
            <RequireAuth requireCompletedOnboarding>
              <RoundTablePage />
            </RequireAuth>
          }
        />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
