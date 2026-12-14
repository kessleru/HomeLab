#!/bin/sh
# Checagem de saúde do balanceador: a cada 2 segundos pede /saude a cada servidor e anota quem respondeu.
# O balanceador só usa essa lista quando CHECAGEM=sim em /etc/mini-lb.conf.
estado=/var/lib/mini-lb
mkdir -p "$estado"
while true; do
  . /etc/mini-lb.conf 2>/dev/null
  vivos=""
  for s in $SERVIDORES; do
    wget -q -T 1 -O /dev/null "http://$s/saude" 2>/dev/null && vivos="$vivos $s"
  done
  echo "$vivos" > "$estado/saudaveis.novo" && mv "$estado/saudaveis.novo" "$estado/saudaveis"
  sleep 2
done
