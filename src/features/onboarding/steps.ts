import type { Profile } from '../../types/database';

export interface OnboardingRouteStep {
  step: number;
  route: string;
  label: string;
}

export const ONBOARDING_ROUTES: OnboardingRouteStep[] = [
  { step: 1, route: '/', label: 'Landing' },
  { step: 2, route: '/onboarding/signup', label: 'Sign Up' },
  { step: 3, route: '/onboarding/voice', label: 'Choose Voice' },
  { step: 4, route: '/onboarding/look', label: 'Choose Look' },
  { step: 5, route: '/onboarding/name', label: 'Name Your Assistant' },
  { step: 6, route: '/onboarding/persona', label: 'Personality & Age' },
  { step: 7, route: '/onboarding/nickname', label: 'What It Calls You' },
  { step: 8, route: '/onboarding/intro', label: 'Intro' },
  { step: 9, route: '/onboarding/quiz', label: 'Personal Quiz' },
];

export const STEP_PROGRESS_MAP: Record<string, number> = {
  '/': 1,
  '/onboarding/signup': 2,
  '/onboarding/voice': 3,
  '/onboarding/look': 4,
  '/onboarding/name': 5,
  '/onboarding/persona': 5,
  '/onboarding/nickname': 5,
  '/onboarding/intro': 6,
  '/onboarding/quiz': 7,
  '/onboarding/mic': 8,
  '/onboarding/ready': 9,
};

export function getRouteForOnboardingStep(
  profile: Pick<Profile, 'onboarding_completed' | 'onboarding_step'>
): string {
  if (profile.onboarding_completed) return '/app';
  const step = profile.onboarding_step;
  if (step <= 2) return '/onboarding/signup';
  if (step === 3) return '/onboarding/voice';
  if (step === 4) return '/onboarding/look';
  if (step === 5) return '/onboarding/name';
  if (step === 6) return '/onboarding/intro';
  if (step === 7) return '/onboarding/quiz';
  if (step === 8) return '/onboarding/mic';
  if (step === 9) return '/onboarding/ready';
  return '/onboarding/voice';
}

export interface QuizQuestion {
  id: 'q1' | 'q2' | 'q3';
  numberLabel: string;
  headlineStart: string;
  headlineDim: string;
  subtext: string;
  caption: string;
  options: string[];
}

export const QUIZ_QUESTIONS: QuizQuestion[] = [
  {
    id: 'q1',
    numberLabel: 'QUESTION 1 OF 3',
    headlineStart: 'When do you most wish',
    headlineDim: 'someone was there?',
    subtext: 'Choose one. There is no wrong answer.',
    caption: '"I\'ll remember this for the moments that matter most."',
    options: [
      'Late at night',
      'After a long day',
      'When something good happens',
      'When things go wrong',
    ],
  },
  {
    id: 'q2',
    numberLabel: 'QUESTION 2 OF 3',
    headlineStart: "How often do you say 'I'm fine'",
    headlineDim: 'when you are not?',
    subtext: 'Choose one. There is no wrong answer.',
    caption: '"You never have to pretend with me."',
    options: [
      'Almost every day',
      'Often',
      'Sometimes',
      'Almost never',
    ],
  },
  {
    id: 'q3',
    numberLabel: 'QUESTION 3 OF 3',
    headlineStart: 'What helps you most',
    headlineDim: "when you're stressed?",
    subtext: 'Choose one. There is no wrong answer.',
    caption: '"Got it. I\'ll match your pace whenever things get heavy."',
    options: [
      'Someone to listen',
      'Practical advice',
      'A distraction',
      'Quiet company',
    ],
  },
];

export function validateSignUpForm(input: {
  displayName: string;
  whatsappNumber: string;
  email: string;
}): { valid: boolean; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  if (!input.displayName.trim() || input.displayName.trim().length < 2) {
    errors.displayName = 'Please enter your name (at least 2 characters).';
  }
  const digits = input.whatsappNumber.replace(/\D/g, '');
  if (digits.length < 7) {
    errors.whatsappNumber = 'Please enter a valid WhatsApp number.';
  }
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email.trim())) {
    errors.email = 'Please enter a valid email address for OTP login.';
  }
  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}

export function validateAssistantAge(age: number): boolean {
  return Number.isFinite(age) && age >= 18 && age <= 99;
}
