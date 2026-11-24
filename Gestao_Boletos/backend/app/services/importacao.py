"""Importa dados das planilhas Excel para o banco de dados."""
import re
import unicodedata
import openpyxl
from sqlalchemy.orm import Session
from app.models.carteira import Carteira
from app.models.cliente import Cliente
from app.models.calendario import CalendarioGrupo
from app.models.processamento import ProcessamentoMensal


GRUPOS_VALIDOS = {f"G-{i}" for i in range(10)} | {"CARNÊ"}
ROTAS_VALIDAS = {"SEG", "TER", "QUA", "QUI", "DIGITAL"}


def _bool(valor) -> bool:
    if isinstance(valor, bool):
        return valor
    return str(valor).strip().upper() == "SIM"


def importar_base(db: Session, caminho: str) -> dict:
    """Importa a aba BASE da planilha de controle."""
    wb = openpyxl.load_workbook(caminho, data_only=True)
    ws = wb["BASE"]

    # Garante carteiras
    carteiras_map = {}
    for nome in ["CARTEIRA 1", "CARTEIRA 2", "CARTEIRA 3"]:
        c = db.query(Carteira).filter(Carteira.nome == nome).first()
        if not c:
            c = Carteira(nome=nome)
            db.add(c)
            db.flush()
        carteiras_map[nome] = c.id

    criados = 0
    atualizados = 0
    ignorados = 0

    for row in ws.iter_rows(min_row=2, values_only=True):
        nome = row[0]
        if not nome:
            continue

        responsavel_raw = str(row[1]).strip().upper() if row[1] else ""
        carteira_nome = responsavel_raw if responsavel_raw in carteiras_map else None
        if not carteira_nome:
            ignorados += 1
            continue

        grupo = str(row[2]).strip().upper() if row[2] else ""
        rota = str(row[3]).strip().upper() if row[3] else ""

        dados = dict(
            carteira_id=carteiras_map[carteira_nome],
            grupo=grupo,
            rota=rota,
            lpc_liberado=_bool(row[4]),
            contador=str(row[5]).strip() if row[5] else None,
            vencimento=str(row[6]).strip() if row[6] else None,
            pontualidade=str(row[7]).strip() if row[7] else None,
            atrasa_consumo=_bool(row[8]),
            taxas_consumo=_bool(row[9]),
            boleto_impresso=_bool(row[10]),
            qtd_boletos=int(row[11]) if row[11] and str(row[11]).isdigit() else None,
            ind_lct=int(row[13]) if row[13] and str(row[13]).isdigit() else None,
            lcto=str(row[14]).strip() if row[14] else None,
            data_envio_consumo=str(row[15]).strip() if row[15] else None,
            data_melhor=int(row[16]) if row[16] and str(row[16]).isdigit() else None,
            reservas=str(row[17]).strip() if row[17] else None,
            consumo_agua=str(row[18]).strip() if row[18] else None,
            energia=str(row[19]).strip() if row[19] else None,
            gas=str(row[20]).strip() if row[20] else None,
            carregador_eletrico=str(row[21]).strip() if row[21] else None,
            outros_consumos=str(row[22]).strip() if row[22] else None,
        )

        existente = db.query(Cliente).filter(Cliente.nome == str(nome).strip()).first()
        if existente:
            for k, v in dados.items():
                setattr(existente, k, v)
            atualizados += 1
        else:
            db.add(Cliente(nome=str(nome).strip(), **dados))
            criados += 1

    db.commit()
    return {"criados": criados, "atualizados": atualizados, "ignorados": ignorados}


