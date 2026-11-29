import { useState, type FormEvent } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { VOXA_IMAGES } from '../../assets/images';
import { BracketButton } from '../../components/ui/BracketButton';
import { BracketInput } from '../../components/ui/BracketInput';
import { HudRing } from '../../components/ui/HudRing';
import { MusicToggle } from '../../components/ui/MusicToggle';
import { StepProgress } from '../../components/ui/StepProgress';
import { TopBar } from '../../components/ui/TopBar';
import { VoxaBackground } from '../../components/ui/VoxaBackground';
import { validateSignUpForm } from '../../features/onboarding/steps';
import { isSupabaseConfigured } from '../../lib/supabase';
import { useVoxaStore } from '../../store/voxaStore';

const COUNTRY_CODES = ['PK +92', 'IN +91', 'US +1', 'GB +44', 'AE +971'];

export function SignUpPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const isSignInMode = searchParams.get('mode') === 'signin';

  const draft = useVoxaStore((s) => s.draft);
  const pendingOtpEmail = useVoxaStore((s) => s.pendingOtpEmail);
  const requestOtp = useVoxaStore((s) => s.requestOtp);
  const verifyOtpCode = useVoxaStore((s) => s.verifyOtpCode);
  const signInDemoAccount = useVoxaStore((s) => s.signInDemoAccount);
  const showToast = useVoxaStore((s) => s.showToast);

  const [mode, setMode] = useState<'signup' | 'signin'>(isSignInMode ? 'signin' : 'signup');
  const [displayName, setDisplayName] = useState(draft.displayName || 'Aarav');
  const [whatsappCountry, setWhatsappCountry] = useState(draft.whatsappCountry || 'PK +92');
  const [whatsappNumber, setWhatsappNumber] = useState(draft.whatsappNumber || '300 4128950');
  const [email, setEmail] = useState(draft.email || 'aarav@voxa.ai');
  const [otpStep, setOtpStep] = useState(Boolean(pendingOtpEmail));
  const [otpCode, setOtpCode] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [submitting, setSubmitting] = useState(false);

  const handleRequestOtp = async (e: FormEvent) => {
    e.preventDefault();
    if (mode === 'signin') {
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
        setErrors({ email: 'Please enter a valid email address.' });
        return;
      }
      setErrors({});
      setSubmitting(true);
      try {
        await requestOtp({
          displayName: displayName || 'Aarav',
          whatsappCountry,
          whatsappNumber: whatsappNumber || '300 4128950',
          email,
        });
        setOtpStep(true);
      } catch (err) {
        setErrors({
          form: err instanceof Error ? err.message : 'Unable to send verification code.',
        });
      } finally {
        setSubmitting(false);
      }
      return;
    }

    const validation = validateSignUpForm({
      displayName,
      whatsappNumber,
      email,
    });
    if (!validation.valid) {
      setErrors(validation.errors);
      return;
    }
    setErrors({});
    setSubmitting(true);
    try {
      await requestOtp({
        displayName,
        whatsappCountry,
        whatsappNumber,
        email,
      });
      setOtpStep(true);
    } catch (err) {
      setErrors({
        form: err instanceof Error ? err.message : 'Unable to send OTP.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleVerifyOtp = async (e: FormEvent) => {
    e.preventDefault();
    setErrors({});
    setSubmitting(true);
    try {
      await verifyOtpCode(otpCode);
      if (mode === 'signin') {
        signInDemoAccount(email);
        showToast('Signed in to VOXA', 'success');
        navigate('/app');
      } else {
        navigate('/onboarding/voice');
      }
    } catch (err) {
      setErrors({
        otp: err instanceof Error ? err.message : 'Invalid 6-digit code.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <VoxaBackground radialPosition="72%_48%">
      <TopBar
        rightSlot={
          <span className="font-label text-label-md text-on-surface-variant uppercase">
            Onboarding
          </span>
        }
      />

      <main className="relative z-10 flex-1 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl py-gutter-lg md:py-section grid grid-cols-1 lg:grid-cols-12 items-center gap-gutter-xl">
        {/* Left Column: Form */}
        <section className="lg:col-span-6 flex flex-col items-start gap-gutter-md md:gap-gutter-lg order-2 lg:order-1">
          <span className="font-label text-label-md text-primary uppercase">
            {mode === 'signin' ? 'SIGN IN' : 'STEP 2 OF 9'}
          </span>

          <h1 className="font-display text-display-lg-mobile md:text-display-lg text-on-surface text-balance">
            {otpStep ? (
              <>
                Enter your <span className="text-on-surface-variant">6-digit code.</span>
              </>
            ) : mode === 'signin' ? (
              <>
                Welcome back <span className="text-on-surface-variant">to VOXA.</span>
              </>
            ) : (
              <>
                What should I <span className="text-on-surface-variant">call you?</span>
              </>
            )}
          </h1>

          {!otpStep ? (
            <form
              onSubmit={handleRequestOtp}
              className="w-full max-w-md flex flex-col gap-gutter-md md:gap-gutter-lg mt-gutter-xs"
              noValidate
            >
              {mode === 'signup' && (
                <>
                  <BracketInput
                    id="user-name"
                    label="Your name"
                    srOnlyLabel
                    type="text"
                    value={displayName}
                    onChange={(e) => setDisplayName(e.target.value)}
                    placeholder="Enter your name"
                    error={errors.displayName}
                  />

                  <div className="flex flex-col gap-gutter-sm">
                    <label
                      htmlFor="whatsapp-num"
                      className="font-body text-body-md text-on-surface-variant"
                    >
                      WhatsApp number — we&apos;ll reach you here
                    </label>
                    <div className="flex items-center gap-gutter-md border-b border-outline-variant focus-within:border-outline pb-gutter-sm">
                      <select
                        aria-label="WhatsApp country code"
                        value={whatsappCountry}
                        onChange={(e) => setWhatsappCountry(e.target.value)}
                        className="px-gutter-sm py-gutter-xs bg-surface-container border border-outline-variant font-label text-label-md text-primary focus:outline-none focus:border-outline"
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      <input
                        id="whatsapp-num"
                        type="tel"
                        value={whatsappNumber}
                        onChange={(e) => setWhatsappNumber(e.target.value)}
                        placeholder="300 0000000"
                        className="flex-1 bg-transparent border-0 px-0 py-gutter-xs font-body text-body-lg text-on-surface tabular-nums placeholder:text-on-surface-variant focus:outline-none focus:ring-0"
                      />
                    </div>
                    {errors.whatsappNumber && (
                      <p className="font-body text-body-md text-error" role="alert">
                        {errors.whatsappNumber}
                      </p>
                    )}
                  </div>
                </>
              )}

              <BracketInput
                id="user-email"
                label="Email for verification code"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                error={errors.email}
              />

              {mode === 'signup' && (
                <p className="font-body text-body-md text-on-surface-variant">
                  You must be 18 or older to use VOXA.
                </p>
              )}

              {errors.form && (
                <p className="font-body text-body-md text-error" role="alert">
                  {errors.form}
                </p>
              )}

              <div className="pt-gutter-xs">
                <BracketButton
                  type="submit"
                  disabled={submitting}
                  className="w-full sm:w-auto"
                >
                  <span>{submitting ? 'Sending code…' : 'Continue'}</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    arrow_forward
                  </span>
                </BracketButton>
              </div>
            </form>
          ) : (
            <form
              onSubmit={handleVerifyOtp}
              className="w-full max-w-md flex flex-col gap-gutter-md mt-gutter-xs"
              noValidate
            >
              <p className="font-body text-body-md text-on-surface-variant">
                We sent a 6-digit verification code to{' '}
                <span className="text-on-surface">{pendingOtpEmail || email}</span>.
                {!isSupabaseConfigured && (
                  <span className="block mt-1 text-primary">
                    Preview mode: enter any 6 digits (e.g. 123456) to verify.
                  </span>
                )}
              </p>

              <BracketInput
                id="otp-code"
                label="6-digit code"
                type="text"
                inputMode="numeric"
                maxLength={6}
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, ''))}
                placeholder="123456"
                className="tracking-[0.4em] tabular-nums"
                error={errors.otp}
              />

              <div className="flex flex-wrap items-center gap-gutter-md">
                <BracketButton
                  variant="secondary"
                  onClick={() => setOtpStep(false)}
                >
                  Back
                </BracketButton>
                <BracketButton type="submit" disabled={submitting}>
                  <span>{submitting ? 'Verifying…' : 'Verify & Continue'}</span>
                  <span className="material-symbols-outlined text-title-md" aria-hidden="true">
                    check
                  </span>
                </BracketButton>
              </div>
            </form>
          )}
        </section>

        {/* Right Column: Glowing Particle Sphere inside HUD Ring */}
        <section className="lg:col-span-6 flex flex-col items-center justify-center order-1 lg:order-2">
          <HudRing size="lg" active>
            <div className="w-48 h-48 md:w-72 md:h-72 rounded-full overflow-hidden flex items-center justify-center">
              <img
                src={VOXA_IMAGES.particle_sphere}
                alt="Glowing cyan holographic particle sphere"
                className="w-full h-full object-cover mix-blend-lighten"
              />
            </div>
          </HudRing>
        </section>
      </main>

      {/* Bottom HUD Bar */}
      <footer className="relative z-20 w-full max-w-[1280px] mx-auto px-gutter-md md:px-gutter-xl pb-gutter-lg flex flex-wrap items-center justify-between gap-gutter-md">
        <StepProgress currentStep={2} />

        <div className="flex items-center gap-gutter-lg">
          <button
            type="button"
            onClick={() => {
              setOtpStep(false);
              setErrors({});
              setMode(mode === 'signup' ? 'signin' : 'signup');
            }}
            className="font-body text-body-md text-on-surface-variant hover:text-on-surface"
          >
            {mode === 'signup' ? (
              <>
                Already have an account? <span className="text-primary">Sign in</span>
              </>
            ) : (
              <>
                New to VOXA? <span className="text-primary">Create account</span>
              </>
            )}
          </button>
          <MusicToggle />
        </div>
      </footer>
    </VoxaBackground>
  );
}
