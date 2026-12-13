/**
 * Ferramentas instaladas em todo nó antes do setup do caso.
 * Usam só o que o BusyBox do Alpine já traz, então funcionam em qualquer imagem Alpine.
 *
 * mini-web [porta] [pasta]  → servidor HTTP mínimo que entrega <pasta>/index.html
 */
const handler = [
  "#!/bin/sh",
  "while IFS= read -r line; do",
  "  line=$(printf '%s' \"$line\" | tr -d '\\r')",
  '  [ -z "$line" ] && break',
  "done",
  'body=$(cat "${MINI_WEB_ROOT:-/www}/index.html" 2>/dev/null || echo "sem index.html")',
  "printf 'HTTP/1.0 200 OK\\r\\nContent-Type: text/html; charset=utf-8\\r\\nConnection: close\\r\\n\\r\\n%s\\n' \"$body\"",
].join("\n");

const miniWeb = [
  "#!/bin/sh",
  "# Uso: mini-web [porta] [pasta]",
  'MINI_WEB_ROOT="${2:-/www}" exec nc -lk -p "${1:-80}" -e /usr/local/bin/mini-web-handler',
].join("\n");

export const PRELUDE = [
  "mkdir -p /usr/local/bin",
  "cat > /usr/local/bin/mini-web-handler <<'EOF'",
  handler,
  "EOF",
  "cat > /usr/local/bin/mini-web <<'EOF'",
  miniWeb,
  "EOF",
  "chmod +x /usr/local/bin/mini-web /usr/local/bin/mini-web-handler",
].join("\n");
