import { Link, useLocation } from "react-router";
import { LANGUAGE_NAMES } from "../../content/messages.ts";
import { LANGUAGE_TAGS, LOCALES, translatePath } from "../../domain/i18n/locales.ts";
import { storeLanguage } from "../../platform/language.ts";
import { Dropdown } from "../controls/Dropdown.tsx";
import { useMessages } from "../i18n/messages.ts";
import styles from "./TopBar.module.css";

export function LanguageMenu() {
  const { locale, ui } = useMessages();
  const { pathname } = useLocation();

  return (
    <nav aria-label={ui.language.label} className={styles.languages}>
      <Dropdown
        align="end"
        label={
          <>
            {locale}
            <span className={styles.visuallyHidden}>
              , {ui.language.label}: {LANGUAGE_NAMES[locale]}
            </span>
          </>
        }
      >
        {(close) => (
          <ul className={styles.places}>
            {LOCALES.map((option) => (
              <li key={option}>
                <Link
                  className={styles.place}
                  to={translatePath(pathname, option)}
                  lang={LANGUAGE_TAGS[option]}
                  hrefLang={LANGUAGE_TAGS[option]}
                  aria-current={option === locale ? "page" : undefined}
                  onClick={() => {
                    storeLanguage(option);
                    close();
                  }}
                >
                  <span className={styles.placeNumber} aria-hidden="true">
                    {option}
                  </span>
                  <span className={styles.placeName}>{LANGUAGE_NAMES[option]}</span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </Dropdown>
    </nav>
  );
}
