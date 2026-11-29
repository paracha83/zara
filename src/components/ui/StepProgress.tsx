interface StepProgressProps {
  currentStep: number;
  totalSteps?: number;
}

export function StepProgress({
  currentStep,
  totalSteps = 9,
}: StepProgressProps) {
  return (
    <div
      className="flex items-center gap-gutter-xs"
      role="progressbar"
      aria-label={`Step ${currentStep} of ${totalSteps}`}
      aria-valuenow={currentStep}
      aria-valuemin={1}
      aria-valuemax={totalSteps}
    >
      {Array.from({ length: totalSteps }).map((_, i) => {
        const idx = i + 1;
        const isCurrent = idx === currentStep;
        const isCompleted = idx < currentStep;
        return (
          <span
            key={idx}
            className={`w-4 sm:w-6 h-1.5 transition-all duration-state-change ${
              isCurrent
                ? 'bg-primary shadow-[0_0_8px_rgba(63,208,224,0.8)]'
                : isCompleted
                  ? 'bg-primary/70'
                  : 'bg-surface-container-high'
            }`}
          />
        );
      })}
    </div>
  );
}
