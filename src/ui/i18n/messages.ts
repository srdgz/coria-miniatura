import { createContext, use } from "react";
import { DEFAULT_LOCALE, type Locale } from "../../domain/i18n/locales.ts";
import { SPANISH, type UiMessages } from "../../content/messages.ts";

export type Messages = { readonly locale: Locale; readonly ui: UiMessages };

export const MessagesContext = createContext<Messages>({ locale: DEFAULT_LOCALE, ui: SPANISH });

export function useMessages(): Messages {
  return use(MessagesContext);
}
