from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import or_
from sqlalchemy.orm import Session, joinedload
from typing import List, Optional
from datetime import date
from app.database import get_db
from app.models.processamento import ProcessamentoMensal
from app.models.processamento_historico import ProcessamentoStatusHistorico
from app.models.cliente import Cliente
from app.schemas.processamento import ProcessamentoOut, ProcessamentoUpdate, ProcessamentoResumo, HistoricoStatusOut
from app.services.processamento_service import gerar_mes, calcular_resumo, atualizar_flags
from app.routers.auth import get_current_user
from app.services.log_service import registrar as log

router = APIRouter(prefix="/processamentos", tags=["Processamentos"])


def _enrich(p: ProcessamentoMensal) -> dict:
    d = {col.name: getattr(p, col.name) for col in p.__table__.columns}
    if p.cliente:
        d["cliente_nome"] = p.cliente.nome
        d["cliente_grupo"] = p.cliente.grupo
        d["cliente_rota"] = p.cliente.rota
        d["cliente_carteira"] = p.cliente.carteira.nome if p.cliente.carteira else None
        d["cliente_contador"] = p.cliente.contador
        d["cliente_vencimento"] = p.cliente.vencimento
        d["cliente_pontualidade"] = p.cliente.pontualidade
        d["cliente_qtd_boletos"] = p.cliente.qtd_boletos
        d["cliente_boleto_impresso"] = p.cliente.boleto_impresso
        d["cliente_taxas_consumo"] = p.cliente.taxas_consumo
    return d


@router.get("/resumo/{mes_referencia}", response_model=ProcessamentoResumo)
def resumo(
    mes_referencia: str,
    carteira_id: Optional[int] = None,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    return calcular_resumo(db, mes_referencia, carteira_id)


@router.get("/{mes_referencia}", response_model=List[ProcessamentoOut])
def listar(
    mes_referencia: str,
    carteira_id: Optional[int] = None,
    grupo: Optional[str] = None,
    situacao: Optional[str] = None,
    atrasado: Optional[bool] = None,
    pendencia_motivo: Optional[str] = None,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    q = (
        db.query(ProcessamentoMensal)
        .join(Cliente)
        .options(joinedload(ProcessamentoMensal.cliente).joinedload(Cliente.carteira))
        .filter(ProcessamentoMensal.mes_referencia == mes_referencia, Cliente.ativo == True)
    )
    if carteira_id:
        q = q.filter(Cliente.carteira_id == carteira_id)
    if grupo:
        q = q.filter(Cliente.grupo == grupo)
    if situacao:
        q = q.filter(ProcessamentoMensal.situacao == situacao)
    if pendencia_motivo:
        q = q.filter(or_(
            ProcessamentoMensal.pendencia_01 == pendencia_motivo,
            ProcessamentoMensal.pendencia_02 == pendencia_motivo,
            ProcessamentoMensal.pendencia_03 == pendencia_motivo,
            ProcessamentoMensal.pendencia_04 == pendencia_motivo,
            ProcessamentoMensal.pendencia_05 == pendencia_motivo,
        ))

    registros = q.order_by(Cliente.nome).all()
    for r in registros:
        atualizar_flags(r)
    db.commit()

    if atrasado:
        hoje = date.today()
        registros = [
            r for r in registros
            if r.situacao != "CONCLUIDO" and (
                (r.prazo_impresso and r.prazo_impresso < hoje and r.cliente.boleto_impresso)
                or (r.prazo_email and r.prazo_email < hoje and not r.cliente.boleto_impresso)
            )
        ]

    return [_enrich(r) for r in registros]


@router.post("/gerar/{ano}/{mes}", status_code=201)
def gerar(ano: int, mes: int, db: Session = Depends(get_db), _=Depends(get_current_user)):
    qtd = gerar_mes(db, ano, mes)
    if qtd == 0:
        return {"mensagem": f"Mês {ano}-{mes:02d} já foi gerado anteriormente"}
    return {"mensagem": f"{qtd} registros gerados para {ano}-{mes:02d}"}


@router.get("/{processamento_id}/historico", response_model=List[HistoricoStatusOut])
def historico_status(
    processamento_id: int,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    registros = (
        db.query(ProcessamentoStatusHistorico)
        .filter(ProcessamentoStatusHistorico.processamento_id == processamento_id)
        .order_by(ProcessamentoStatusHistorico.criado_em.desc())
        .all()
    )
    return [
        {
            "situacao": r.situacao,
            "usuario_nome": r.usuario_nome,
            "criado_em": r.criado_em.strftime("%d/%m/%Y %H:%M") if r.criado_em else "",
        }
        for r in registros
    ]


@router.patch("/{processamento_id}", response_model=ProcessamentoOut)
def atualizar(
    processamento_id: int,
    dados: ProcessamentoUpdate,
    db: Session = Depends(get_db),
    usuario=Depends(get_current_user),
):
    p = (
        db.query(ProcessamentoMensal)
        .options(joinedload(ProcessamentoMensal.cliente).joinedload(Cliente.carteira))
        .filter(ProcessamentoMensal.id == processamento_id)
        .first()
    )
    if not p:
        raise HTTPException(404, "Processamento não encontrado")

    alteracoes = dados.model_dump(exclude_unset=True)
    situacao_anterior = p.situacao

    for campo, valor in alteracoes.items():
        setattr(p, campo, valor)

    nova_situacao = alteracoes.get("situacao")
    if nova_situacao and nova_situacao != situacao_anterior:
        if nova_situacao == "PENDÊNCIA":
            p.situacao_anterior_pendencia = situacao_anterior
        elif situacao_anterior == "PENDÊNCIA":
            p.situacao_anterior_pendencia = None

        db.add(ProcessamentoStatusHistorico(
            processamento_id=p.id,
            situacao=nova_situacao,
            usuario_id=usuario.id,
            usuario_nome=usuario.nome,
        ))

    atualizar_flags(p)
    log(db, "UPDATE_PROCESSAMENTO", usuario, "processamento", processamento_id,
        {"cliente": p.cliente.nome if p.cliente else None, "campos": list(alteracoes.keys())})
    db.commit()
    db.refresh(p)
    return _enrich(p)
