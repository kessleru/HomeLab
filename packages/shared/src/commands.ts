/**
 * Dicionário dos comandos que as missões usam, cada um explicado uma vez. Os chips de "Comandos deste passo"
 * abrem a entrada certa por `commandDoc`. A saída dos exemplos foi copiada de um servidor das missões
 * (alpine:3.20).
 */
export interface CommandDoc {
  key: string;
  what: string;
  aliases?: string[];
  /** Opção (ou tecla) e o que ela faz. */
  flags?: [string, string][];
  example?: { cmd: string; out?: string };
  note?: string;
}

export const COMMAND_DOCS: CommandDoc[] = [
  {
    "key": "cd",
    "what": "Entra numa pasta. Depois dele, os caminhos sem `/` no começo passam a valer a partir dali.",
    "flags": [
      [
        "cd ..",
        "sobe uma pasta"
      ],
      [
        "cd",
        "sozinho, volta para a sua pasta pessoal (`/root` para o root)"
      ],
      [
        "cd -",
        "volta para a pasta onde você estava antes"
      ]
    ],
    "example": {
      "cmd": "cd /etc && pwd",
      "out": "/etc"
    }
  },
  {
    "key": "pwd",
    "what": "Mostra em que pasta você está (*print working directory*). Serve quando o prompt não mostra o caminho inteiro.",
    "example": {
      "cmd": "cd /var/log && pwd",
      "out": "/var/log"
    }
  },
  {
    "key": "ls",
    "what": "Lista o que tem numa pasta. Sem nada depois, lista a pasta atual.",
    "flags": [
      [
        "-a",
        "mostra também os arquivos que começam com ponto, que ficam escondidos (*all*)"
      ],
      [
        "-l",
        "uma linha por arquivo: permissões, dono, grupo, tamanho em bytes, data e nome"
      ],
      [
        "-t",
        "ordena pela data da última mudança, o mais novo em cima (*time*)"
      ],
      [
        "-d",
        "mostra a própria pasta em vez do que está dentro dela"
      ],
      [
        "-h",
        "com `-l`, escreve o tamanho em K e M"
      ]
    ],
    "example": {
      "cmd": "ls -l /etc/hostname",
      "out": "-rw-r--r--    1 root     root             9 Dec 15 02:08 /etc/hostname"
    },
    "note": "Na saída do `-l`, o primeiro caractere diz o tipo: `-` arquivo, `d` pasta, `l` link."
  },
  {
    "key": "cat",
    "what": "Mostra o conteúdo de um arquivo de texto. Com dois arquivos, mostra um depois do outro.",
    "example": {
      "cmd": "cat /etc/hostname",
      "out": "servidor"
    },
    "note": "Arquivo binário (programa, imagem) vira lixo na tela e pode bagunçar o terminal; para esses, use `strings`."
  },
  {
    "key": "head",
    "what": "Mostra o começo de um arquivo: as 10 primeiras linhas, se você não disser quantas.",
    "flags": [
      [
        "-n 3",
        "quantas linhas mostrar"
      ]
    ],
    "example": {
      "cmd": "head -n 2 /etc/passwd",
      "out": "root:x:0:0:root:/root:/bin/sh\nbin:x:1:1:bin:/bin:/sbin/nologin"
    }
  },
  {
    "key": "tail",
    "what": "Mostra o fim de um arquivo: as 10 últimas linhas, se você não disser quantas.",
    "flags": [
      [
        "-n 1",
        "quantas linhas mostrar"
      ],
      [
        "-f",
        "fica esperando e mostra cada linha nova que chega (Ctrl+C para sair)"
      ]
    ],
    "example": {
      "cmd": "tail -n 1 /etc/passwd",
      "out": "nobody:x:65534:65534:nobody:/:/sbin/nologin"
    },
    "note": "Com `|`, um corta o que o outro mostra: `head -n 50 arquivo | tail -n 1` é a linha 50."
  },
  {
    "key": "find",
    "what": "Procura arquivos dentro de uma pasta e de todas as subpastas, pelas condições que você passar. Com várias condições, todas precisam valer.",
    "flags": [
      [
        "-name '*.conf'",
        "pelo nome; as aspas impedem o shell de trocar o `*` antes do find ver"
      ],
      [
        "-type f",
        "só arquivos (`d` para pastas)"
      ],
      [
        "-user ana",
        "só os que pertencem a esse usuário"
      ],
      [
        "-perm 600",
        "permissões exatamente iguais a essas"
      ],
      [
        "-perm -4000",
        "com o bit SUID ligado, mesmo que o resto seja diferente"
      ]
    ],
    "example": {
      "cmd": "find /etc -name 'host*'",
      "out": "/etc/hosts\n/etc/hostname"
    },
    "note": "Procurando a partir de `/`, aparecem erros de pastas como `/proc`; `2>/dev/null` no fim joga esses erros fora."
  },
  {
    "key": "du",
    "what": "Mostra quanto espaço cada pasta ocupa no disco (*disk usage*).",
    "flags": [
      [
        "-s",
        "só o total de cada coisa que você passou"
      ],
      [
        "-h",
        "em K, M e G"
      ],
      [
        "-a",
        "lista cada arquivo, não só as pastas"
      ]
    ],
    "example": {
      "cmd": "du -sh /etc",
      "out": "556.0K\t/etc"
    },
    "note": "Para achar os maiores: `du -ah pasta | sort -h | tail -n 5`."
  },
  {
    "key": "stat",
    "what": "Mostra tudo que o sistema sabe sobre um arquivo: tamanho, dono, permissões e datas.",
    "flags": [
      [
        "-c '%U %a'",
        "escolhe o que mostrar: `%U` dono, `%G` grupo, `%a` permissões em número, `%s` tamanho"
      ]
    ],
    "example": {
      "cmd": "stat -c '%U %a %s' /etc/passwd",
      "out": "root 644 702"
    }
  },
  {
    "key": "mv",
    "what": "Move ou renomeia: `mv velho novo`. Se o destino já existe, é substituído sem perguntar.",
    "example": {
      "cmd": "touch /tmp/rascunho.txt && mv /tmp/rascunho.txt /tmp/final.txt && ls /tmp",
      "out": "final.txt"
    }
  },
  {
    "key": "readlink",
    "what": "Diz para onde um link simbólico aponta.",
    "flags": [
      [
        "-f",
        "segue os links até o fim e mostra o caminho completo do arquivo de verdade"
      ]
    ],
    "example": {
      "cmd": "readlink -f /bin/sh",
      "out": "/bin/busybox"
    }
  },
  {
    "key": "--",
    "what": "Diz ao comando que as opções acabaram: o que vem depois é nome de arquivo, mesmo começando com `-`.",
    "example": {
      "cmd": "cd /tmp && touch -- -teste && ls -l -- -teste",
      "out": "-rw-rw-rw-    1 root     root             0 Dec 15 02:08 -teste"
    },
    "note": "Outro jeito é escrever o caminho: `cat ./-teste`. Nome com espaço pede aspas: `cat 'nota fiscal.txt'`."
  },
  {
    "key": "histórico",
    "what": "O shell grava os comandos que cada usuário digitou num arquivo escondido na pasta dele. No Alpine (shell `ash`) é o `.ash_history`; no bash, `.bash_history`.",
    "aliases": [
      "~/.ash_history"
    ],
    "example": {
      "cmd": "tail -n 3 ~/.ash_history"
    },
    "note": "Senha digitada na linha de comando fica gravada aí. Por isso programas pedem a senha depois, sem mostrar."
  },
  {
    "key": "grep",
    "what": "Mostra só as linhas que contêm um texto. Recebe arquivos ou a saída de outro comando pelo `|`.",
    "flags": [
      [
        "-i",
        "ignora maiúsculas e minúsculas"
      ],
      [
        "-n",
        "mostra o número de cada linha"
      ],
      [
        "-c",
        "só conta as linhas que batem"
      ],
      [
        "-w",
        "só a palavra inteira (`ERRO` não pega `ERROS`)"
      ],
      [
        "-v",
        "o contrário: as linhas que *não* têm o texto"
      ],
      [
        "-r",
        "procura em todos os arquivos da pasta e das subpastas"
      ],
      [
        "-l",
        "mostra só o nome dos arquivos que têm o texto"
      ]
    ],
    "example": {
      "cmd": "grep -n root /etc/passwd",
      "out": "1:root:x:0:0:root:/root:/bin/sh"
    }
  },
  {
    "key": "wc",
    "what": "Conta linhas, palavras e bytes (*word count*).",
    "flags": [
      [
        "-l",
        "só as linhas"
      ]
    ],
    "example": {
      "cmd": "wc -l /etc/passwd",
      "out": "17 /etc/passwd"
    },
    "note": "Com `|`, conta o que outro comando mostrou: `find /etc -name '*.conf' | wc -l`."
  },
  {
    "key": "sort",
    "what": "Ordena as linhas. Sozinho, em ordem alfabética.",
    "flags": [
      [
        "-n",
        "como números (sem ele, 10 vem antes de 9)"
      ],
      [
        "-r",
        "do maior para o menor"
      ],
      [
        "-h",
        "entende tamanhos como 4K e 2M"
      ]
    ],
    "example": {
      "cmd": "cut -d: -f1 /etc/passwd | sort | head -n 3",
      "out": "bin\ncron\ndaemon"
    }
  },
  {
    "key": "uniq",
    "what": "Junta linhas iguais *que estejam uma embaixo da outra*. Por isso quase sempre vem depois de um `sort`.",
    "flags": [
      [
        "-c",
        "escreve na frente quantas vezes cada linha apareceu (*count*)"
      ],
      [
        "-u",
        "mostra só as linhas que aparecem uma vez"
      ],
      [
        "-d",
        "só as repetidas"
      ]
    ],
    "example": {
      "cmd": "printf 'maçã\\nuva\\nmaçã\\n' | sort | uniq -c",
      "out": "      2 maçã\n      1 uva"
    },
    "note": "Para ver os mais frequentes: `... | sort | uniq -c | sort -rn | head`."
  },
  {
    "key": "cut",
    "what": "Corta cada linha em pedaços por um separador e fica com os pedaços que você pedir.",
    "flags": [
      [
        "-d:",
        "o separador (aqui, `:`; para espaço, `-d' '`)"
      ],
      [
        "-f1",
        "quais pedaços: `-f1`, `-f1,3`, `-f2-4`"
      ]
    ],
    "example": {
      "cmd": "cut -d: -f1,7 /etc/passwd | head -n 2",
      "out": "root:/bin/sh\nbin:/sbin/nologin"
    }
  },
  {
    "key": "awk",
    "what": "Lê linha por linha, separa em campos (`$1`, `$2`...) e faz o que você mandar com eles: mostrar, filtrar, somar.",
    "flags": [
      [
        "-F:",
        "o separador de campos; sem ele, são os espaços"
      ],
      [
        "'{print $1}'",
        "o que fazer em cada linha"
      ],
      [
        "'$3 == 0'",
        "uma condição antes das chaves filtra as linhas"
      ],
      [
        "END {...}",
        "roda uma vez, depois da última linha (bom para totais)"
      ]
    ],
    "example": {
      "cmd": "awk -F: '{print $1, $3}' /etc/passwd | head -n 3",
      "out": "root 0\nbin 1\ndaemon 2"
    },
    "note": "As aspas simples são obrigatórias, senão o shell troca `$1` antes do awk ver."
  },
  {
    "key": "sed",
    "what": "Edita texto pelo terminal, linha por linha. Os dois usos mais comuns são mostrar uma linha e trocar um texto por outro.",
    "flags": [
      [
        "-n '5p'",
        "mostra só a linha 5 (`-n` cala o resto, `p` imprime)"
      ],
      [
        "'s/velho/novo/'",
        "troca a primeira ocorrência de cada linha"
      ],
      [
        "g",
        "no fim do `s///`, troca todas as ocorrências da linha"
      ],
      [
        "-i",
        "grava a mudança no próprio arquivo, em vez de só mostrar"
      ]
    ],
    "example": {
      "cmd": "sed -n 2p /etc/passwd",
      "out": "bin:x:1:1:bin:/bin:/sbin/nologin"
    },
    "note": "Rode sem `-i` primeiro para ver o resultado. Com `-i` não tem desfazer."
  },
  {
    "key": "tr",
    "what": "Troca ou apaga caracteres, um por um. Só lê da entrada: use `< arquivo` ou `|`.",
    "flags": [
      [
        "a-z A-Z",
        "troca cada letra do primeiro conjunto pela da mesma posição no segundo"
      ],
      [
        "-d",
        "apaga os caracteres em vez de trocar"
      ],
      [
        "'\\0' '\\n'",
        "troca o caractere nulo por quebra de linha"
      ]
    ],
    "example": {
      "cmd": "echo servidor | tr a-z A-Z",
      "out": "SERVIDOR"
    }
  },
  {
    "key": "diff",
    "what": "Compara dois arquivos e mostra as linhas que mudaram, com até três linhas iguais em volta para você se localizar.",
    "example": {
      "cmd": "printf 'porta=80\\nmodo=on\\n' > /tmp/a.conf && printf 'porta=8080\\nmodo=on\\n' > /tmp/b.conf && diff /tmp/a.conf /tmp/b.conf",
      "out": "--- /tmp/a.conf\n+++ /tmp/b.conf\n@@ -1,2 +1,2 @@\n-porta=80\n+porta=8080\n modo=on"
    },
    "note": "`@@ -1,2 +1,2 @@` diz onde fica o trecho. A linha com `-` é do primeiro arquivo e a com `+` é do segundo; as com espaço na frente são iguais nos dois."
  },
  {
    "key": "paste",
    "what": "Junta linhas. Com `-s`, junta todas numa linha só, com o separador que você escolher.",
    "flags": [
      [
        "-s",
        "junta as linhas de um arquivo numa só"
      ],
      [
        "-d+",
        "o separador entre elas"
      ]
    ],
    "example": {
      "cmd": "printf '10\\n20\\n5\\n' | paste -sd+",
      "out": "10+20+5"
    },
    "note": "Mandando isso para o `bc` (calculadora), sai a soma."
  },
  {
    "key": "rev",
    "what": "Inverte as letras de cada linha.",
    "example": {
      "cmd": "echo roma | rev",
      "out": "amor"
    }
  },
  {
    "key": "tac",
    "what": "Mostra as linhas de trás para frente, a última primeiro (é o `cat` ao contrário).",
    "example": {
      "cmd": "printf 'um\\ndois\\ntrês\\n' | tac",
      "out": "três\ndois\num"
    }
  },
  {
    "key": "strings",
    "what": "Procura dentro de um arquivo binário os trechos de texto legível (4 caracteres ou mais) e mostra um por linha.",
    "example": {
      "cmd": "strings /bin/busybox | grep -m 1 'BusyBox v'",
      "out": "syslogd started: BusyBox v1.36.1"
    },
    "note": "Junte com `grep` para não ler milhares de linhas."
  },
  {
    "key": "base64",
    "what": "Codifica qualquer coisa em letras, números, `+` e `/`, para passar por lugares que só aceitam texto. Não é criptografia: qualquer um desfaz.",
    "flags": [
      [
        "-d",
        "desfaz a codificação (*decode*)"
      ]
    ],
    "example": {
      "cmd": "echo oi | base64 && echo b2kK | base64 -d",
      "out": "b2kK\noi"
    },
    "note": "Texto em base64 costuma terminar com `=` ou `==`."
  },
  {
    "key": "xxd",
    "what": "Mostra os bytes de um arquivo em hexadecimal, ou faz o caminho contrário.",
    "flags": [
      [
        "-p",
        "só os dígitos, sem a coluna de endereços (*plain*)"
      ],
      [
        "-r",
        "o contrário: transforma hexadecimal de volta em bytes"
      ]
    ],
    "example": {
      "cmd": "echo oi | xxd -p && echo 6f690a | xxd -r -p",
      "out": "6f690a\noi"
    },
    "note": "Cada byte vira dois dígitos de 0 a 9 e a a f: `6f` é o `o`, `69` o `i`, `0a` a quebra de linha."
  },
  {
    "key": "tar",
    "what": "Junta muitos arquivos num pacote só, ou abre um pacote.",
    "flags": [
      [
        "-x",
        "extrai"
      ],
      [
        "-c",
        "cria"
      ],
      [
        "-t",
        "só lista o que tem dentro"
      ],
      [
        "-z",
        "o pacote é compactado com gzip (`.tar.gz`)"
      ],
      [
        "-f",
        "o nome do pacote vem logo depois"
      ],
      [
        "-C pasta",
        "extrai dentro dessa pasta"
      ]
    ],
    "example": {
      "cmd": "tar -czf /tmp/teste.tar.gz -C / etc/hostname && tar -tzf /tmp/teste.tar.gz",
      "out": "etc/hostname"
    }
  },
  {
    "key": "gunzip",
    "what": "Descompacta um `.gz`: `caixa.gz` vira `caixa`, e o `.gz` some.",
    "flags": [
      [
        "-k",
        "mantém o `.gz` também"
      ]
    ],
    "example": {
      "cmd": "echo oi > /tmp/oi.txt && gzip /tmp/oi.txt && gunzip /tmp/oi.txt.gz && cat /tmp/oi.txt",
      "out": "oi"
    }
  },
  {
    "key": "zcat",
    "what": "Mostra o conteúdo de um `.gz` sem descompactar o arquivo. Logs antigos costumam ficar assim (`app.log.2.gz`).",
    "example": {
      "cmd": "echo oi | gzip > /tmp/oi.gz && zcat /tmp/oi.gz",
      "out": "oi"
    },
    "note": "Dá para mandar direto para o grep: `zcat app.log.2.gz | grep ERRO`."
  },
  {
    "key": "sha256sum",
    "what": "Calcula a impressão digital (hash) de um arquivo. Mudou um byte, o hash muda inteiro.",
    "flags": [
      [
        "-c lista",
        "confere uma lista de hashes e diz `OK` ou `FAILED` para cada arquivo (*check*)"
      ]
    ],
    "example": {
      "cmd": "echo oi | sha256sum",
      "out": "03aa3f5e2779b625a455651b54866447f995a2970d164581b4073044435359ed  -"
    }
  },
  {
    "key": "chmod",
    "what": "Muda as permissões de um arquivo. Em número, cada dígito é uma soma: 4 ler, 2 escrever, 1 executar. Os três dígitos são do dono, do grupo e dos outros.",
    "flags": [
      [
        "600",
        "dono lê e escreve (4+2), grupo e outros nada"
      ],
      [
        "644",
        "dono lê e escreve, o resto só lê"
      ],
      [
        "770",
        "dono e grupo fazem tudo (4+2+1), os outros nada; numa pasta, o 1 é o direito de entrar"
      ],
      [
        "+x",
        "liga a permissão de executar para todos"
      ],
      [
        "g-w",
        "tira só a escrita do grupo (`u` dono, `g` grupo, `o` outros)"
      ]
    ],
    "example": {
      "cmd": "touch /tmp/senha.env && chmod 600 /tmp/senha.env && ls -l /tmp/senha.env",
      "out": "-rw-------    1 root     root             0 Dec 15 02:08 /tmp/senha.env"
    }
  },
  {
    "key": "chown",
    "what": "Muda o dono de um arquivo ou pasta (só o root pode).",
    "flags": [
      [
        "dono:grupo",
        "muda os dois de uma vez"
      ],
      [
        "-R",
        "vale para tudo dentro da pasta também"
      ]
    ],
    "example": {
      "cmd": "touch /tmp/relatorio.txt && chown nobody /tmp/relatorio.txt && ls -l /tmp/relatorio.txt",
      "out": "-rw-rw-rw-    1 nobody   root             0 Dec 15 02:08 /tmp/relatorio.txt"
    }
  },
  {
    "key": "su",
    "what": "Roda como outro usuário. Serve para ver o que ele consegue fazer. Para voltar a ser quem era, `exit`.",
    "aliases": [
      "su -"
    ],
    "flags": [
      [
        "-",
        "faz o login completo: entra na pasta da pessoa e carrega o ambiente dela"
      ],
      [
        "-c 'comando'",
        "roda só esse comando e volta"
      ],
      [
        "-s /bin/sh",
        "usa esse shell (usuários de serviço costumam não ter um)"
      ]
    ],
    "example": {
      "cmd": "su nobody -s /bin/sh -c id",
      "out": "uid=65534(nobody) gid=65534(nobody) groups=65534(nobody)"
    }
  },
  {
    "key": "SUID",
    "what": "Um programa com o bit SUID roda com o poder do dono do arquivo, não de quem chamou. O `passwd` é assim para poder gravar senhas. Aparece como `s` no lugar do `x`: `-rwsr-xr-x`.",
    "aliases": [
      "find -perm -4000"
    ],
    "example": {
      "cmd": "cp /bin/busybox /tmp/prog && chmod 4755 /tmp/prog && ls -l /tmp/prog",
      "out": "-rwsr-xr-x    1 root     root        808712 Dec 15 02:08 /tmp/prog"
    },
    "note": "Um script SUID do root que qualquer um pode editar é uma porta para virar root."
  },
  {
    "key": "id",
    "what": "Mostra quem você é: o número e o nome do usuário (uid), o grupo principal (gid) e todos os grupos em que você está. Com um nome depois, mostra os de outra pessoa.",
    "flags": [
      [
        "-Gn",
        "só os nomes dos grupos, numa linha"
      ]
    ],
    "example": {
      "cmd": "id && id -Gn nobody",
      "out": "uid=0(root) gid=0(root) groups=0(root),0(root),1(bin),2(daemon),3(sys),4(adm),6(disk),10(wheel),11(floppy),20(dialout),26(tape),27(video)\nnobody"
    }
  },
  {
    "key": "groups",
    "what": "Mostra só os nomes dos grupos em que você está (ou em que outra pessoa está, com o nome depois).",
    "example": {
      "cmd": "groups root",
      "out": "root bin daemon sys adm disk wheel floppy dialout tape video"
    }
  },
  {
    "key": "addgroup",
    "what": "No Alpine (BusyBox), cria um grupo, ou põe um usuário num grupo que já existe.",
    "flags": [
      [
        "addgroup equipe",
        "com um nome, cria o grupo"
      ],
      [
        "addgroup ana equipe",
        "com dois, põe a usuária `ana` no grupo `equipe`"
      ]
    ],
    "example": {
      "cmd": "addgroup equipe && addgroup bin equipe && getent group equipe",
      "out": "equipe:x:1000:bin"
    },
    "note": "No Ubuntu e no Mint os nomes são outros: `groupadd equipe` cria e `usermod -aG equipe ana` põe no grupo (sem o `-a`, ela sai de todos os outros). A pessoa precisa entrar de novo para o grupo novo valer."
  },
  {
    "key": "delgroup",
    "what": "No Alpine (BusyBox), apaga um grupo, ou tira um usuário de um grupo.",
    "flags": [
      [
        "delgroup ana equipe",
        "com dois nomes, tira a `ana` do grupo e mantém a conta"
      ],
      [
        "delgroup equipe",
        "com um nome, apaga o grupo inteiro"
      ]
    ],
    "example": {
      "cmd": "addgroup equipe2 && addgroup nobody equipe2 && id -Gn nobody && delgroup nobody equipe2 && id -Gn nobody",
      "out": "nobody equipe2\nnobody"
    },
    "note": "No Ubuntu e no Mint: `gpasswd -d ana equipe` tira do grupo e `groupdel equipe` apaga. `deluser ana` apaga a conta, que é outra coisa."
  },
  {
    "key": "chgrp",
    "what": "Muda o grupo de um arquivo ou pasta. O dono continua o mesmo.",
    "flags": [
      [
        "-R",
        "vale para tudo dentro da pasta também"
      ]
    ],
    "example": {
      "cmd": "addgroup obras && mkdir /tmp/obras && chgrp obras /tmp/obras && ls -ld /tmp/obras",
      "out": "drwxrwxrwx    2 root     obras         4096 Dec 15 02:08 /tmp/obras"
    },
    "note": "O `chown dono:grupo` faz as duas coisas de uma vez."
  },
  {
    "key": "/etc/group",
    "what": "A lista de grupos, um por linha: nome, `x`, número do grupo e os membros separados por vírgula.",
    "example": {
      "cmd": "grep wheel /etc/group",
      "out": "wheel:x:10:root"
    },
    "note": "O grupo principal de cada pessoa aparece no `/etc/passwd`, não aqui; por isso um grupo pode parecer vazio e ter gente."
  },
  {
    "key": "/etc/passwd",
    "what": "A lista de usuários da máquina, um por linha, com 7 campos separados por `:`: nome, `x`, uid, gid, descrição, pasta pessoal e shell.",
    "example": {
      "cmd": "head -n 1 /etc/passwd",
      "out": "root:x:0:0:root:/root:/bin/sh"
    },
    "note": "O uid 0 é o que faz alguém ser root, seja qual for o nome."
  },
  {
    "key": "ps",
    "what": "Lista os processos que estão rodando. Cada um tem um número, o PID, que os outros comandos usam.",
    "flags": [
      [
        "aux",
        "todos os processos, de todos os usuários, com o comando completo"
      ]
    ],
    "example": {
      "cmd": "ps aux | grep '[c]at'"
    },
    "note": "Filtrando com `grep`, o próprio grep aparece na lista. O truque `[c]at` evita isso."
  },
  {
    "key": "pgrep",
    "what": "Mostra o PID dos processos pelo nome.",
    "flags": [
      [
        "-f",
        "procura no comando inteiro, não só no nome do programa"
      ],
      [
        "-l",
        "mostra o nome junto do PID"
      ]
    ],
    "example": {
      "cmd": "sleep 300 & pgrep -l sleep"
    },
    "note": "Com `-f`, escreva `'[n]ome'`: assim o pgrep não acha a si mesmo."
  },
  {
    "key": "top",
    "what": "Lista os processos ao vivo, os que mais gastam CPU em cima, atualizando a cada poucos segundos.",
    "flags": [
      [
        "q",
        "sai"
      ],
      [
        "k",
        "pede um PID para matar"
      ]
    ]
  },
  {
    "key": "kill",
    "what": "Manda um sinal para um processo, pelo PID. Sem dizer qual, manda o TERM, que pede para ele terminar.",
    "flags": [
      [
        "-9",
        "o KILL: termina na hora, sem o programa poder se arrumar"
      ],
      [
        "-USR1",
        "um sinal livre; o programa decide o que fazer com ele"
      ],
      [
        "-l",
        "lista os sinais"
      ]
    ],
    "example": {
      "cmd": "kill -l | head -n 2",
      "out": " 1) HUP\n 2) INT"
    },
    "note": "Tente o `kill` normal antes do `-9`: ele deixa o programa fechar arquivos e apagar o que é temporário."
  },
  {
    "key": "/proc",
    "what": "Uma pasta que não está no disco: o kernel mostra ali cada processo, numa pasta com o número do PID.",
    "aliases": [
      "/proc/PID/environ",
      "ls -l /proc/PID/fd"
    ],
    "flags": [
      [
        "/proc/PID/cmdline",
        "o comando completo, separado por caracteres nulos"
      ],
      [
        "/proc/PID/environ",
        "as variáveis de ambiente do processo"
      ],
      [
        "/proc/PID/fd",
        "os arquivos que o processo tem abertos, um link por arquivo"
      ]
    ],
    "example": {
      "cmd": "exec 3< /etc/hostname && ls -l /proc/$$/fd | grep hostname",
      "out": "lr-x------    1 root     root            64 Dec 15 02:08 3 -> /etc/hostname"
    },
    "note": "`$$` é o PID do próprio shell, e o `exec 3<` abriu um arquivo nele. Um arquivo apagado que ainda está aberto aparece com `(deleted)`, e dá para ler pelo link."
  },
  {
    "key": "fuser",
    "what": "Mostra o PID de quem está com um arquivo aberto (*file user*).",
    "flags": [
      [
        "-k",
        "mata esses processos"
      ]
    ]
  },
  {
    "key": "lsof",
    "what": "Lista os arquivos abertos e quem abriu (*list open files*). Com um caminho, mostra só os desse arquivo.",
    "note": "Na prática: `lsof | grep nome-do-arquivo`."
  },
  {
    "key": "crontab",
    "what": "Cada usuário tem uma lista de tarefas que o cron roda sozinho, nas horas marcadas. Cada linha tem 5 campos de horário e o comando.",
    "aliases": [
      "cron"
    ],
    "flags": [
      [
        "-l",
        "mostra a lista"
      ],
      [
        "-e",
        "abre a lista no editor"
      ],
      [
        "30 2 * * *",
        "minuto, hora, dia do mês, mês e dia da semana: todo dia às 2h30"
      ]
    ],
    "example": {
      "cmd": "crontab -l | head -n 4",
      "out": "# do daily/weekly/monthly maintenance\n# min\thour\tday\tmonth\tweekday\tcommand\n*/15\t*\t*\t*\t*\trun-parts /etc/periodic/15min\n0\t*\t*\t*\t*\trun-parts /etc/periodic/hourly"
    }
  },
  {
    "key": "ip",
    "what": "Mostra e muda as placas de rede da máquina.",
    "flags": [
      [
        "-br",
        "uma linha por placa (*brief*)"
      ],
      [
        "addr",
        "mostra os endereços"
      ]
    ],
    "example": {
      "cmd": "ip -br addr"
    },
    "note": "A linha da `eth0` mostra o IP com a máscara, como `10.60.1.10/24`. `lo` é a placa de mentira que a máquina usa para falar consigo mesma (127.0.0.1)."
  },
  {
    "key": "netstat",
    "what": "Mostra as conexões e as portas abertas na máquina.",
    "flags": [
      [
        "-t",
        "só TCP"
      ],
      [
        "-l",
        "só as portas esperando conexão (*listen*)"
      ],
      [
        "-n",
        "números em vez de nomes"
      ],
      [
        "-p",
        "o programa dono de cada porta"
      ]
    ],
    "example": {
      "cmd": "netstat -tln 2>/dev/null",
      "out": "Active Internet connections (only servers)\nProto Recv-Q Send-Q Local Address           Foreign Address         State       \ntcp        0      0 127.0.0.11:42573        0.0.0.0:*               LISTEN      "
    },
    "note": "`0.0.0.0` quer dizer que a porta aceita conexão de qualquer rede; `127.0.0.1`, só da própria máquina."
  },
  {
    "key": "wget",
    "what": "Baixa uma página ou arquivo por HTTP.",
    "flags": [
      [
        "-q",
        "sem mensagens de progresso"
      ],
      [
        "-O-",
        "mostra na tela em vez de gravar arquivo"
      ],
      [
        "--header 'X-Nome: valor'",
        "manda um cabeçalho junto do pedido"
      ],
      [
        "-S",
        "mostra os cabeçalhos da resposta"
      ]
    ],
    "example": {
      "cmd": "wget -qO- http://127.0.0.1/ | head -n 3"
    }
  },
  {
    "key": "robots.txt",
    "what": "Arquivo na raiz de um site que pede aos buscadores para não indexar certas pastas. Não protege nada: qualquer um lê, e ele aponta justamente o que alguém queria esconder."
  },
  {
    "key": "getent",
    "what": "Pergunta ao sistema do mesmo jeito que os programas perguntam: primeiro o `/etc/hosts`, depois o DNS.",
    "flags": [
      [
        "hosts nome",
        "o IP de um nome"
      ],
      [
        "passwd usuário",
        "a linha desse usuário"
      ],
      [
        "group grupo",
        "a linha do grupo, com os membros no fim"
      ]
    ],
    "example": {
      "cmd": "getent hosts localhost",
      "out": "127.0.0.1         localhost  localhost"
    }
  },
  {
    "key": "/etc/hosts",
    "what": "Uma lista de nomes e IPs que a máquina consulta antes do DNS. Cada linha tem o IP e, depois, os nomes.",
    "aliases": [
      "cat /etc/hosts"
    ],
    "example": {
      "cmd": "cat /etc/hosts",
      "out": "127.0.0.1\tlocalhost\n10.60.1.10\tservidor"
    },
    "note": "No Docker, esse arquivo é montado de fora: dá para acrescentar linha com `>>`, mas `sed -i` falha."
  },
  {
    "key": "PATH",
    "what": "A lista de pastas onde o shell procura um comando quando você digita só o nome. As pastas são separadas por `:` e ele usa a primeira em que achar.",
    "aliases": [
      "echo $PATH",
      "export PATH"
    ],
    "flags": [
      [
        "echo $PATH",
        "mostra a lista"
      ],
      [
        "export PATH=$PATH:/opt/x/bin",
        "acrescenta uma pasta no fim, só nesta sessão"
      ]
    ],
    "example": {
      "cmd": "echo $PATH",
      "out": "/usr/local/sbin:/usr/local/bin:/usr/sbin:/usr/bin:/sbin:/bin"
    },
    "note": "`not found` com o arquivo existindo quase sempre é pasta fora do PATH."
  },
  {
    "key": "for",
    "what": "Repete um comando para cada item de uma lista. A variável recebe um item por vez.",
    "example": {
      "cmd": "for n in 1 2 3; do echo \"foto-$n.jpg\"; done",
      "out": "foto-1.jpg\nfoto-2.jpg\nfoto-3.jpg"
    },
    "note": "Antes de rodar algo destrutivo num laço, ponha `echo` na frente para ver o que ele faria."
  },
  {
    "key": "${f%.JPG}",
    "what": "Tira um final do valor da variável, se ele estiver lá. Serve para trocar a extensão de um nome.",
    "example": {
      "cmd": "f=IMG_2001.JPG; echo \"${f%.JPG}.jpg\"",
      "out": "IMG_2001.jpg"
    },
    "note": "`%` corta do fim, `#` corta do começo: `${f#IMG_}` dá `2001.JPG`."
  },
  {
    "key": "nano",
    "what": "Editor de texto que mostra os atalhos no rodapé. `^` quer dizer Ctrl.",
    "aliases": [
      "Ctrl+K"
    ],
    "flags": [
      [
        "Ctrl+O, Enter",
        "grava"
      ],
      [
        "Ctrl+X",
        "sai"
      ],
      [
        "Ctrl+K",
        "recorta a linha inteira"
      ],
      [
        "Ctrl+U",
        "cola o que foi recortado"
      ],
      [
        "Ctrl+W",
        "procura um texto"
      ]
    ]
  },
  {
    "key": "#",
    "what": "Em arquivo de configuração, a linha que começa com `#` é comentário: o programa ignora. Comentar uma linha é o jeito de desligar a opção sem apagar.",
    "example": {
      "cmd": "printf '#porta=80\\nporta=8080\\n' > /tmp/app.conf && grep -v '^#' /tmp/app.conf",
      "out": "porta=8080"
    }
  },
  {
    "key": "vi",
    "what": "Editor que abre no modo de comando: as teclas são ordens, não texto. Para escrever, entre no modo de escrever; para mandar ordens de novo, aperte Esc.",
    "aliases": [
      "i",
      ":wq"
    ],
    "flags": [
      [
        "i",
        "entra no modo de escrever, antes do cursor"
      ],
      [
        "o",
        "abre uma linha nova embaixo e entra no modo de escrever"
      ],
      [
        "Esc",
        "volta ao modo de comando"
      ],
      [
        ":wq",
        "grava e sai (Enter no fim)"
      ],
      [
        ":q!",
        "sai sem gravar"
      ],
      [
        "G",
        "vai para a última linha"
      ]
    ]
  }
];

/** A entrada de um chip: pelo texto exato, por um apelido ou pela primeira palavra (`ls -l` → `ls`). */
export function commandDoc(chip: string): CommandDoc | undefined {
  const t = chip.trim();
  return (
    COMMAND_DOCS.find((d) => d.key === t || d.aliases?.includes(t)) ??
    COMMAND_DOCS.find((d) => d.key === t.split(/\s+/)[0])
  );
}

/** As opções da entrada que aparecem no chip (`ls -lt` marca `-l` e `-t`), para destacar. */
export function chipFlags(chip: string, doc: CommandDoc): string[] {
  const words = chip.trim().split(/\s+/).slice(1);
  const letters = words.filter((w) => /^-[a-zA-Z]+$/.test(w)).flatMap((w) => [...w.slice(1)].map((l) => `-${l}`));
  return (doc.flags ?? [])
    .map(([f]) => f)
    .filter((f) => words.includes(f) || letters.includes(f.split(/\s+/)[0] ?? f) || words.some((w) => w.length > 1 && f.startsWith(w)));
}
