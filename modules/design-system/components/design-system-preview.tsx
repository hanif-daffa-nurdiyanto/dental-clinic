import { Badge, badgeTones, Button, Input } from "@/shared/ui";
import { colorSamples, spacingSamples, typographySamples } from "../data/foundations";
import { FoundationSection } from "./foundation-section";

const DesignSystemPreview = () => (
  <main className="mx-auto w-full max-w-6xl space-y-6 px-4 py-8 sm:px-8 sm:py-12">
    <header className="flex flex-col items-start gap-6 rounded-control bg-brand p-6 text-on-brand sm:p-10">
      <p className="text-overline text-inverse-secondary">DENTAL CLINIC · UI FOUNDATIONS</p>
      <div className="space-y-3">
        <h1 className="text-number-l">Design system</h1>
        <p className="max-w-xl text-body-l text-inverse-secondary">A shared foundation for a calmer patient experience. Typography, colors, and components from the patient portal UI kit.</p>
      </div>
      <nav aria-label="Design system sections" className="flex flex-wrap gap-x-5 gap-y-3 text-label-m">
        {["Colors", "Typography", "Spacing", "Buttons", "Inputs", "Badges"].map((label) => (
          <a key={label} href={`#${label.toLowerCase()}`} className="rounded-control-sm underline-offset-4 hover:underline focus-visible:outline-2 focus-visible:outline-accent">{label}</a>
        ))}
      </nav>
    </header>

    <FoundationSection id="colors" title="Colors" description="Semantic tokens keep colors consistent across every feature.">
      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-5">
        {colorSamples.map((color) => (
          <div key={color.token} className="space-y-2">
            <div className={`h-20 rounded-control-sm border border-line ${color.className}`} />
            <p className="text-label-m">{color.name}</p>
            <code className="block break-all text-caption text-tertiary">--color-{color.token}</code>
          </div>
        ))}
      </div>
    </FoundationSection>

    <FoundationSection id="typography" title="Typography" description="Geist · sizes and line heights in pixels · weight shown after the dot.">
      <div className="divide-y divide-line">
        {typographySamples.map((sample) => (
          <div key={sample.name} className="grid gap-3 py-4 sm:grid-cols-3 sm:items-center">
            <div><p className="text-label-m">{sample.name}</p><p className="text-caption text-tertiary">{sample.detail}</p></div>
            <p className={`wrap-break-word ${sample.className}`}>{sample.name === "Number / L" ? "28" : "Your smile, in good hands."}</p>
            <code className="break-all text-caption text-tertiary sm:text-right">{sample.className}</code>
          </div>
        ))}
      </div>
    </FoundationSection>

    <FoundationSection id="spacing" title="Spacing & shape" description="Figma spacing uses Tailwind’s existing scale. Control corners are 8px or 12px; badges use a pill radius.">
      <div className="flex flex-wrap items-end gap-8">
        {spacingSamples.map((sample) => <div key={sample.label} className="space-y-2"><div className={`h-8 rounded-sm bg-brand ${sample.className}`} /><p className="text-caption text-tertiary">{sample.label}px</p></div>)}
        <div className="rounded-control-sm border border-line px-4 py-2 text-caption">8px</div>
        <div className="rounded-control border border-line px-4 py-2 text-caption">12px</div>
        <div className="rounded-pill border border-line px-4 py-2 text-caption">Pill</div>
      </div>
    </FoundationSection>

    <FoundationSection id="buttons" title="Buttons" description="Five variants · three sizes · native disabled state. Use one primary action per view.">
      <div className="space-y-5">
        {(["primary", "secondary", "soft", "ghost", "danger"] as const).map((variant) => (
          <div key={variant} className="flex flex-wrap items-center gap-6">
            <span className="w-full text-label-m capitalize sm:w-20">{variant}</span>
            {(["lg", "md", "sm"] as const).map((size) => <Button key={size} variant={variant} size={size}>Button</Button>)}
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-6"><span className="w-full text-label-m sm:w-20">Disabled</span>{(["lg", "md", "sm"] as const).map((size) => <Button key={size} size={size} disabled>Button</Button>)}</div>
      </div>
    </FoundationSection>

    <FoundationSection id="inputs" title="Inputs" description="Visible labels, native keyboard focus, linked helper messages, and error states. Click or tab into a field to inspect its focus ring.">
      <div className="grid items-start gap-6 md:grid-cols-3">
        <Input label="Default" placeholder="Placeholder" />
        <Input label="With helper" placeholder="Placeholder" helperText="Helper text" />
        <Input label="Filled" defaultValue="Andrea Santos" />
        <Input label="Error" defaultValue="Placeholder" error="Helper text" />
        <Input label="Disabled" placeholder="Placeholder" disabled />
        <Input label="Email address" type="email" placeholder="you@example.com" autoComplete="email" />
      </div>
    </FoundationSection>

    <FoundationSection id="badges" title="Badges" description="Six status tones, using the original 6px Figma dot assets.">
      <div className="flex flex-wrap gap-4">{badgeTones.map((tone) => <Badge key={tone} tone={tone}>{tone.charAt(0).toUpperCase() + tone.slice(1)}</Badge>)}</div>
    </FoundationSection>
    <p className="text-caption text-tertiary">Foundation preview · full patient portal screens will be built from these shared tokens and components.</p>
  </main>
);

export { DesignSystemPreview };
