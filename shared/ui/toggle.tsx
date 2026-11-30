import Image from "next/image";

type ToggleProps = { label: string; checked: boolean; onChange: (checked: boolean) => void; disabled?: boolean };

const Toggle = ({ label, checked, onChange, disabled = false }: ToggleProps) => (
  <button type="button" role="switch" disabled={disabled} aria-label={label} aria-checked={checked} onClick={() => onChange(!checked)} className="shrink-0 rounded-full focus-visible:shadow-focus focus-visible:outline-2 focus-visible:outline-line-brand disabled:opacity-60">
    <Image src={`/booking/toggle-${checked ? "on" : "off"}.svg`} alt="" width={40} height={24} />
  </button>
);

export { Toggle };
export type { ToggleProps };