def importar_calendario(db: Session, caminho: str) -> dict:
    """
    Importa a aba CalendárioBoleto2026.
    Estrutura: calendário mensal onde células marcadas com 'G-X P' ou 'G-X E'
    indicam datas de processamento e remessa por grupo.
    """
    wb = openpyxl.load_workbook(caminho, data_only=True)
    ws = wb["CalendárioBoleto2026"]

    # Mapeia colunas de cada mês: col_inicio → (ano, mes)
    # Linha 1 tem os cabeçalhos dos meses: "2026 JANEIRO", etc.
    meses_map = {
        "JANEIRO": 1, "FEVEREIRO": 2, "MARÇO": 3, "ABRIL": 4,
        "MAIO": 5, "JUNHO": 6, "JULHO": 7, "AGOSTO": 8,
        "SETEMBRO": 9, "OUTUBRO": 10, "NOVEMBRO": 11, "DEZEMBRO": 12,
    }
    col_mes = {}  # col_index → (ano, mes)
    for cell in ws[1]:
        if cell.value and isinstance(cell.value, str):
            parts = cell.value.strip().split()
            if len(parts) == 2 and parts[1].upper() in meses_map:
                col_mes[cell.column] = (int(parts[0]), meses_map[parts[1].upper()])

    # Coleta datas e anotações por (grupo, ano, mes)
    dados: dict = {}

    for row in ws.iter_rows(min_row=3):
        for cell in row:
            val = cell.value
            if not val or not isinstance(val, str):
                continue
            val = val.strip().upper()

            # Determina qual mês esta coluna pertence
            mes_ref = None
            for col_inicio in sorted(col_mes.keys()):
                if cell.column >= col_inicio and cell.column < col_inicio + 8:
                    mes_ref = col_mes[col_inicio]
                    break
            if not mes_ref:
                continue

            # Pega a data da linha 2 (cabeçalho de datas) na mesma coluna
            data_cell = ws.cell(row=cell.row, column=cell.column)

            # Detecta G-X P ou G-X E
            import re
            match = re.match(r"(G-\d+|CARNÊ)\s+(P|E)$", val)
            if not match:
                continue

            grupo = match.group(1)
            tipo = match.group(2)  # P = processamento, E = remessa
            ano, mes = mes_ref

            key = (grupo, ano, mes)
            if key not in dados:
                dados[key] = {"dt_processamento": None, "dt_remessa": None}

            # Busca a data real na linha de datas (linhas 3, 10, 17, 24, 31 — semanas)
            # A data está na célula da mesma coluna, linha de semana anterior
            for row_date in ws.iter_rows(min_row=3, max_row=cell.row, min_col=cell.column, max_col=cell.column):
                for dc in row_date:
                    if dc.value and hasattr(dc.value, "date"):
                        if tipo == "P":
                            dados[key]["dt_processamento"] = dc.value.date()
                        else:
                            dados[key]["dt_remessa"] = dc.value.date()

    importados = 0
    for (grupo, ano, mes), datas in dados.items():
        existente = db.query(CalendarioGrupo).filter(
            CalendarioGrupo.grupo == grupo,
            CalendarioGrupo.ano == ano,
            CalendarioGrupo.mes == mes,
        ).first()
        if existente:
            existente.dt_processamento = datas["dt_processamento"]
            existente.dt_remessa = datas["dt_remessa"]
        else:
            db.add(CalendarioGrupo(
                grupo=grupo, ano=ano, mes=mes,
                dt_processamento=datas["dt_processamento"],
                dt_remessa=datas["dt_remessa"],
            ))
        importados += 1

    db.commit()
    return {"importados": importados}


MESES_NOME = {
    "JANEIRO": "01", "FEVEREIRO": "02", "MARÇO": "03", "ABRIL": "04",
    "MAIO": "05", "JUNHO": "06", "JULHO": "07", "AGOSTO": "08",
    "SETEMBRO": "09", "OUTUBRO": "10", "NOVEMBRO": "11", "DEZEMBRO": "12",
}


def _to_date(val):
    if val is None:
        return None
    if hasattr(val, "date"):
        return val.date()
    return None


def _norm_header(valor) -> str:
    """Normaliza um cabeçalho para comparação: maiúsculas, sem acento, espaços únicos."""
    if valor is None:
        return ""
    s = unicodedata.normalize("NFKD", str(valor))
    s = "".join(c for c in s if not unicodedata.combining(c))
    return re.sub(r"\s+", " ", s).strip().upper()


# A ordem das colunas varia de planilha para planilha (e até o nome do cabeçalho
# muda entre meses, ex: "SITUAÇÃO" vs "PROCESSAMENTO STATUS"). Por isso as colunas
# são localizadas pelo nome do cabeçalho, com aliases para as variações conhecidas.
COLUNAS_CONTROLE_MENSAL = {
    "cliente": ["CLIENTES", "CLIENTE"],
    "competencia_apl": ["COMPETENCIA APL"],
    "data_processamento": ["DATA PROCESSAMENTO / IMPRESSAO"],
    "prazo_impresso": ["PRAZO IMPRESSO"],
    "data_envio_email": ["DATA ENVIO EMAIL"],
    "prazo_email": ["PRAZO EMAIL"],
    "check_status": ["CHECK"],
    "responsavel_check": ["RESPONSAVEL PELO CHECK"],
    "status_consumos": ["STATUS CONSUMOS", "CONSUMOS STATUS"],
    "responsavel_importacao": ["RESPONSAVEL PELA IMPORTACAO"],
    "situacao": ["SITUACAO", "PROCESSAMENTO STATUS"],
    "pendencia_01": ["PENDENCIA 01"],
    "pendencia_02": ["PENDENCIA 02"],
    "pendencia_03": ["PENDENCIA 03"],
    "pendencia_04": ["PENDENCIA 04"],
    "pendencia_05": ["PENDENCIA 05"],
    "flag_impresso": ["FLAG IMPRESSO"],
    "flag_email": ["FLAG EMAIL"],
}


def _localizar_cabecalho(ws) -> int:
    """Retorna o número da linha cuja primeira coluna é 'CLIENTES'."""
    for r in range(1, 30):
        if _norm_header(ws.cell(row=r, column=1).value) in ("CLIENTES", "CLIENTE"):
            return r
    raise ValueError("Linha de cabeçalho (coluna 'CLIENTES') não encontrada na planilha")


