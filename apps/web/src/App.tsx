import { useEffect, useState } from "react";
import { CaseList } from "./pages/CaseList";
import { CaseView } from "./pages/CaseView";
import { Learn } from "./pages/Learn";
import { LessonPage } from "./pages/LessonPage";
import { SceneGallery } from "./pages/SceneGallery";
import { Logo } from "./components/Logo";
import { HealthBanner } from "./components/HealthBanner";

type Route =
  | { page: "list" }
  | { page: "case"; id: string }
  | { page: "learn" }
  | { page: "lesson"; id: string }
  | { page: "scenes" };

function parseHash(): Route {
  const h = location.hash;
  let m = h.match(/^#\/caso\/([a-z0-9-]+)/);
  if (m?.[1]) return { page: "case", id: m[1] };
  m = h.match(/^#\/aprender\/([a-z0-9-]+)/);
  if (m?.[1]) return { page: "lesson", id: m[1] };
  if (h.startsWith("#/aprender")) return { page: "learn" };
  if (h.startsWith("#/motor")) return { page: "scenes" };
  return { page: "list" };
}

const NAV = [
  { href: "#/", label: "Casos", match: (r: Route) => r.page === "list" || r.page === "case" },
  { href: "#/aprender", label: "Aprender", match: (r: Route) => r.page === "learn" || r.page === "lesson" },
];

export function App() {
  const [route, setRoute] = useState<Route>(parseHash);

  useEffect(() => {
    const onHash = () => setRoute(parseHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  return (
    <div className="flex h-full flex-col">
      <header className="flex h-14 shrink-0 items-center gap-6 border-b border-line px-5">
        <a href="#/" className="flex items-center gap-2.5 rounded-lg" aria-label="Homelab Sim, início">
          <Logo className="size-8" />
          <span className="text-[15px] font-semibold tracking-[-0.01em]">Homelab Sim</span>
        </a>
        <nav aria-label="Seções" className="flex items-center gap-1">
          {NAV.map((n) => {
            const active = n.match(route);
            return (
              <a
                key={n.href}
                href={n.href}
                aria-current={active ? "page" : undefined}
                className={`rounded-full px-3 py-1.5 text-[14px] transition ${
                  active ? "bg-bench font-medium text-ink ring-1 ring-line" : "text-ink/65 hover:text-ink"
                }`}
              >
                {n.label}
              </a>
            );
          })}
        </nav>
      </header>
      <HealthBanner />
      <main className="min-h-0 flex-1">
        {route.page === "list" && <CaseList />}
        {route.page === "case" && <CaseView key={route.id} caseId={route.id} />}
        {route.page === "learn" && <Learn />}
        {route.page === "lesson" && <LessonPage key={route.id} lessonId={route.id} />}
        {route.page === "scenes" && <SceneGallery />}
      </main>
    </div>
  );
}
