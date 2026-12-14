import { StringDecoder } from "node:string_decoder";
import type { WebSocket } from "ws";
import type { TerminalClientMessage } from "@homelab/shared";
import type { Runtime } from "./docker/runtime.js";

/** Liga um WebSocket do navegador a um shell interativo dentro do container. */
export async function attachTerminal(socket: WebSocket, runtime: Runtime, container: string): Promise<void> {
  let session;
  try {
    session = await runtime.openShell(container);
  } catch (err) {
    socket.send(`\r\n\x1b[31mNão consegui abrir o terminal: ${(err as Error).message}\x1b[0m\r\n`);
    socket.close(1011, "shell indisponível");
    return;
  }

  // A janela pode ter fechado enquanto o shell abria (o StrictMode do React abre e fecha em seguida, em dev).
  // Sem isto o "close" abaixo nunca dispara e o shell fica para sempre no container.
  if (socket.readyState !== socket.OPEN) {
    session.stream.destroy();
    void session.hangup();
    return;
  }

  const { stream } = session;
  const decoder = new StringDecoder("utf8");

  stream.on("data", (chunk: Buffer) => {
    const text = decoder.write(chunk);
    if (text && socket.readyState === socket.OPEN) socket.send(text);
  });
  stream.on("end", () => {
    if (socket.readyState === socket.OPEN) {
      socket.send("\r\n\x1b[90m[sessão encerrada]\x1b[0m\r\n");
      socket.close(1000, "fim");
    }
  });
  stream.on("error", () => socket.close(1011, "erro no shell"));

  socket.on("message", (raw) => {
    let msg: TerminalClientMessage;
    try {
      msg = JSON.parse(raw.toString()) as TerminalClientMessage;
    } catch {
      return;
    }
    if (msg.type === "input" && typeof msg.data === "string") {
      stream.write(msg.data);
    } else if (msg.type === "resize") {
      const cols = Math.max(10, Math.min(500, Math.floor(msg.cols)));
      const rows = Math.max(5, Math.min(200, Math.floor(msg.rows)));
      session.resize(cols, rows).catch(() => undefined);
    }
  });
  socket.on("close", () => {
    stream.end();
    stream.destroy();
    void session.hangup();
  });
}
