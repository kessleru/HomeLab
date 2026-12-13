# Imagem das máquinas do lab: Alpine pequeno com as ferramentas de rede e Linux
# que os casos usam. Versão fixada para o caso de hoje funcionar igual amanhã.
FROM alpine:3.20

RUN apk add --no-cache \
      bash bash-completion \
      busybox-extras \
      curl \
      bind-tools \
      iproute2 \
      iptables ip6tables nftables \
      iputils \
      tcpdump \
      procps \
      less vim nano

COPY bashrc /root/.bashrc
COPY bashrc /etc/profile.d/homelab.sh

CMD ["tail", "-f", "/dev/null"]
