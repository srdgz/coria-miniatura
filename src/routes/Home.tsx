import { lazy, Suspense, useEffect, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { photosOf } from "../data/photos.ts";
import { DEFAULT_LOCALE, landmarkScreen, parsePath, pathFor } from "../domain/i18n/locales.ts";
import { hasWebGL } from "../platform/webgl.ts";
import { useAppStore } from "../state/store.ts";
import { Loading } from "../ui/feedback/Loading.tsx";
import { NoWebGL } from "../ui/feedback/NoWebGL.tsx";
import { SceneBoundary } from "../ui/feedback/SceneBoundary.tsx";
import { useMessages } from "../ui/i18n/messages.ts";
import { CityControls } from "../ui/city/CityControls.tsx";
import { LandmarkView } from "../ui/landmark-view/LandmarkView.tsx";
import { Footer } from "../ui/layout/Footer.tsx";
import { LanguageNotice } from "../ui/layout/LanguageNotice.tsx";
import { TopBar } from "../ui/layout/TopBar.tsx";
import styles from "./Home.module.css";
import { NotFound } from "./NotFound.tsx";

const Experience = lazy(() => import("../scene/Experience.tsx"));

export function Home() {
  const { locale, ui } = useMessages();
  const { pathname } = useLocation();
  const { screen } = parsePath(pathname);
  const open = screen?.kind === "landmark" ? screen.id : null;
  const setOpenLandmark = useAppStore((state) => state.setOpenLandmark);
  const requested = useAppStore((state) => state.requestedLandmark);
  const requestLandmark = useAppStore((state) => state.requestLandmark);
  const navigate = useNavigate();
  const [webgl] = useState(hasWebGL);

  useEffect(() => {
    setOpenLandmark(open);
  }, [open, setOpenLandmark]);

  useEffect(() => {
    if (requested === null) return;
    requestLandmark(null);
    if (requested !== open) void navigate(pathFor(locale, landmarkScreen(requested)));
  }, [requested, open, locale, navigate, requestLandmark]);

  if (screen === null) return <NotFound />;

  return (
    <>
      <title>{open === null ? ui.appName : `${ui.places.names[open]} · ${ui.shortName}`}</title>
      <TopBar />
      <main className={styles.stage}>
        {webgl ? (
          <>
            <div role="img" aria-label={ui.sceneLabel} className={styles.canvas}>
              <SceneBoundary>
                <Suspense fallback={null}>
                  <Experience />
                </Suspense>
              </SceneBoundary>
            </div>
            <Loading />
          </>
        ) : (
          <NoWebGL />
        )}
        {open === null ? <CityControls /> : <LandmarkView id={open} photos={photosOf(open)} />}
      </main>
      {locale === DEFAULT_LOCALE && <LanguageNotice />}
      {open === null && <Footer />}
    </>
  );
}
