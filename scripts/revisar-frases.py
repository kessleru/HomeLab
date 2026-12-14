"""Acha frases que "comem palavra": sem verbo, curtinhas e soltas, ou com dois-pontos de efeito.

Uso (precisa de spaCy com o modelo de português):
  pip install spacy && python -m spacy download pt_core_news_md
  node scripts/textos.mjs > /tmp/textos.json && python3 scripts/revisar-frases.py /tmp/textos.json

Não é teste automático: o etiquetador erra às vezes. É uma lista para revisar com calma.
Veja a seção "Frase inteira, sem comer palavra" em docs/guia-de-escrita.md.
"""
import json
import re
import sys

import spacy

nlp = spacy.load("pt_core_news_md")
CODE = re.compile(r"`[^`]*`")
# Rótulo curto seguido de dois-pontos que só serve para criar suspense ("O estranho: ...").
# Campos de texto corrido. Nos outros (títulos, comandos, rótulos) frase curta é normal.
PROSE = {"story", "predict", "body", "more", "whatTheyDid", "md", "say", "text", "done", "failHint", "why", "reason"}
PROSE_LIST = (".explanation[",)
SHORT = 7
DRAMA = re.compile(r"^(?:[A-ZÀ-Ú][\wà-ú]*\s){0,3}[\wà-ú]+:\s+[A-ZÀ-Úa-zà-ú]")

def sentences(text):
    text = CODE.sub("CODIGO", " ".join(text.split()))
    doc = nlp(text)
    return [s for s in doc.sents if len([t for t in s if t.is_alpha]) >= 2]

def main(path):
    items = json.load(open(path))
    total = 0
    for item in items:
        key = re.sub(r"\[\d+\]$", "", item["path"]).rsplit(".", 1)[-1]
        prose = key in PROSE or any(m in item["path"] for m in PROSE_LIST)
        if not prose:
            continue
        sents = sentences(item["text"])
        for i, s in enumerate(sents):
            raw = s.text.strip()
            reasons = []
            if not any(t.pos_ in ("VERB", "AUX") for t in s):
                reasons.append("sem verbo")
            words = len([t for t in s if t.is_alpha])
            if words <= SHORT and len(sents) > 1:
                reasons.append(f"frase curta solta ({words} palavras)")
            if DRAMA.match(raw) and not raw.lower().startswith(("dica:", "exemplo:")):
                reasons.append("dois-pontos de efeito")
            if reasons:
                total += 1
                print(f"{item['file']}{item['path']}  [{', '.join(reasons)}]\n    {raw}")
    print(f"\n{total} frases para revisar", file=sys.stderr)

if __name__ == "__main__":
    main(sys.argv[1])
