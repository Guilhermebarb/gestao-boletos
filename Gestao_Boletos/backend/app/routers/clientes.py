from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models.cliente import Cliente
from app.models.carteira import Carteira
from app.schemas.cliente import ClienteCreate, ClienteUpdate, ClienteOut
from app.routers.auth import get_current_user

router = APIRouter(prefix="/clientes", tags=["Clientes"])


def _enrich(c: Cliente) -> dict:
    d = {col.name: getattr(c, col.name) for col in c.__table__.columns}
    d["carteira_nome"] = c.carteira.nome if c.carteira else None
    return d


@router.get("/", response_model=List[ClienteOut])
def listar(
    carteira_id: Optional[int] = None,
    grupo: Optional[str] = None,
    ativo: bool = True,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    q = db.query(Cliente).filter(Cliente.ativo == ativo)
    if carteira_id:
        q = q.filter(Cliente.carteira_id == carteira_id)
    if grupo:
        q = q.filter(Cliente.grupo == grupo)
    return [_enrich(c) for c in q.order_by(Cliente.nome).all()]


@router.get("/{cliente_id}", response_model=ClienteOut)
def obter(cliente_id: int, db: Session = Depends(get_db), _=Depends(get_current_user)):
    c = db.query(Cliente).filter(Cliente.id == cliente_id).first()
    if not c:
        raise HTTPException(404, "Cliente não encontrado")
    return _enrich(c)


@router.post("/", response_model=ClienteOut, status_code=201)
def criar(dados: ClienteCreate, db: Session = Depends(get_db), _=Depends(get_current_user)):
    if not db.query(Carteira).filter(Carteira.id == dados.carteira_id).first():
        raise HTTPException(400, "Carteira não encontrada")
    c = Cliente(**dados.model_dump())
    db.add(c)
    db.commit()
    db.refresh(c)
    return _enrich(c)


@router.patch("/{cliente_id}", response_model=ClienteOut)
def atualizar(cliente_id: int, dados: ClienteUpdate, db: Session = Depends(get_db), _=Depends(get_current_user)):
    c = db.query(Cliente).filter(Cliente.id == cliente_id).first()
    if not c:
        raise HTTPException(404, "Cliente não encontrado")
    for campo, valor in dados.model_dump(exclude_unset=True).items():
        setattr(c, campo, valor)
    db.commit()
    db.refresh(c)
    return _enrich(c)


@router.delete("/{cliente_id}", status_code=204)
def desativar(cliente_id: int, db: Session = Depends(get_db), _=Depends(get_current_user)):
    c = db.query(Cliente).filter(Cliente.id == cliente_id).first()
    if not c:
        raise HTTPException(404, "Cliente não encontrado")
    c.ativo = False
    db.commit()
