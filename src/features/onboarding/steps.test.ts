import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getRouteForOnboardingStep,
  QUIZ_QUESTIONS,
  validateAssistantAge,
  validateSignUpForm,
} from './steps';

test('getRouteForOnboardingStep routes completed users to /app and resumes incomplete steps', () => {
  assert.equal(
    getRouteForOnboardingStep({ onboarding_completed: true, onboarding_step: 4 }),
    '/app'
  );
  assert.equal(
    getRouteForOnboardingStep({ onboarding_completed: false, onboarding_step: 3 }),
    '/onboarding/voice'
  );
  assert.equal(
    getRouteForOnboardingStep({ onboarding_completed: false, onboarding_step: 7 }),
    '/onboarding/quiz'
  );
});

test('validateSignUpForm enforces required fields without silent bypass', () => {
  const bad = validateSignUpForm({ displayName: '', whatsappNumber: '123', email: 'nope' });
  assert.equal(bad.valid, false);
  assert.ok(bad.errors.displayName);
  assert.ok(bad.errors.whatsappNumber);
  assert.ok(bad.errors.email);

  const good = validateSignUpForm({
    displayName: 'Aarav',
    whatsappNumber: '3004128950',
    email: 'aarav@example.com',
  });
  assert.equal(good.valid, true);
});

test('validateAssistantAge enforces 18+ minimum and quiz has 3 questions', () => {
  assert.equal(validateAssistantAge(17), false);
  assert.equal(validateAssistantAge(18), true);
  assert.equal(QUIZ_QUESTIONS.length, 3);
});
