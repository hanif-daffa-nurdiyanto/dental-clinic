import "./booking-success-mark.css";

const BookingSuccessMark = () => (
  <div aria-hidden="true" className="relative flex size-26 items-center justify-center">
    <span className="booking-success-halo absolute inset-0 rounded-full bg-accent-subtle" />
    <span className="booking-success-circle relative flex size-18 items-center justify-center rounded-full bg-accent">
      <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
        <path d="M7.08333 17.7083L13.4583 24.0833L26.9167 10.625" pathLength="1" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" className="booking-success-check text-inverse" />
      </svg>
    </span>
  </div>
);

export { BookingSuccessMark };
