import { useEffect, useState } from "react";
import { CaseList } from "./pages/CaseList";
import { CaseView } from "./pages/CaseView";
import { Learn } from "./pages/Learn";
import { LessonPage } from "./pages/LessonPage";
import { SceneGallery } from "./pages/SceneGallery";
import { Home } from "./pages/Home";
import { MissionView } from "./pages/MissionView";
import { HealthBanner } from "./components/HealthBanner";

type Route =
  | { page: "list" }
  | { page: "case"; id: string }
  | { page: "learn" }
  | { page: "lesson"; id: string }
  | { page: "scenes" }
  | { page: "home" }
  | { page: "mission"; level: 1 | 2 | 3 };

function parseHash(): Route {
  const h = location.hash;
  let m = h.match(/^#\/caso\/([a-z0-9-]+)/);
  if (m?.[1]) return { page: "case", id: m[1] };
  m = h.match(/^#\/aprender\/([a-z0-9-]+)/);
  if (m?.[1]) return { page: "lesson", id: m[1] };
  if (h.startsWith("#/aprender")) return { page: "learn" };
  if (h.startsWith("#/motor")) return { page: "scenes" };
  m = h.match(/^#\/desafio\/([123])/);
  if (m?.[1]) return { page: "mission", level: Number(m[1]) as 1 | 2 | 3 };
  if (h.startsWith("#/casos")) return { page: "list" };
  return { page: "home" };
}


export function App() {
  const [route, setRoute] = useState<Route>(parseHash);

  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  return (
    <div className="flex h-full flex-col">
      <HealthBanner />
      <main className="min-h-0 flex-1">
        {route.page === "list" && <CaseList />}
        {route.page === "case" && <CaseView key={route.id} caseId={route.id} />}
        {route.page === "learn" && <Learn />}
        {route.page === "lesson" && <LessonPage key={route.id} lessonId={route.id} />}
        {route.page === "scenes" && <SceneGallery />}
        {route.page === "home" && <Home />}
        {route.page === "mission" && <MissionView key={route.level} level={route.level} />}
      </main>
    </div>
  );
}
