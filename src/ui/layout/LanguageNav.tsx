import { Link, useLocation } from "react-router";
import { LANGUAGE_NAMES } from "../../content/messages.ts";
import { LANGUAGE_TAGS, LOCALES, translatePath } from "../../domain/i18n/locales.ts";
import { storeLanguage } from "../../platform/language.ts";
import { useMessages } from "../i18n/messages.ts";
import styles from "./Header.module.css";

export function LanguageNav() {
  const { locale, ui } = useMessages();
  const { pathname } = useLocation();

  return (
    <nav aria-label={ui.language.label} className={styles.languages}>
      <ul className={styles.languageList}>
        {LOCALES.map((option) => (
          <li key={option}>
            <Link
              className={styles.language}
              to={translatePath(pathname, option)}
              lang={LANGUAGE_TAGS[option]}
              hrefLang={LANGUAGE_TAGS[option]}
              aria-current={option === locale ? "page" : undefined}
              onClick={() => {
                storeLanguage(option);
              }}
            >
              {LANGUAGE_NAMES[option]}
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
