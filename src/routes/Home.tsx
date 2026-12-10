import { lazy, Suspense, useState } from "react";
import { ui } from "../content/es/ui.ts";
import { hasWebGL } from "../platform/webgl.ts";
import { Loading } from "../ui/feedback/Loading.tsx";
import { NoWebGL } from "../ui/feedback/NoWebGL.tsx";
import { SceneBoundary } from "../ui/feedback/SceneBoundary.tsx";
import { Footer } from "../ui/layout/Footer.tsx";
import { Header } from "../ui/layout/Header.tsx";
import styles from "./Home.module.css";

const Experience = lazy(() => import("../scene/Experience.tsx"));

export function Home() {
  const [webgl] = useState(hasWebGL);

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
                  <Experience />
                </Suspense>
              </SceneBoundary>
            </div>
            <Loading />
          </>
        ) : (
          <NoWebGL />
        )}
      </main>
      <Footer />
    </>
  );
}
