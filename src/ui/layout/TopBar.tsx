import { useEffect, useId, useRef, useState } from "react";
import { Link, useLocation, useNavigate } from "react-router";
import { ABOUT, homePath, parsePath, pathFor } from "../../domain/i18n/locales.ts";
import { useAppStore } from "../../state/store.ts";
import controls from "../controls/controls.module.css";
import { useMessages } from "../i18n/messages.ts";
import { LandmarksMenu } from "./LandmarksMenu.tsx";
import { LanguageMenu } from "./LanguageMenu.tsx";
import { CoriaClock } from "./CoriaClock.tsx";
import { FiestaSwitch } from "./FiestaSwitch.tsx";
import { LightingSwitch } from "./LightingSwitch.tsx";
import { SoundSwitch } from "./SoundSwitch.tsx";
import styles from "./TopBar.module.css";

export function TopBar() {
  const { locale, ui } = useMessages();
  const { pathname, key } = useLocation();
  const navigate = useNavigate();
  const kind = parsePath(pathname).screen?.kind ?? "home";
  const away = kind !== "home";
  const requestView = useAppStore((state) => state.requestView);
  const [menuAt, setMenuAt] = useState<string | null>(null);
  const menuOpen = menuAt === key;
  const controlsRef = useRef<HTMLDivElement>(null);
  const toggleRef = useRef<HTMLButtonElement>(null);
  const navId = useId();
  const home = homePath(locale);

  useEffect(() => {
    if (!menuOpen) return;
    const outside = (event: PointerEvent) => {
      if (!(event.target instanceof Node) || controlsRef.current?.contains(event.target) !== true)
        setMenuAt(null);
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      event.preventDefault();
      setMenuAt(null);
      toggleRef.current?.focus();
    };
    document.addEventListener("pointerdown", outside);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("pointerdown", outside);
      document.removeEventListener("keydown", escape);
    };
  }, [menuOpen]);

  return (
    <header className={styles.bar} data-away={away}>
      <div className={styles.brandArea}>
        {away && (
          <Link to={home} className={`${controls.item} ${styles.back}`}>
            <span aria-hidden="true">←</span>
            <span className={styles.backLabel}>{ui.landmark.back}</span>
          </Link>
        )}
        <div className={styles.brand} data-compact={away}>
          <h1 className={styles.title}>
            <span className={styles.town}>{ui.brand.place}</span>
            <span className={styles.visuallyHidden}>, </span>
            <span className={styles.subtitle}>{ui.brand.subtitle}</span>
          </h1>
          <CoriaClock className={styles.narrowClock} />
        </div>
      </div>
      <div ref={controlsRef} className={styles.controls}>
        <button
          ref={toggleRef}
          type="button"
          className={`${controls.round} ${styles.menuToggle}`}
          aria-expanded={menuOpen}
          aria-controls={navId}
          aria-label={ui.nav.menu}
          onClick={() => {
            setMenuAt(menuOpen ? null : key);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d={menuOpen ? "M6 6l12 12M18 6L6 18" : "M4 7h16M4 12h16M4 17h16"} />
          </svg>
        </button>
        <nav id={navId} aria-label={ui.nav.label} className={styles.nav} data-open={menuOpen}>
          <ul className={`${controls.pill} ${styles.navList}`}>
            <li className={styles.exploreItem}>
              <Link to={home} className={controls.item} aria-current={kind === "home" ? "page" : undefined}>
                {ui.nav.explore}
              </Link>
            </li>
            <li>
              <LandmarksMenu />
            </li>
            <li>
              <Link
                to={pathFor(locale, ABOUT)}
                className={controls.item}
                aria-current={kind === "about" ? "page" : undefined}
              >
                {ui.nav.about}
              </Link>
            </li>
            <li>
              <FiestaSwitch
                onToggle={() => {
                  setMenuAt(null);
                }}
              />
            </li>
            <li className={styles.menuSoundItem}>
              <SoundSwitch inMenu />
            </li>
          </ul>
        </nav>
        <div className={controls.pill}>
          <LanguageMenu />
        </div>
        <LightingSwitch />
        <SoundSwitch />
        <button
          type="button"
          className={`${controls.round} ${styles.reset}`}
          data-place={away}
          aria-label={ui.view.reset}
          title={ui.view.reset}
          onClick={() => {
            if (!away) requestView("reset");
            else void navigate(home);
          }}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
            <path d="M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v3.7h3.7" />
          </svg>
        </button>
      </div>
    </header>
  );
}
