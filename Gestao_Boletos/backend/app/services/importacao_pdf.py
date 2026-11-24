"""Importa particularidades dos condomínios a partir do PDF OneNote."""
import re
from difflib import SequenceMatcher

import pdfplumber
from sqlalchemy.orm import Session

from app.models.cliente import Cliente
from app.models.checklist import ChecklistItem

# ── Padrões dos campos estruturados ──────────────────────────────────────────
CAMPOS_RE = {
    'vencimento':          re.compile(r'[Vv]encimento\s*:\s*(.+)', re.IGNORECASE),
    'desconto_antecipacao':re.compile(r'[Dd]esconto de antecipa[çc][aã]o\s*:\s*(.+)', re.IGNORECASE),
    'referencia':          re.compile(r'[Rr]efer[eê]ncia\s*:\s*(.+)', re.IGNORECASE),
    'banco':               re.compile(r'[Bb]anco\s*:\s*(.+)', re.IGNORECASE),
    'ultima_atualizacao':  re.compile(r'[UÚuú]ltima?\s+Atualiza[çc][aã]o\s*:\s*(.+)', re.IGNORECASE),
    'ultima_ago_age':      re.compile(r'[UÚuú]ltima?\s+AGO[:/]?\s*(.+)', re.IGNORECASE),
    'email_condominio':    re.compile(r'E[-\s]?MAIL\s*:\s*(.+)', re.IGNORECASE),
    'taxa_condominio':     re.compile(r'[Tt]axa de [Cc]ondom[íi]nio[^:]*:\s*(.+)', re.IGNORECASE),
    'fundo_reserva':       re.compile(r'[Ff]undo de (?:Reserva|Obra|Manuten[çc][aã]o)[^:]*:\s*(.+)', re.IGNORECASE),
    'forma_envio_detalhe': re.compile(r'ENVIO\s*:\s*(.+)', re.IGNORECASE),
    'observacao_boleto':   re.compile(r'OBS\s*[:\-]\s*(.+)', re.IGNORECASE),
}

# Padrões a ignorar (não são itens de checklist)
IGNORAR_RE = [
    re.compile(r'[Tt]otal de unidades\s*:', re.IGNORECASE),
    re.compile(r'[Pp][aá]gina \d+ de', re.IGNORECASE),
    re.compile(r'^[Cc]hecklist$', re.IGNORECASE),
    re.compile(r'^[Pp][aá]gina \d+', re.IGNORECASE),
]

DIAS_SEMANA = ['segunda', 'terça', 'quarta', 'quinta', 'sexta', 'sábado', 'domingo']


def _is_data(linha: str) -> bool:
    l = linha.lower()
    return any(d in l for d in DIAS_SEMANA) and re.search(r'\d{4}', linha) is not None


def _deve_ignorar(linha: str) -> bool:
    return any(p.search(linha) for p in IGNORAR_RE)


def _similaridade(a: str, b: str) -> float:
    return SequenceMatcher(None, a.lower().strip(), b.lower().strip()).ratio()


def _encontrar_cliente(nome_pdf: str, clientes: list) -> object | None:
    """Encontra o cliente mais similar pelo nome."""
    nome_clean = nome_pdf.lstrip('.').strip()
    melhor = None
    melhor_score = 0.0
    for c in clientes:
        score = _similaridade(nome_clean, c.nome)
        if score > melhor_score:
            melhor_score = score
            melhor = c
    return melhor if melhor_score >= 0.6 else None


def _parse_pagina(texto: str) -> dict:
    """Extrai dados estruturados e itens de checklist de uma página."""
    linhas = [l.strip() for l in texto.split('\n') if l.strip()]

    resultado = {k: None for k in CAMPOS_RE}
    resultado['nome'] = None
    resultado['checklist_itens'] = []

    campos_encontrados = set()
    nome_definido = False

    for linha in linhas:
        # Nome = primeira linha não-data, não-footer
        if not nome_definido:
            if not _is_data(linha) and not _deve_ignorar(linha):
                resultado['nome'] = linha.lstrip('.').strip()
                nome_definido = True
            continue

        # Tenta casar com campo estruturado
        casou = False
        for campo, regex in CAMPOS_RE.items():
            m = regex.match(linha)
            if m:
                valor = m.group(1).strip()
                if campo not in campos_encontrados and valor:
                    resultado[campo] = valor
                    campos_encontrados.add(campo)
                casou = True
                break

        if casou:
            continue

        # Ignora linhas de controle
        if _deve_ignorar(linha):
            continue

        # Linha de data
        if _is_data(linha):
            continue

        # O que sobrou é item de checklist
        resultado['checklist_itens'].append(linha)

    return resultado


def importar_pdf(db: Session, caminho: str) -> dict:
    clientes = db.query(Cliente).filter(Cliente.ativo == True).all()

    atualizados = 0
    nao_encontrados = []
    itens_criados = 0

    with pdfplumber.open(caminho) as pdf:
        for i, page in enumerate(pdf.pages):
            texto = page.extract_text()
            if not texto:
                continue

            dados = _parse_pagina(texto)
            if not dados['nome']:
                continue

            cliente = _encontrar_cliente(dados['nome'], clientes)
            if not cliente:
                nao_encontrados.append(dados['nome'])
                continue

            # Atualiza campos estruturados (só sobrescreve se tiver valor)
            for campo in ('banco', 'desconto_antecipacao', 'referencia',
                          'taxa_condominio', 'fundo_reserva', 'ultima_atualizacao',
                          'ultima_ago_age', 'email_condominio', 'forma_envio_detalhe',
                          'observacao_boleto'):
                if dados.get(campo):
                    setattr(cliente, campo, dados[campo])

            # Atualiza vencimento se não estiver preenchido
            if dados.get('vencimento') and not cliente.vencimento:
                cliente.vencimento = dados['vencimento']

            # Checklist: remove itens existentes e recria
            db.query(ChecklistItem).filter(
                ChecklistItem.cliente_id == cliente.id,
                ChecklistItem.ativo == True,
            ).delete()

            for ordem, texto_item in enumerate(dados['checklist_itens']):
                if len(texto_item) < 3:
                    continue
                db.add(ChecklistItem(
                    cliente_id=cliente.id,
                    texto=texto_item,
                    ordem=ordem,
                ))
                itens_criados += 1

            atualizados += 1

    db.commit()
    return {
        "atualizados": atualizados,
        "itens_criados": itens_criados,
        "nao_encontrados": len(nao_encontrados),
        "lista_nao_encontrados": nao_encontrados[:20],
    }
