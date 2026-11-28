import { settingsSections, type SettingsSection } from "../data/settings-data";
import { SettingsIcon } from "./settings-icon";

const SettingsNavigation = ({ active, onNavigate }: { active: SettingsSection; onNavigate: (section: SettingsSection) => void }) => (
  <nav aria-label="Settings sections" className="rounded-card border border-line bg-surface p-3"><ul className="flex gap-0.5 overflow-x-auto lg:flex-col">{settingsSections.map((section) => <li key={section.id} className="shrink-0"><a href={`#${section.id}`} aria-current={active === section.id ? "location" : undefined} onClick={(event) => { event.preventDefault(); onNavigate(section.id); }} className={`flex h-10.5 items-center gap-2.5 whitespace-nowrap rounded-control px-3 text-body-m ${active === section.id ? "bg-brand-subtle font-medium text-brand-foreground" : "text-secondary hover:bg-subtle"}`}><SettingsIcon name={section.icon} active={active === section.id} />{section.label}</a></li>)}</ul></nav>
);

export { SettingsNavigation };
