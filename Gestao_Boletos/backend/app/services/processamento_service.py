from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import date
from app.models.cliente import Cliente
from app.models.processamento import ProcessamentoMensal
from app.models.calendario import CalendarioGrupo


def gerar_mes(db: Session, ano: int, mes: int) -> int:
    """Gera os registros de ProcessamentoMensal para todos os clientes ativos do mês."""
    mes_ref = f"{ano:04d}-{mes:02d}"

    # Verifica se o mês já foi gerado
    existente = db.query(ProcessamentoMensal).filter(
        ProcessamentoMensal.mes_referencia == mes_ref
    ).first()
    if existente:
        return 0

    clientes = db.query(Cliente).filter(Cliente.ativo == True).all()
    registros = []

    for cliente in clientes:
        # Busca datas do calendário para o grupo do cliente
        calendario = db.query(CalendarioGrupo).filter(
            CalendarioGrupo.grupo == cliente.grupo,
            CalendarioGrupo.ano == ano,
            CalendarioGrupo.mes == mes,
        ).first()

        prazo_impresso = calendario.dt_processamento if calendario else None
        prazo_email = calendario.dt_remessa if calendario else None

        proc = ProcessamentoMensal(
            cliente_id=cliente.id,
            mes_referencia=mes_ref,
            situacao="NÃO INICIADO",
            prazo_impresso=prazo_impresso,
            prazo_email=prazo_email,
        )
        registros.append(proc)

    db.bulk_save_objects(registros)
    db.commit()
    return len(registros)


def calcular_resumo(db: Session, mes_referencia: str, carteira_id: int = None) -> dict:
    query = db.query(ProcessamentoMensal).join(Cliente).filter(
        ProcessamentoMensal.mes_referencia == mes_referencia,
        Cliente.ativo == True,
    )
    if carteira_id:
        query = query.filter(Cliente.carteira_id == carteira_id)

    registros = query.all()
    total = len(registros)

    contadores = {"NÃO INICIADO": 0, "EM PROCESSAMENTO": 0, "CONCLUIDO": 0, "PENDÊNCIA": 0}
    por_carteira: dict = {}
    por_grupo: dict = {}

    for r in registros:
        contadores[r.situacao] = contadores.get(r.situacao, 0) + 1

        carteira_nome = r.cliente.carteira.nome if r.cliente.carteira else "SEM CARTEIRA"
        por_carteira.setdefault(carteira_nome, {"total": 0, "concluido": 0, "nao_iniciado": 0, "pendencia": 0})
        por_carteira[carteira_nome]["total"] += 1
        if r.situacao == "CONCLUIDO":
            por_carteira[carteira_nome]["concluido"] += 1
        elif r.situacao == "NÃO INICIADO":
            por_carteira[carteira_nome]["nao_iniciado"] += 1
        elif r.situacao == "PENDÊNCIA":
            por_carteira[carteira_nome]["pendencia"] += 1

        grupo = r.cliente.grupo
        por_grupo.setdefault(grupo, {"total": 0, "concluido": 0})
        por_grupo[grupo]["total"] += 1
        if r.situacao == "CONCLUIDO":
            por_grupo[grupo]["concluido"] += 1

    return {
        "total": total,
        "nao_iniciado": contadores.get("NÃO INICIADO", 0),
        "em_processamento": contadores.get("EM PROCESSAMENTO", 0),
        "concluido": contadores.get("CONCLUIDO", 0),
        "pendencia": contadores.get("PENDÊNCIA", 0),
        "por_carteira": por_carteira,
        "por_grupo": por_grupo,
    }


def atualizar_flags(proc: ProcessamentoMensal) -> None:
    """Atualiza flags de atraso baseado na data atual vs prazo."""
    hoje = date.today()
    proc.flag_impresso = bool(
        proc.prazo_impresso and not proc.data_processamento and hoje > proc.prazo_impresso
    )
    proc.flag_email = bool(
        proc.prazo_email and not proc.data_envio_email and hoje > proc.prazo_email
    )
