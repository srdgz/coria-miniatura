import { useEffect, useMemo } from "react";
import { Outlet, useLoaderData, useLocation } from "react-router";
import type { UiMessages } from "../content/messages.ts";
import { LANGUAGE_TAGS, parsePath } from "../domain/i18n/locales.ts";
import { MessagesContext } from "../ui/i18n/messages.ts";

export function LocaleLayout() {
  const ui = useLoaderData<UiMessages>();
  const { pathname } = useLocation();
  const { locale } = parsePath(pathname);
  const messages = useMemo(() => ({ locale, ui }), [locale, ui]);

  useEffect(() => {
    document.documentElement.lang = LANGUAGE_TAGS[locale];
  }, [locale]);

  return (
    <MessagesContext value={messages}>
      <Outlet />
    </MessagesContext>
  );
}
