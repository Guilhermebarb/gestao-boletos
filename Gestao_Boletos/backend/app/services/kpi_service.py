from sqlalchemy.orm import Session
from sqlalchemy import func, case, and_
from datetime import date
from app.models.processamento import ProcessamentoMensal
from app.models.cliente import Cliente
from app.models.carteira import Carteira
from app.models.calendario import CalendarioGrupo


def calcular_kpis(db: Session, mes_referencia: str) -> dict:
    hoje = date.today()

    procs = (
        db.query(ProcessamentoMensal, Cliente, Carteira)
        .join(Cliente, ProcessamentoMensal.cliente_id == Cliente.id)
        .join(Carteira, Cliente.carteira_id == Carteira.id)
        .filter(
            ProcessamentoMensal.mes_referencia == mes_referencia,
            Cliente.ativo == True,
        )
        .all()
    )

    if not procs:
        return {"mes_referencia": mes_referencia, "sem_dados": True}

    total = len(procs)
    concluidos = sum(1 for p, c, _ in procs if p.situacao == "CONCLUIDO")
    em_proc = sum(1 for p, c, _ in procs if p.situacao == "EM PROCESSAMENTO")
    nao_iniciados = sum(1 for p, c, _ in procs if p.situacao == "NÃO INICIADO")
    pendencias_total = sum(1 for p, c, _ in procs if p.situacao == "PENDÊNCIA")

    pct_concluido = round(concluidos / total * 100, 1) if total else 0

    # Boletos
    boletos_total = sum(c.qtd_boletos or 0 for p, c, _ in procs if p.situacao == "CONCLUIDO")
    boletos_fisicos = sum(c.qtd_boletos or 0 for p, c, _ in procs if p.situacao == "CONCLUIDO" and c.boleto_impresso)
    boletos_digitais = boletos_total - boletos_fisicos
    resmas = round(boletos_fisicos / 500, 2) if boletos_fisicos else 0

    # Clientes em atraso (prazo vencido e não concluído)
    atrasados_impresso = sum(
        1 for p, c, _ in procs
        if p.prazo_impresso and p.prazo_impresso < hoje
        and p.situacao not in ("CONCLUIDO",)
        and c.boleto_impresso
    )
    atrasados_email = sum(
        1 for p, c, _ in procs
        if p.prazo_email and p.prazo_email < hoje
        and p.situacao not in ("CONCLUIDO",)
        and not c.boleto_impresso
    )
    total_atrasados = atrasados_impresso + atrasados_email

    # KPIs por carteira
    por_carteira = {}
    for p, c, cart in procs:
        nome = cart.nome
        if nome not in por_carteira:
            por_carteira[nome] = {
                "total": 0, "concluido": 0, "em_processamento": 0,
                "nao_iniciado": 0, "pendencia": 0,
                "atrasados": 0, "boletos": 0,
            }
        por_carteira[nome]["total"] += 1
        por_carteira[nome]["boletos"] += c.qtd_boletos or 0
        s = p.situacao
        if s == "CONCLUIDO":
            por_carteira[nome]["concluido"] += 1
        elif s == "EM PROCESSAMENTO":
            por_carteira[nome]["em_processamento"] += 1
        elif s == "NÃO INICIADO":
            por_carteira[nome]["nao_iniciado"] += 1
        elif s == "PENDÊNCIA":
            por_carteira[nome]["pendencia"] += 1

        atrasado = (
            p.prazo_impresso and p.prazo_impresso < hoje and s != "CONCLUIDO" and c.boleto_impresso
        ) or (
            p.prazo_email and p.prazo_email < hoje and s != "CONCLUIDO" and not c.boleto_impresso
        )
        if atrasado:
            por_carteira[nome]["atrasados"] += 1

    for nome in por_carteira:
        t = por_carteira[nome]["total"]
        por_carteira[nome]["pct_concluido"] = round(por_carteira[nome]["concluido"] / t * 100, 1) if t else 0

    # KPIs por grupo
    por_grupo = {}
    for p, c, _ in procs:
        g = c.grupo
        if g not in por_grupo:
            por_grupo[g] = {"total": 0, "concluido": 0, "pendencia": 0, "nao_iniciado": 0}
        por_grupo[g]["total"] += 1
        if p.situacao == "CONCLUIDO":
            por_grupo[g]["concluido"] += 1
        elif p.situacao == "PENDÊNCIA":
            por_grupo[g]["pendencia"] += 1
        elif p.situacao == "NÃO INICIADO":
            por_grupo[g]["nao_iniciado"] += 1

    for g in por_grupo:
        t = por_grupo[g]["total"]
        por_grupo[g]["pct_concluido"] = round(por_grupo[g]["concluido"] / t * 100, 1) if t else 0
        # Status geral do grupo
        if por_grupo[g]["concluido"] == t:
            por_grupo[g]["status"] = "CONCLUIDO"
        elif por_grupo[g]["concluido"] == 0 and por_grupo[g]["pendencia"] == 0:
            por_grupo[g]["status"] = "NÃO INICIADO"
        elif por_grupo[g]["pendencia"] > 0:
            por_grupo[g]["status"] = "PENDÊNCIA"
        else:
            por_grupo[g]["status"] = "EM PROCESSAMENTO"

    # Não concluídos por grupo x carteira (indicador do Excel cols L/M/N/O)
    grupos_ordem = ['G-0','G-1','G-2','G-3','G-4','G-5','G-6','G-7','G-8','G-9','CARNÊ']
    carteiras_ordem = sorted(por_carteira.keys())
    nao_concluido_grupo_carteira = {g: {} for g in grupos_ordem}
    for p, c, cart in procs:
        g = c.grupo
        nome_cart = cart.nome
        if g not in nao_concluido_grupo_carteira:
            nao_concluido_grupo_carteira[g] = {}
        if nome_cart not in nao_concluido_grupo_carteira[g]:
            nao_concluido_grupo_carteira[g][nome_cart] = {"total": 0, "nao_concluido": 0, "concluido": 0}
        nao_concluido_grupo_carteira[g][nome_cart]["total"] += 1
        if p.situacao == "CONCLUIDO":
            nao_concluido_grupo_carteira[g][nome_cart]["concluido"] += 1
        else:
            nao_concluido_grupo_carteira[g][nome_cart]["nao_concluido"] += 1

    # Top motivos de pendência
    motivos: dict = {}
    campos_pendencia = ["pendencia_01", "pendencia_02", "pendencia_03", "pendencia_04", "pendencia_05"]
    for p, c, _ in procs:
        for campo in campos_pendencia:
            motivo = getattr(p, campo)
            if motivo:
                motivos[motivo] = motivos.get(motivo, 0) + 1
    top_pendencias = sorted(
        [{"motivo": k, "quantidade": v} for k, v in motivos.items()],
        key=lambda x: x["quantidade"],
        reverse=True,
    )[:10]

    # Próximas datas de calendário
    ano, mes_num = int(mes_referencia[:4]), int(mes_referencia[5:])
    proximas_datas = (
        db.query(CalendarioGrupo)
        .filter(CalendarioGrupo.ano == ano, CalendarioGrupo.mes == mes_num)
        .order_by(CalendarioGrupo.grupo)
        .all()
    )
    calendario_grupos = [
        {
            "grupo": cg.grupo,
            "dt_processamento": cg.dt_processamento.isoformat() if cg.dt_processamento else None,
            "dt_remessa": cg.dt_remessa.isoformat() if cg.dt_remessa else None,
            "status_grupo": por_grupo.get(cg.grupo, {}).get("status", "N/A"),
        }
        for cg in proximas_datas
    ]

    # Rota (físico vs digital)
    por_rota = {}
    for p, c, _ in procs:
        rota = c.rota or "INDEFINIDO"
        if rota not in por_rota:
            por_rota[rota] = {"total": 0, "concluido": 0}
        por_rota[rota]["total"] += 1
        if p.situacao == "CONCLUIDO":
            por_rota[rota]["concluido"] += 1

    return {
        "mes_referencia": mes_referencia,
        "gerado_em": hoje.isoformat(),
        "visao_geral": {
            "total_clientes": total,
            "concluido": concluidos,
            "em_processamento": em_proc,
            "nao_iniciado": nao_iniciados,
            "pendencia": pendencias_total,
            "pct_concluido": pct_concluido,
            "total_atrasados": total_atrasados,
        },
        "boletos": {
            "total_emitidos": boletos_total,
            "fisicos": boletos_fisicos,
            "digitais": boletos_digitais,
            "resmas_papel": resmas,
            "pct_digital": round(boletos_digitais / boletos_total * 100, 1) if boletos_total else 0,
        },
        "por_carteira": por_carteira,
        "por_grupo": por_grupo,
        "nao_concluido_grupo_carteira": nao_concluido_grupo_carteira,
        "carteiras_ordem": carteiras_ordem,
        "por_rota": por_rota,
        "top_pendencias": top_pendencias,
        "calendario_grupos": calendario_grupos,
    }


def calcular_historico(db: Session, meses: list[str]) -> list[dict]:
    """Retorna evolução dos KPIs ao longo de múltiplos meses."""
    historico = []
    for mes_ref in meses:
        counts = (
            db.query(
                ProcessamentoMensal.situacao,
                func.count(ProcessamentoMensal.id).label("qtd"),
            )
            .join(Cliente)
            .filter(
                ProcessamentoMensal.mes_referencia == mes_ref,
                Cliente.ativo == True,
            )
            .group_by(ProcessamentoMensal.situacao)
            .all()
        )
        if not counts:
            continue
        total = sum(c.qtd for c in counts)
        concluido = next((c.qtd for c in counts if c.situacao == "CONCLUIDO"), 0)
        pendencia = next((c.qtd for c in counts if c.situacao == "PENDÊNCIA"), 0)
        historico.append({
            "mes": mes_ref,
            "total": total,
            "concluido": concluido,
            "pendencia": pendencia,
            "pct_concluido": round(concluido / total * 100, 1) if total else 0,
        })
    return historico
