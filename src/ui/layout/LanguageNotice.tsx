import { useEffect, useState } from "react";
import { Link } from "react-router";
import { loadMessages, type UiMessages } from "../../content/messages.ts";
import { LANGUAGE_TAGS, homePath, suggestLocale, type Locale } from "../../domain/i18n/locales.ts";
import { preferredLanguages, storeLanguage, storedLanguage } from "../../platform/language.ts";
import { useMessages } from "../i18n/messages.ts";
import styles from "./LanguageNotice.module.css";

type Suggestion = { readonly locale: Locale; readonly ui: UiMessages };

export function LanguageNotice() {
  const { locale } = useMessages();
  const [suggestion, setSuggestion] = useState<Suggestion | null>(null);

  useEffect(() => {
    const target = suggestLocale({
      current: locale,
      stored: storedLanguage(),
      preferred: preferredLanguages(),
    });
    if (target === null) return;
    let active = true;
    void loadMessages(target).then((ui) => {
      if (active) setSuggestion({ locale: target, ui });
    });
    return () => {
      active = false;
    };
  }, [locale]);

  if (suggestion === null) return null;
  const texts = suggestion.ui.languageNotice;

  return (
    <aside className={styles.notice} lang={LANGUAGE_TAGS[suggestion.locale]} aria-label={texts.text}>
      <p className={styles.text}>{texts.text}</p>
      <Link
        className={styles.accept}
        to={homePath(suggestion.locale)}
        hrefLang={LANGUAGE_TAGS[suggestion.locale]}
        onClick={() => {
          storeLanguage(suggestion.locale);
        }}
      >
        {texts.accept}
      </Link>
      <button
        type="button"
        className={styles.dismiss}
        onClick={() => {
          storeLanguage(locale);
          setSuggestion(null);
        }}
      >
        {texts.dismiss}
      </button>
    </aside>
  );
}
