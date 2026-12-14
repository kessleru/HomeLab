#!/bin/sh
# Gerador de carga: faz N pedidos a uma URL e conta quantos deram certo.
# Uso: carga <url> [quantidade, padrão 30]
url="${1:?uso: carga <url> [quantidade]}"
total="${2:-30}"
ok=0; erro=0; i=0
inicio=$(date +%s)
while [ $i -lt "$total" ]; do
  if wget -q -T 3 -O /dev/null "$url" 2>/dev/null; then ok=$((ok + 1)); else erro=$((erro + 1)); fi
  i=$((i + 1))
done
fim=$(date +%s)
echo "pedidos: $total  certos: $ok  erros: $erro  ($((erro * 100 / total))% de erro, $((fim - inicio)) s)"
[ "$erro" -eq 0 ]
