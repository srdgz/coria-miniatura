import { lazy, Suspense, useMemo, useState } from "react";
import { DEFAULT_LOCALE } from "../domain/i18n/locales.ts";
import { hasWebGL } from "../platform/webgl.ts";
import { Loading } from "../ui/feedback/Loading.tsx";
import { NoWebGL } from "../ui/feedback/NoWebGL.tsx";
import { SceneBoundary } from "../ui/feedback/SceneBoundary.tsx";
import { useMessages } from "../ui/i18n/messages.ts";
import { Footer } from "../ui/layout/Footer.tsx";
import { Header } from "../ui/layout/Header.tsx";
import { LanguageNotice } from "../ui/layout/LanguageNotice.tsx";
import { PlacesPanel } from "../ui/places-list/PlacesPanel.tsx";
import styles from "./Home.module.css";

const Experience = lazy(() => import("../scene/Experience.tsx"));

export function Home() {
  const { locale, ui } = useMessages();
  const [webgl] = useState(hasWebGL);
  const texts = useMemo(() => ({ title: ui.appName, ...ui.map }), [ui]);

  return (
    <>
      <title>{ui.appName}</title>
      <Header />
      <main className={styles.stage}>
        {webgl ? (
          <>
            <div role="img" aria-label={ui.sceneLabel} className={styles.canvas}>
              <SceneBoundary>
                <Suspense fallback={null}>
                  <Experience texts={texts} />
                </Suspense>
              </SceneBoundary>
            </div>
            <Loading />
          </>
        ) : (
          <NoWebGL />
        )}
        <PlacesPanel />
      </main>
      {locale === DEFAULT_LOCALE && <LanguageNotice />}
      <Footer />
    </>
  );
}
