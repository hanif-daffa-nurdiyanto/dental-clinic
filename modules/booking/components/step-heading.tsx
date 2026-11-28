const StepHeading = ({ number, children }: { number: number; children: React.ReactNode }) => (
  <span className="flex items-center gap-2.5"><span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-brand text-label-s text-on-brand">{number}</span><span className="text-title">{children}</span></span>
);

export { StepHeading };
