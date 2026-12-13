import { useEffect, useState } from "react";
import type { HealthInfo } from "@homelab/shared";
import { TriangleAlert } from "lucide-react";
import { api } from "../api";

/** Avisa, com o comando exato, quando falta o Docker ou a imagem dos nós. */
export function HealthBanner() {
  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [offline, setOffline] = useState(false);

  useEffect(() => {
    let alive = true;
    const load = () =>
      api
        .health()
        .then((h) => {
          if (!alive) return;
          setHealth(h);
          setOffline(false);
        })
        .catch(() => alive && setOffline(true));
    void load();
    const t = setInterval(load, 15_000);
    return () => {
      alive = false;
      clearInterval(t);
    };
  }, []);

  if (offline) {
    return (
      <Banner>
        O servidor do Homelab Sim não respondeu. Na pasta do projeto, rode <Code>npm run dev</Code>.
      </Banner>
    );
  }
  if (!health || health.ok) return null;
  return (
    <Banner>
      {health.dockerProblem === "permissao" ? (
        <>
          Seu usuário não pode usar o Docker. Rode <Code>sudo usermod -aG docker $USER</Code> (põe você no grupo docker;{" "}
          <Code>-a</Code> acrescenta sem tirar dos outros grupos, <Code>-G</Code> diz qual grupo), depois saia e entre de novo na
          sessão.
        </>
      ) : !health.docker ? (
        <>
          O Docker não está rodando. Inicie com <Code>sudo systemctl start docker</Code>.
        </>
      ) : (
        <>
          Falta a imagem das máquinas do lab. Na pasta do projeto, rode <Code>npm run image</Code> (uma vez só).
        </>
      )}
    </Banner>
  );
}

function Banner({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="flex items-center gap-2.5 border-b border-amber-200 bg-amber-50 px-5 py-2.5 text-sm text-amber-950">
      <TriangleAlert className="size-4 shrink-0" aria-hidden="true" />
      <p>{children}</p>
    </div>
  );
}

function Code({ children }: { children: React.ReactNode }) {
  return <code className="rounded-md bg-white px-1.5 py-0.5 font-mono text-[13px] ring-1 ring-amber-200">{children}</code>;
}
