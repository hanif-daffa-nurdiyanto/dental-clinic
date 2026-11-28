import { useEffect, useRef, useState } from "react";
import { settingsSections, type SettingsSection } from "../data/settings-data";

const useSettingsNavigation = () => {
  const [active, setActive] = useState<SettingsSection>("personal-details");
  const navigation = useRef<HTMLDivElement>(null);
  const clickedTarget = useRef<{ section: SettingsSection; scrollY: number } | null>(null);

  const getFocusOffset = () => {
    const chrome = window.innerWidth >= 1024 ? 100 : 72 + (navigation.current?.offsetHeight ?? 68) + 16;
    return chrome + Math.min(160, (window.innerHeight - chrome) * 0.2);
  };
  const onNavigate = (section: SettingsSection) => {
    const element = document.getElementById(section);
    if (!element) return;
    window.history.replaceState(window.history.state, "", `#${section}`);
    window.scrollTo({ top: window.scrollY + element.getBoundingClientRect().top - getFocusOffset() + 1, behavior: "instant" });
    clickedTarget.current = { section, scrollY: window.scrollY };
    setActive(section);
  };

  useEffect(() => {
    let frame = 0;
    const update = () => {
      // Keep an explicit selection stable when a short section reaches the scroll limit.
      if (clickedTarget.current && Math.abs(window.scrollY - clickedTarget.current.scrollY) < 1) {
        setActive(clickedTarget.current.section);
        return;
      }
      clickedTarget.current = null;
      const chrome = window.innerWidth >= 1024 ? 100 : 72 + (navigation.current?.offsetHeight ?? 68) + 16;
      const offset = chrome + Math.min(160, (window.innerHeight - chrome) * 0.2);
      const sections = settingsSections.map((section) => ({ ...section, element: document.getElementById(section.id) }));
      const current = sections.filter((section) => section.element && section.element.getBoundingClientRect().top <= offset + 1).at(-1);
      const atBottom = window.scrollY > 0 && window.scrollY + window.innerHeight >= document.documentElement.scrollHeight - 2;
      setActive(atBottom ? "privacy-data" : current?.id ?? "personal-details");
    };
    const scheduleUpdate = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(update);
    };
    scheduleUpdate();
    window.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", scheduleUpdate);
    const observer = new ResizeObserver(scheduleUpdate);
    observer.observe(document.documentElement);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", scheduleUpdate);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    const link = navigation.current?.querySelector<HTMLAnchorElement>(`a[href="#${active}"]`);
    const list = link?.closest("ul");
    if (!link || !list || window.innerWidth >= 1024) return;
    const linkRect = link.getBoundingClientRect();
    const listRect = list.getBoundingClientRect();
    if (linkRect.left < listRect.left || linkRect.right > listRect.right) list.scrollTo({ left: link.offsetLeft - list.offsetLeft - (list.clientWidth - link.offsetWidth) / 2, behavior: "instant" });
  }, [active]);

  return { active, navigation, onNavigate };
};

export { useSettingsNavigation };
