#!/bin/sh
# Sobe o balanceador. Uso: mini-lb [porta, padrão 80]
exec nc -lk -p "${1:-80}" -e /usr/local/bin/mini-lb-handler
