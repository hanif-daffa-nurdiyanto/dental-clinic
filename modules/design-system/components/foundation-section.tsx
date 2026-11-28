import type { ReactNode } from "react";

type FoundationSectionProps = {
  id: string;
  title: string;
  description: string;
  children: ReactNode;
};

const FoundationSection = ({ id, title, description, children }: FoundationSectionProps) => (
  <section id={id} aria-labelledby={`${id}-title`} className="scroll-mt-8 rounded-control border border-line bg-surface p-5 sm:p-8">
    <div className="mb-6 space-y-1">
      <h2 id={`${id}-title`} className="text-heading-3">{title}</h2>
      <p className="text-body-m text-secondary">{description}</p>
    </div>
    {children}
  </section>
);

export { FoundationSection };