def _mapear_colunas(ws, linha_cabecalho: int) -> dict:
    cabecalho = [_norm_header(c.value) for c in ws[linha_cabecalho]]
    indices = {}
    for campo, aliases in COLUNAS_CONTROLE_MENSAL.items():
        for i, valor in enumerate(cabecalho):
            if valor in aliases:
                indices[campo] = i
                break
    faltando = [c for c in ("cliente", "situacao") if c not in indices]
    if faltando:
        raise ValueError(f"Colunas obrigatórias não encontradas na planilha: {faltando}")
    return indices


def importar_controle_mensal(db: Session, caminho: str) -> dict:
    """Importa dados da aba mensal (ex: 'MAIO 2026') para ProcessamentoMensal."""
    wb = openpyxl.load_workbook(caminho, data_only=True)

    aba = next(
        (n for n in wb.sheetnames if n.upper() not in ("BASE", "TB_DOMINIO", "CALENDÁRIOBOLETO2026")),
        None,
    )
    if not aba:
        raise ValueError("Aba de controle mensal não encontrada na planilha")

    partes = aba.upper().split()
    if len(partes) != 2 or partes[0] not in MESES_NOME or not partes[1].isdigit():
        raise ValueError(f"Nome de aba inesperado: '{aba}'. Esperado ex: 'MAIO 2026'")
    mes_ref = f"{partes[1]}-{MESES_NOME[partes[0]]}"

    ws = wb[aba]
    linha_cabecalho = _localizar_cabecalho(ws)
    col = _mapear_colunas(ws, linha_cabecalho)

    def valor(row, campo):
        i = col.get(campo)
        return row[i] if i is not None else None

    atualizados = 0
    criados = 0
    nao_encontrados = 0

    for row in ws.iter_rows(min_row=linha_cabecalho + 1, values_only=True):
        nome = valor(row, "cliente")
        if not nome or not str(nome).strip():
            continue

        cliente = db.query(Cliente).filter(Cliente.nome == str(nome).strip()).first()
        if not cliente:
            nao_encontrados += 1
            continue

        proc = db.query(ProcessamentoMensal).filter(
            ProcessamentoMensal.cliente_id == cliente.id,
            ProcessamentoMensal.mes_referencia == mes_ref,
        ).first()

        is_novo = proc is None
        if is_novo:
            proc = ProcessamentoMensal(
                cliente_id=cliente.id,
                mes_referencia=mes_ref,
                situacao="NÃO INICIADO",
            )
            db.add(proc)
            db.flush()

        proc.competencia_apl       = str(valor(row, "competencia_apl")).strip() if valor(row, "competencia_apl") else None
        proc.data_processamento    = _to_date(valor(row, "data_processamento"))
        proc.prazo_impresso        = _to_date(valor(row, "prazo_impresso"))
        proc.data_envio_email      = _to_date(valor(row, "data_envio_email"))
        proc.prazo_email           = _to_date(valor(row, "prazo_email"))
        proc.check_status          = str(valor(row, "check_status")).strip() if valor(row, "check_status") else None
        proc.responsavel_check     = str(valor(row, "responsavel_check")).strip() if valor(row, "responsavel_check") else None
        proc.status_consumos       = str(valor(row, "status_consumos")).strip() if valor(row, "status_consumos") else None
        proc.responsavel_importacao = str(valor(row, "responsavel_importacao")).strip() if valor(row, "responsavel_importacao") else None
        if valor(row, "situacao"):
            proc.situacao          = str(valor(row, "situacao")).strip()
        proc.pendencia_01          = str(valor(row, "pendencia_01")).strip() if valor(row, "pendencia_01") else None
        proc.pendencia_02          = str(valor(row, "pendencia_02")).strip() if valor(row, "pendencia_02") else None
        proc.pendencia_03          = str(valor(row, "pendencia_03")).strip() if valor(row, "pendencia_03") else None
        proc.pendencia_04          = str(valor(row, "pendencia_04")).strip() if valor(row, "pendencia_04") else None
        proc.pendencia_05          = str(valor(row, "pendencia_05")).strip() if valor(row, "pendencia_05") else None
        flag_impresso = valor(row, "flag_impresso")
        if flag_impresso is not None:
            proc.flag_impresso = flag_impresso if isinstance(flag_impresso, bool) else str(flag_impresso).upper() == "TRUE"
        flag_email = valor(row, "flag_email")
        if flag_email is not None:
            proc.flag_email = flag_email if isinstance(flag_email, bool) else str(flag_email).upper() == "TRUE"

        if is_novo:
            criados += 1
        else:
            atualizados += 1

    db.commit()
    return {"mes_referencia": mes_ref, "criados": criados, "atualizados": atualizados, "nao_encontrados": nao_encontrados}
