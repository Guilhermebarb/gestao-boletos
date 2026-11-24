from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from pydantic import BaseModel
from app.database import get_db
from app.models.checklist import ChecklistItem, ChecklistExecucao
from app.models.cliente import Cliente
from app.routers.auth import get_current_user
from app.services.log_service import registrar as log

router = APIRouter(prefix="/checklist", tags=["Checklist"])


# ── Schemas ──────────────────────────────────────────────────────────────────

class ItemCreate(BaseModel):
    texto: str
    ordem: int = 0

class ItemOut(BaseModel):
    id: int
    cliente_id: int
    texto: str
    ordem: int
    ativo: bool
    class Config:
        from_attributes = True

class ExecucaoCreate(BaseModel):
    mes_referencia: str
    observacao: Optional[str] = None
    itens_marcados: List[int] = []

class ExecucaoOut(BaseModel):
    id: int
    cliente_id: int
    mes_referencia: str
    observacao: Optional[str]
    itens_marcados: List[int] = []
    total_itens: int
    itens_concluidos: int
    criado_em: str
    class Config:
        from_attributes = True

    @classmethod
    def from_orm(cls, obj):
        d = {c.name: getattr(obj, c.name) for c in obj.__table__.columns}
        d['criado_em'] = obj.criado_em.isoformat() if obj.criado_em else ''
        d['itens_marcados'] = obj.itens_marcados or []
        return cls(**d)

class ClienteChecklistOut(BaseModel):
    itens: List[ItemOut]
    execucoes: List[dict]

class ClienteDetalhesUpdate(BaseModel):
    referencia: Optional[str] = None
    ultima_atualizacao: Optional[str] = None
    forma_envio_detalhe: Optional[str] = None
    banco: Optional[str] = None
    desconto_antecipacao: Optional[str] = None
    taxa_condominio: Optional[str] = None
    fundo_reserva: Optional[str] = None
    ultima_ago_age: Optional[str] = None
    email_condominio: Optional[str] = None
    observacao_boleto: Optional[str] = None
    consumo: Optional[str] = None


# ── Endpoints ─────────────────────────────────────────────────────────────────

@router.get("/{cliente_id}", response_model=dict)
def get_checklist(cliente_id: int, db: Session = Depends(get_db), _=Depends(get_current_user)):
    cliente = db.query(Cliente).filter(Cliente.id == cliente_id).first()
    if not cliente:
        raise HTTPException(404, "Cliente não encontrado")

    itens = db.query(ChecklistItem).filter(
        ChecklistItem.cliente_id == cliente_id,
        ChecklistItem.ativo == True,
    ).order_by(ChecklistItem.ordem).all()

    execucoes = db.query(ChecklistExecucao).filter(
        ChecklistExecucao.cliente_id == cliente_id,
    ).order_by(ChecklistExecucao.criado_em.desc()).limit(12).all()

    return {
        "referencia": cliente.referencia,
        "ultima_atualizacao": cliente.ultima_atualizacao,
        "forma_envio_detalhe": cliente.forma_envio_detalhe,
        "banco": cliente.banco,
        "desconto_antecipacao": cliente.desconto_antecipacao,
        "taxa_condominio": cliente.taxa_condominio,
        "fundo_reserva": cliente.fundo_reserva,
        "ultima_ago_age": cliente.ultima_ago_age,
        "email_condominio": cliente.email_condominio,
        "observacao_boleto": cliente.observacao_boleto,
        "consumo": cliente.consumo,
        "itens": [{"id": i.id, "texto": i.texto, "ordem": i.ordem} for i in itens],
        "execucoes": [
            {
                "id": e.id,
                "mes_referencia": e.mes_referencia,
                "observacao": e.observacao,
                "itens_marcados": e.itens_marcados or [],
                "total_itens": e.total_itens,
                "itens_concluidos": e.itens_concluidos,
                "usuario_nome": e.usuario_nome,
                "criado_em": e.criado_em.strftime("%d/%m/%Y %H:%M") if e.criado_em else "",
            }
            for e in execucoes
        ],
    }


@router.put("/{cliente_id}/detalhes")
def atualizar_detalhes(cliente_id: int, dados: ClienteDetalhesUpdate, db: Session = Depends(get_db), _=Depends(get_current_user)):
    cliente = db.query(Cliente).filter(Cliente.id == cliente_id).first()
    if not cliente:
        raise HTTPException(404, "Cliente não encontrado")
    for k, v in dados.model_dump(exclude_unset=True).items():
        setattr(cliente, k, v)
    db.commit()
    return {"ok": True}


@router.post("/{cliente_id}/itens", response_model=ItemOut, status_code=201)
def criar_item(cliente_id: int, dados: ItemCreate, db: Session = Depends(get_db), _=Depends(get_current_user)):
    item = ChecklistItem(cliente_id=cliente_id, texto=dados.texto, ordem=dados.ordem)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.put("/itens/{item_id}", response_model=ItemOut)
def atualizar_item(item_id: int, dados: ItemCreate, db: Session = Depends(get_db), _=Depends(get_current_user)):
    item = db.query(ChecklistItem).filter(ChecklistItem.id == item_id).first()
    if not item:
        raise HTTPException(404, "Item não encontrado")
    item.texto = dados.texto
    item.ordem = dados.ordem
    db.commit()
    db.refresh(item)
    return item


@router.delete("/itens/{item_id}", status_code=204)
def deletar_item(item_id: int, db: Session = Depends(get_db), _=Depends(get_current_user)):
    item = db.query(ChecklistItem).filter(ChecklistItem.id == item_id).first()
    if not item:
        raise HTTPException(404, "Item não encontrado")
    item.ativo = False
    db.commit()


@router.post("/{cliente_id}/execucoes", status_code=201)
def executar_checklist(cliente_id: int, dados: ExecucaoCreate, db: Session = Depends(get_db), usuario=Depends(get_current_user)):
    total = db.query(ChecklistItem).filter(
        ChecklistItem.cliente_id == cliente_id,
        ChecklistItem.ativo == True,
    ).count()

    exec_ = ChecklistExecucao(
        cliente_id=cliente_id,
        mes_referencia=dados.mes_referencia,
        observacao=dados.observacao,
        itens_marcados=dados.itens_marcados,
        total_itens=total,
        itens_concluidos=len(dados.itens_marcados),
        usuario_id=usuario.id,
        usuario_nome=usuario.nome,
    )
    db.add(exec_)
    log(db, "EXECUTAR_CHECKLIST", usuario, "checklist_execucao", cliente_id,
        {"mes": dados.mes_referencia, "marcados": len(dados.itens_marcados), "total": total})
    db.commit()
    db.refresh(exec_)
    return {
        "id": exec_.id,
        "mes_referencia": exec_.mes_referencia,
        "itens_concluidos": exec_.itens_concluidos,
        "total_itens": exec_.total_itens,
        "usuario_nome": exec_.usuario_nome,
        "criado_em": exec_.criado_em.strftime("%d/%m/%Y %H:%M") if exec_.criado_em else "",
    }
