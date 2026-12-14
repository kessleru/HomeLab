#!/bin/sh
# Nuvem local: um pedaço do S3 feito em shell. Cada pasta dentro de $NUVEM_DADOS (padrão /nuvem) é um bucket.
#   GET /                       lista os buckets (precisa de chave)
#   GET /bucket                 lista os objetos
#   GET|PUT|DELETE /bucket/obj  lê, grava ou apaga um objeto
#   GET|PUT /bucket/.politica   lê ou troca a política do bucket: publico-leitura ou privado (precisa de chave admin)
# Chaves ficam em $NUVEM_DADOS/.chaves, uma por linha: CHAVE usuario permissao (leitura, escrita ou admin).
dados="${NUVEM_DADOS:-/nuvem}"
IFS= read -r req
req=$(printf '%s' "$req" | tr -d '\r')
metodo=$(echo "$req" | awk '{print $1}')
caminho=$(echo "$req" | awk '{print $2}')
chave=""
tamanho=0
while IFS= read -r linha; do
  linha=$(printf '%s' "$linha" | tr -d '\r')
  [ -z "$linha" ] && break
  case "$linha" in
    [Aa]uthorization:*) chave=$(echo "$linha" | sed 's/^[^:]*: *//; s/^Bearer *//') ;;
    [Cc]ontent-[Ll]ength:*) tamanho=$(echo "$linha" | sed 's/^[^:]*: *//') ;;
  esac
done
usuario=""
permissao=""

responde() {
  printf 'HTTP/1.0 %s\r\nContent-Type: text/plain; charset=utf-8\r\nConnection: close\r\n\r\n' "$1"
  [ -n "$2" ] && printf '%s\n' "$2"
  echo "$(date '+%H:%M:%S') ${usuario:-anonimo} $metodo $caminho -> ${1%% *}" >> /var/log/mini-nuvem.log 2>/dev/null
  exit 0
}

caminho="${caminho%%\?*}"
case "$caminho" in *..*|*//*) responde "400 Bad Request" "InvalidURI: caminho inválido" ;; esac
bucket=$(echo "$caminho" | cut -d/ -f2)
objeto=$(echo "$caminho" | cut -d/ -f3-)

if [ -n "$chave" ]; then
  linha=$(grep "^$chave " "$dados/.chaves" 2>/dev/null | head -n 1)
  [ -z "$linha" ] && responde "403 Forbidden" "InvalidAccessKeyId: esta chave não existe"
  usuario=$(echo "$linha" | awk '{print $2}')
  permissao=$(echo "$linha" | awk '{print $3}')
fi

pode_ler() {
  [ -n "$permissao" ] && return 0
  [ "$(cat "$dados/$bucket/.politica" 2>/dev/null)" = publico-leitura ]
}
pode_escrever() { [ "$permissao" = escrita ] || [ "$permissao" = admin ]; }

if [ -z "$bucket" ]; then
  [ -n "$permissao" ] || responde "403 Forbidden" "AccessDenied: listar os buckets precisa de chave"
  printf 'HTTP/1.0 200 OK\r\nContent-Type: text/plain; charset=utf-8\r\nConnection: close\r\n\r\n'
  for d in "$dados"/*/; do [ -d "$d" ] && basename "$d"; done
  echo "$(date '+%H:%M:%S') $usuario $metodo / -> 200" >> /var/log/mini-nuvem.log 2>/dev/null
  exit 0
fi
[ -d "$dados/$bucket" ] || responde "404 Not Found" "NoSuchBucket: o bucket $bucket não existe"

if [ "$objeto" = .politica ]; then
  [ "$permissao" = admin ] || responde "403 Forbidden" "AccessDenied: só uma chave admin mexe na política"
  case "$metodo" in
    GET) responde "200 OK" "$(cat "$dados/$bucket/.politica" 2>/dev/null || echo privado)" ;;
    PUT)
      nova=$(head -c "$tamanho" | tr -d '\r\n ')
      case "$nova" in publico-leitura|privado) ;; *) responde "400 Bad Request" "MalformedPolicy: use publico-leitura ou privado" ;; esac
      echo "$nova" > "$dados/$bucket/.politica"
      responde "200 OK" "política de $bucket: $nova" ;;
  esac
  responde "405 Method Not Allowed" "MethodNotAllowed"
fi

case "$metodo" in
  GET)
    pode_ler || responde "403 Forbidden" "AccessDenied"
    if [ -z "$objeto" ]; then
      printf 'HTTP/1.0 200 OK\r\nContent-Type: text/plain; charset=utf-8\r\nConnection: close\r\n\r\n'
      (cd "$dados/$bucket" && find . -type f ! -name .politica | sed 's#^\./##' | sort)
      echo "$(date '+%H:%M:%S') ${usuario:-anonimo} GET /$bucket -> 200" >> /var/log/mini-nuvem.log 2>/dev/null
      exit 0
    fi
    [ -f "$dados/$bucket/$objeto" ] || responde "404 Not Found" "NoSuchKey: $objeto não existe em $bucket"
    printf 'HTTP/1.0 200 OK\r\nContent-Type: application/octet-stream\r\nConnection: close\r\n\r\n'
    cat "$dados/$bucket/$objeto"
    echo "$(date '+%H:%M:%S') ${usuario:-anonimo} GET $caminho -> 200" >> /var/log/mini-nuvem.log 2>/dev/null
    exit 0 ;;
  PUT)
    pode_escrever || responde "403 Forbidden" "AccessDenied: gravar precisa de chave com escrita"
    [ -n "$objeto" ] || responde "400 Bad Request" "InvalidRequest: falta o nome do objeto"
    mkdir -p "$(dirname "$dados/$bucket/$objeto")"
    head -c "$tamanho" > "$dados/$bucket/$objeto"
    responde "200 OK" "gravado: s3://$bucket/$objeto" ;;
  DELETE)
    pode_escrever || responde "403 Forbidden" "AccessDenied: apagar precisa de chave com escrita"
    [ -f "$dados/$bucket/$objeto" ] || responde "404 Not Found" "NoSuchKey: $objeto não existe em $bucket"
    rm -f "$dados/$bucket/$objeto"
    responde "200 OK" "apagado: s3://$bucket/$objeto" ;;
esac
responde "405 Method Not Allowed" "MethodNotAllowed"
