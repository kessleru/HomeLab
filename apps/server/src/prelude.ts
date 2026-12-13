/**
 * Ferramentas instaladas em todo nó antes do setup do caso.
 * Usam só o que o BusyBox do Alpine já traz, então funcionam em qualquer imagem Alpine.
 *
 * mini-web [porta] [pasta]  → servidor HTTP mínimo (parecido com um busybox httpd):
 *   entrega arquivos da pasta, index.html para caminhos que terminam em /, 404 para o resto,
 *   e anota cada pedido em /var/log/mini-web.log.
 */
const handler = [
  "#!/bin/sh",
  'root="${MINI_WEB_ROOT:-/www}"',
  "IFS= read -r req",
  "req=$(printf '%s' \"$req\" | tr -d '\\r')",
  "while IFS= read -r line; do",
  "  line=$(printf '%s' \"$line\" | tr -d '\\r')",
  '  [ -z "$line" ] && break',
  "done",
  "path=$(printf '%s' \"$req\" | awk '{print $2}')",
  'path="${path%%\\?*}"',
  'case "$path" in /*) ;; *) path=/ ;; esac',
  'case "$path" in *..*) path=/ ;; esac',
  'case "$path" in */) path="${path}index.html" ;; esac',
  'file="$root$path"',
  'if [ -f "$file" ]; then',
  "  status=200",
  '  case "$file" in',
  '    *.html|*.htm) type="text/html; charset=utf-8" ;;',
  '    *.json) type="application/json" ;;',
  '    *) type="text/plain; charset=utf-8" ;;',
  "  esac",
  "  printf 'HTTP/1.0 200 OK\\r\\nContent-Type: %s\\r\\nConnection: close\\r\\n\\r\\n' \"$type\"",
  '  cat "$file"',
  "else",
  "  status=404",
  "  printf 'HTTP/1.0 404 Not Found\\r\\nContent-Type: text/plain; charset=utf-8\\r\\nConnection: close\\r\\n\\r\\nnão encontrado: %s\\n' \"$path\"",
  "fi",
  "echo \"$(date '+%H:%M:%S') porta=${MINI_WEB_PORT:-80} $req -> $status\" >> /var/log/mini-web.log 2>/dev/null",
  "exit 0",
].join("\n");

const miniWeb = [
  "#!/bin/sh",
  "# Uso: mini-web [porta] [pasta]",
  'MINI_WEB_ROOT="${2:-/www}" MINI_WEB_PORT="${1:-80}" exec nc -lk -p "${1:-80}" -e /usr/local/bin/mini-web-handler',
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
