#!/bin/sh
# Cliente da nuvem local, parecido com o aws cli.
#   nuvem s3 ls [s3://bucket]
#   nuvem s3 cp <arquivo> s3://bucket/objeto      (envia)
#   nuvem s3 cp s3://bucket/objeto <arquivo|->    (baixa; - mostra na tela)
#   nuvem s3 rm s3://bucket/objeto
#   nuvem s3api get-bucket-policy --bucket <bucket>
#   nuvem s3api put-bucket-policy --bucket <bucket> --policy publico-leitura|privado
# A chave vem de NUVEM_CHAVE ou do arquivo ~/.nuvem/chave. Com --anonimo, o pedido vai sem chave.
# O endereço vem de NUVEM_ENDPOINT (padrão http://nuvem:4566).
endpoint="${NUVEM_ENDPOINT:-http://nuvem:4566}"
hostporta="${endpoint#http://}"
host="${hostporta%%:*}"
porta="${hostporta##*:}"
[ "$porta" = "$hostporta" ] && porta=80
chave="${NUVEM_CHAVE:-$(head -n 1 "$HOME/.nuvem/chave" 2>/dev/null)}"
args=""
for a in "$@"; do
  if [ "$a" = --anonimo ]; then chave=""; else args="$args $(printf '%s' "$a" | sed 's/ /\\ /g')"; fi
done
# shellcheck disable=SC2086
set -- $args

pedido() { # metodo caminho [arquivo com o corpo]
  {
    printf '%s %s HTTP/1.0\r\nHost: %s\r\n' "$1" "$2" "$host"
    [ -n "$chave" ] && printf 'Authorization: Bearer %s\r\n' "$chave"
    if [ -n "$3" ]; then
      printf 'Content-Length: %s\r\n\r\n' "$(wc -c < "$3" | tr -d ' ')"
      cat "$3"
    else
      printf '\r\n'
    fi
  } | nc -w 5 "$host" "$porta" > /tmp/.nuvem-resposta.$$ 2>/dev/null
  status=$(head -n 1 /tmp/.nuvem-resposta.$$ | awk '{print $2}')
  corpo=$(awk 'f{print} /^\r?$/{f=1}' /tmp/.nuvem-resposta.$$)
  rm -f /tmp/.nuvem-resposta.$$
  if [ -z "$status" ]; then echo "nuvem: não consegui falar com $endpoint" >&2; return 2; fi
  case "$status" in
    2*) [ -n "$corpo" ] && printf '%s\n' "$corpo"; return 0 ;;
    *) echo "nuvem: erro $status: $corpo" >&2; return 1 ;;
  esac
}

alvo() { printf '%s' "${1#s3://}"; }

case "$1 $2" in
  "s3 ls") if [ -n "$3" ]; then pedido GET "/$(alvo "$3")"; else pedido GET /; fi ;;
  "s3 rm") pedido DELETE "/$(alvo "$3")" ;;
  "s3 cp")
    case "$3" in
      s3://*)
        if [ "$4" = - ]; then pedido GET "/$(alvo "$3")"; else pedido GET "/$(alvo "$3")" > "$4"; fi ;;
      *) pedido PUT "/$(alvo "$4")" "$3" ;;
    esac ;;
  "s3api get-bucket-policy") pedido GET "/$4/.politica" ;;
  "s3api put-bucket-policy")
    printf '%s' "$6" > /tmp/.nuvem-politica.$$
    pedido PUT "/$4/.politica" /tmp/.nuvem-politica.$$
    r=$?
    rm -f /tmp/.nuvem-politica.$$
    exit $r ;;
  *) sed -n '2,10p' "$0" | sed 's/^# \{0,1\}//'; exit 1 ;;
esac
