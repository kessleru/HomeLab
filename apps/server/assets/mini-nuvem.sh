#!/bin/sh
# Sobe a nuvem local. Uso: mini-nuvem [porta, padrão 4566] [pasta dos buckets, padrão /nuvem]
porta="${1:-4566}"
export NUVEM_DADOS="${2:-/nuvem}"
mkdir -p "$NUVEM_DADOS"
exec nc -lk -p "$porta" -e /usr/local/bin/mini-nuvem-handler
