import { useEffect, useState } from "react";
import { api, type SceneExampleWithSource } from "../api";
import { SceneView } from "../scene/SceneView";

/**
 * Galeria do motor de cenas: cada exemplo desenhado ao lado do YAML que o descreve.
 * Serve para quem escreve lições copiar um ponto de partida que já funciona.
 */
export function SceneGallery() {
  const [examples, setExamples] = useState<SceneExampleWithSource[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    api.sceneExamples().then(setExamples, (e: Error) => setError(e.message));
  }, []);
  if (error) return <p className="p-8 text-fail">{error}</p>;
  if (!examples) return <p className="p-8 text-muted">Carregando exemplos...</p>;
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-6xl px-6 pb-16 pt-10">
        <h1 className="text-[28px] font-semibold tracking-[-0.02em]">Motor de cenas</h1>
        <p className="mt-2 max-w-3xl text-[15px] leading-relaxed text-ink/75">
          Toda animação das lições sai de um bloco <code className="font-mono text-[0.9em]">scene</code> em YAML: peças, ligações,
          áreas e passos. O app valida antes de abrir (um pacote só anda por ligação que existe, todo id citado precisa existir).
          Os exemplos abaixo ficam em <code className="font-mono text-[0.9em]">docs/cenas/</code> e o guia completo em{" "}
          <code className="font-mono text-[0.9em]">docs/motor-de-cenas.md</code>.
        </p>
        <div className="mt-8 space-y-10">
          {examples.map((ex) => (
            <section key={ex.id} className="grid gap-4 xl:grid-cols-[1fr_440px]">
              <div>
                <h2 className="text-[16px] font-semibold">{ex.title}</h2>
                <p className="mb-3 mt-1 text-[14px] text-ink/75">{ex.about}</p>
                <SceneView scene={ex.scene} />
              </div>
              <pre className="max-h-[520px] overflow-auto rounded-2xl bg-[#111318] px-4 py-3 font-mono text-[12px] leading-relaxed text-[#E6E8EC] xl:mt-[52px]">
                {ex.source}
              </pre>
            </section>
          ))}
        </div>
      </div>
    </div>
  );
}
