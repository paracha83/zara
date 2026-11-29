import { useEffect, type ReactNode } from 'react';
import { Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { CharacterManager } from './components/panels/CharacterManager';
import { MemoryPanel } from './components/panels/MemoryPanel';
import { SettingsPanel } from './components/panels/SettingsPanel';
import { SkillsPanel } from './components/panels/SkillsPanel';
import { getRouteForOnboardingStep } from './features/onboarding/steps';
import { LandingPage } from './pages/LandingPage';
import { MainVoiceHomePage } from './pages/app/MainVoiceHomePage';
import { RoundTablePage } from './pages/app/RoundTablePage';
import { ChooseLookPage } from './pages/onboarding/ChooseLookPage';
import { ChooseVoicePage } from './pages/onboarding/ChooseVoicePage';
import { IntroPage } from './pages/onboarding/IntroPage';
import { NameAssistantPage } from './pages/onboarding/NameAssistantPage';
import { NicknamePage } from './pages/onboarding/NicknamePage';
import { PersonaPage } from './pages/onboarding/PersonaPage';
import { QuizPage } from './pages/onboarding/QuizPage';
import { SignUpPage } from './pages/onboarding/SignUpPage';
import { useVoxaStore } from './store/voxaStore';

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
  );
}
