import { lazy, Suspense, useEffect, useId, useState } from "react";
import { useLocation, useNavigate } from "react-router";
import { photosOf } from "../data/photos.ts";
import { soundCredits } from "../data/sounds.ts";
import { creditedRecordings } from "../domain/sound/credits.ts";
import { DEFAULT_LOCALE, landmarkScreen, parsePath, pathFor } from "../domain/i18n/locales.ts";
import { cameraCommand } from "../domain/view/keys.ts";
import { graphicsAwake, hasWebGL } from "../platform/webgl.ts";
import { useAppStore } from "../state/store.ts";
import { wantsFrameRate } from "../platform/frameRate.ts";
import { FrameRate } from "../ui/feedback/FrameRate.tsx";
import { Loading } from "../ui/feedback/Loading.tsx";
import { NoWebGL } from "../ui/feedback/NoWebGL.tsx";
import { SceneBoundary } from "../ui/feedback/SceneBoundary.tsx";
import { useMessages } from "../ui/i18n/messages.ts";
import { CityControls } from "../ui/city/CityControls.tsx";
import { AboutView } from "../ui/about/AboutView.tsx";
import { LandmarkView } from "../ui/landmark-view/LandmarkView.tsx";
import { Footer } from "../ui/layout/Footer.tsx";
import { LanguageNotice } from "../ui/layout/LanguageNotice.tsx";
import { TopBar } from "../ui/layout/TopBar.tsx";
import styles from "./Home.module.css";
import { NotFound } from "./NotFound.tsx";

const RECORDINGS = creditedRecordings(soundCredits);

const loadScene = () => import("../scene/Experience.tsx");
const Experience = lazy(loadScene);

export function Home() {
  const { locale, ui } = useMessages();
  const { pathname } = useLocation();
  const { screen } = parsePath(pathname);
  const open = screen?.kind === "landmark" ? screen.id : null;
  const setOpenLandmark = useAppStore((state) => state.setOpenLandmark);
  const requested = useAppStore((state) => state.requestedLandmark);
  const requestLandmark = useAppStore((state) => state.requestLandmark);
  const navigate = useNavigate();
  const [webgl, setWebgl] = useState<boolean | null>(null);
  const keysId = useId();
  const failed = useAppStore((state) => state.sceneStatus === "failed");
  const setSceneStatus = useAppStore((state) => state.setSceneStatus);
  const [attempt, setAttempt] = useState(0);
  const [metered] = useState(wantsFrameRate);
  const requestView = useAppStore((state) => state.requestView);
  const requestMove = useAppStore((state) => state.requestMove);

  useEffect(() => {
    let mounted = true;
    const check = () => {
      if (mounted) setWebgl(hasWebGL());
    };
    Promise.all([loadScene(), graphicsAwake()]).then(check, check);
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    setOpenLandmark(open);
  }, [open, setOpenLandmark]);

  useEffect(() => {
    if (requested === null) return;
    requestLandmark(null);
    if (requested !== open) void navigate(pathFor(locale, landmarkScreen(requested)));
  }, [requested, open, locale, navigate, requestLandmark]);

  if (screen === null) return <NotFound />;

  const title =
    screen.kind === "about"
      ? `${ui.about.title} · ${ui.shortName}`
      : open === null
        ? ui.appName
        : `${ui.places.names[open]} · ${ui.shortName}`;

  return (
    <>
      <title>{title}</title>
      <TopBar />
      <main className={styles.stage}>
        {webgl === false ? (
          <NoWebGL />
        ) : failed ? (
          <NoWebGL
            onRetry={() => {
              setSceneStatus("loading");
              setAttempt((current) => current + 1);
            }}
          />
        ) : (
          <>
            <div
              role="application"
              tabIndex={0}
              aria-label={ui.sceneLabel}
              aria-describedby={keysId}
              className={styles.canvas}
              onKeyDown={(event) => {
                if (event.altKey || event.ctrlKey || event.metaKey) return;
                const command = cameraCommand(event.key);
                if (command === null) return;
                event.preventDefault();
                if (command.kind === "move") requestMove(command.right, command.forward);
                else requestView(command.kind);
              }}
            >
              <p id={keysId} className="visually-hidden">
                {ui.sceneKeys}
              </p>
              <SceneBoundary key={attempt}>
                <Suspense fallback={null}>{webgl && <Experience />}</Suspense>
              </SceneBoundary>
            </div>
            <Loading />
          </>
        )}
        {screen.kind === "about" ? (
          <AboutView photosOf={photosOf} recordings={RECORDINGS} />
        ) : open === null ? (
          <CityControls />
        ) : (
          <LandmarkView id={open} photos={photosOf(open)} />
        )}
      </main>
      {locale === DEFAULT_LOCALE && <LanguageNotice />}
      {screen.kind === "home" && <Footer />}
      {metered && <FrameRate />}
    </>
  );
}
