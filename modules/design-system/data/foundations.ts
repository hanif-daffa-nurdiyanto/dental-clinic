const colorSamples = [
  { name: "Brand", token: "brand", className: "bg-brand" },
  { name: "Accent", token: "accent", className: "bg-accent" },
  { name: "Brand subtle", token: "brand-subtle", className: "bg-brand-subtle" },
  { name: "Brand muted", token: "brand-muted", className: "bg-brand-muted" },
  { name: "App", token: "app", className: "bg-app" },
  { name: "Surface", token: "surface", className: "bg-surface" },
  { name: "Muted", token: "muted", className: "bg-muted" },
  { name: "Inverse", token: "inverse", className: "bg-inverse" },
  { name: "Text primary", token: "foreground", className: "bg-foreground" },
  { name: "Text secondary", token: "secondary", className: "bg-secondary" },
  { name: "Border", token: "line", className: "bg-line" },
  { name: "Success", token: "success", className: "bg-success" },
  { name: "Warning", token: "warning", className: "bg-warning" },
  { name: "Danger", token: "danger", className: "bg-danger" },
  { name: "Info", token: "info", className: "bg-info" },
] as const;

const typographySamples = [
  { name: "Heading / H3", detail: "18 / 26 · 600", className: "text-heading-3" },
  { name: "Title", detail: "16 / 24 · 600", className: "text-title" },
  { name: "Body / L", detail: "16 / 26 · 400", className: "text-body-l" },
  { name: "Body / M", detail: "14 / 22 · 400", className: "text-body-m" },
  { name: "Body / S", detail: "13 / 20 · 400", className: "text-body-s" },
  { name: "Label / M", detail: "14 / 20 · 500", className: "text-label-m" },
  { name: "Label / S", detail: "12 / 16 · 500", className: "text-label-s" },
  { name: "Button / M", detail: "15 / 20 · 500", className: "text-button-m" },
  { name: "Button / S", detail: "13 / 18 · 500", className: "text-button-s" },
  { name: "Caption", detail: "12 / 16 · 400", className: "text-caption" },
  { name: "Overline", detail: "11 / 16 · 600", className: "text-overline" },
  { name: "Number / L", detail: "28 / 32 · 600", className: "text-number-l" },
] as const;

const spacingSamples = [
  { label: "6", className: "w-1.5" },
  { label: "8", className: "w-2" },
  { label: "12", className: "w-3" },
  { label: "16", className: "w-4" },
  { label: "20", className: "w-5" },
] as const;

export { colorSamples, typographySamples, spacingSamples };
