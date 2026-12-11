import type { ReactNode } from "react";
import { createMemoryRouter, RouterProvider } from "react-router";
import { render } from "vitest-browser-react";
import { loadMessages } from "../../content/messages.ts";
import type { Locale } from "../../domain/i18n/locales.ts";
import { MessagesContext } from "./messages.ts";

export async function inLocale(locale: Locale, path: string, children: ReactNode) {
  const ui = await loadMessages(locale);
  const router = createMemoryRouter(
    [{ path: "*", element: <MessagesContext value={{ locale, ui }}>{children}</MessagesContext> }],
    { initialEntries: [path] },
  );
  return render(<RouterProvider router={router} />);
}
