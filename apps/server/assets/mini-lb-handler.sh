#!/bin/sh
# Balanceador de carga mínimo: repassa cada pedido HTTP para um servidor da lista, em rodízio.
# Lê /etc/mini-lb.conf a cada pedido:
#   SERVIDORES="10.0.0.11 10.0.0.12"   para quem repassar (porta 80)
#   CHECAGEM=sim|nao                   com sim, só usa os servidores que o mini-lb-saude marcou como saudáveis
. /etc/mini-lb.conf 2>/dev/null
estado=/var/lib/mini-lb
mkdir -p "$estado"
pedido=""
while IFS= read -r linha; do
  linha=$(printf '%s' "$linha" | tr -d '\r')
  pedido="$pedido$linha
"
  [ -z "$linha" ] && break
done
primeira=$(printf '%s' "$pedido" | head -n 1)

lista="$SERVIDORES"
if [ "$CHECAGEM" = sim ]; then
  lista=$(cat "$estado/saudaveis" 2>/dev/null)
fi
set -- $lista
if [ $# -eq 0 ]; then
  printf 'HTTP/1.0 503 Service Unavailable\r\nContent-Type: text/plain\r\nConnection: close\r\n\r\nnenhum servidor saudável\n'
  echo "$(date '+%H:%M:%S') $primeira -> 503 (nenhum servidor)" >> /var/log/mini-lb.log
  exit 0
fi
# Rodízio: um contador compartilhado, protegido por flock para dois pedidos não pegarem o mesmo número.
n=$(flock "$estado/lock" sh -c 'n=$(cat '"$estado"'/contador 2>/dev/null || echo 0); echo $((n + 1)) > '"$estado"'/contador; echo $n')
i=$((n % $# + 1))
eval "alvo=\${$i}"
resposta=$(printf '%s\r\n' "$(printf '%s' "$pedido" | sed 's/$/\r/')" | nc -w 3 "$alvo" 80 2>/dev/null)
if [ -z "$resposta" ]; then
  printf 'HTTP/1.0 502 Bad Gateway\r\nContent-Type: text/plain\r\nConnection: close\r\n\r\no servidor %s não respondeu\n' "$alvo"
  echo "$(date '+%H:%M:%S') $primeira -> $alvo 502" >> /var/log/mini-lb.log
  exit 0
fi
printf '%s\n' "$resposta"
echo "$(date '+%H:%M:%S') $primeira -> $alvo $(printf '%s' "$resposta" | head -n 1 | awk '{print $2}')" >> /var/log/mini-lb.log
