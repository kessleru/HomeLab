import { useEffect, useRef } from "react";
import { api } from "../api";

/**
 * Só um lab roda por vez. Se outra aba subiu outro caso, o lab desta aba caiu sem ela saber, e os terminais
 * ficam mortos. Ao voltar para a aba (foco ou aba visível), confere com o servidor e avisa quem chamou.
 */
export function useLabGone(labId: string | null | undefined, onGone: () => void): void {
  const cb = useRef(onGone);
  cb.current = onGone;

  useEffect(() => {
    if (!labId) return;
    const check = () => {
      if (document.visibilityState !== "visible") return;
      api
        .currentLab()
        .then((cur) => {
          if (!cur || cur.id !== labId) cb.current();
        })
        .catch(() => undefined);
    };
    window.addEventListener("focus", check);
    document.addEventListener("visibilitychange", check);
    return () => {
      window.removeEventListener("focus", check);
      document.removeEventListener("visibilitychange", check);
    };
  }, [labId]);
}
