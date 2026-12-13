import { useEffect, useState } from "react";
import { CaseList } from "./pages/CaseList";
import { CaseView } from "./pages/CaseView";
import { Logo } from "./components/Logo";
import { HealthBanner } from "./components/HealthBanner";

type Route = { page: "list" } | { page: "case"; id: string };

function parseHash(): Route {
  const m = location.hash.match(/^#\/caso\/([a-z0-9-]+)/);
  return m?.[1] ? { page: "case", id: m[1] } : { page: "list" };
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
      <header className="flex h-14 shrink-0 items-center gap-3 border-b border-line px-5">
        <a href="#/" className="flex items-center gap-2.5 rounded-lg" aria-label="Homelab Sim, início">
          <Logo className="size-8" />
          <span className="text-[15px] font-semibold tracking-[-0.01em]">Homelab Sim</span>
        </a>
      </header>
      <HealthBanner />
      <main className="min-h-0 flex-1">
        {route.page === "list" ? <CaseList /> : <CaseView key={route.id} caseId={route.id} />}
      </main>
    </div>
  );
}
