const SkeletonCard = ({ compact = false }: { compact?: boolean }) => (
  <div className="space-y-4 rounded-card border border-line bg-surface p-5 sm:p-6">
    <div className="h-5 w-2/5 rounded-control bg-muted" />
    <div className="h-4 w-3/4 rounded-control bg-muted" />
    {!compact && (
      <>
        <div className="h-4 w-1/2 rounded-control bg-muted" />
        <div className="mt-6 h-10 w-32 rounded-control bg-muted" />
      </>
    )}
  </div>
);
const PortalContentSkeleton = ({
  variant = "page",
}: {
  variant?: "page" | "list" | "profile" | "booking";
}) => (
  <main
    id="main-content"
    aria-busy="true"
    data-portal-skeleton={variant}
    className="space-y-6 px-4 pt-7 pb-24 sm:px-6 xl:px-10"
  >
    <p role="status" className="sr-only">
      Loading page content…
    </p>
    <div aria-hidden="true" className="space-y-6 motion-safe:animate-pulse">
      <div className="space-y-3">
        <div className="h-9 w-2/5 rounded-control bg-muted" />
        <div className="h-4 w-3/5 rounded-control bg-muted" />
      </div>
      {variant === "profile" && (
        <div className="grid gap-4 rounded-card bg-brand-subtle p-5 md:grid-cols-3">
          {[1, 2, 3].map((item) => (
            <SkeletonCard key={item} compact />
          ))}
        </div>
      )}
      <div
        className={`grid items-start gap-6 ${variant === "booking" ? "md:grid-cols-[280px_minmax(0,1fr)]" : "min-[90rem]:grid-cols-[minmax(0,1fr)_340px]"}`}
      >
        <div className="space-y-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard compact />
        </div>
        <div className="space-y-4">
          <div className="h-64 rounded-card border border-line bg-surface" />
          <SkeletonCard compact />
        </div>
      </div>
    </div>
  </main>
);

export { PortalContentSkeleton };
