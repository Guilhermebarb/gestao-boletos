from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.carteira import Carteira
from app.models.cliente import Cliente
from app.schemas.carteira import CarteiraCreate, CarteiraUpdate, CarteiraOut
from app.routers.auth import get_current_user

router = APIRouter(prefix="/carteiras", tags=["Carteiras"])


@router.get("/", response_model=List[CarteiraOut])
def listar(db: Session = Depends(get_db), _=Depends(get_current_user)):
    return db.query(Carteira).order_by(Carteira.nome).all()


@router.post("/", response_model=CarteiraOut, status_code=201)
def criar(dados: CarteiraCreate, db: Session = Depends(get_db), _=Depends(get_current_user)):
    nome = dados.nome.strip().upper()
    if db.query(Carteira).filter(Carteira.nome == nome).first():
        raise HTTPException(400, "Carteira já existe")
    c = Carteira(nome=nome)
    db.add(c)
    db.commit()
    db.refresh(c)
    return c


@router.put("/{carteira_id}", response_model=CarteiraOut)
def renomear(carteira_id: int, dados: CarteiraUpdate, db: Session = Depends(get_db), _=Depends(get_current_user)):
    c = db.query(Carteira).filter(Carteira.id == carteira_id).first()
    if not c:
        raise HTTPException(404, "Carteira não encontrada")
    if dados.nome:
        novo_nome = dados.nome.strip().upper()
        existente = db.query(Carteira).filter(Carteira.nome == novo_nome, Carteira.id != carteira_id).first()
        if existente:
            raise HTTPException(400, "Já existe uma carteira com esse nome")
        c.nome = novo_nome
    db.commit()
    db.refresh(c)
    return c


@router.delete("/{carteira_id}", status_code=204)
def deletar(carteira_id: int, db: Session = Depends(get_db), _=Depends(get_current_user)):
    c = db.query(Carteira).filter(Carteira.id == carteira_id).first()
    if not c:
        raise HTTPException(404, "Carteira não encontrada")
    if db.query(Cliente).filter(Cliente.carteira_id == carteira_id, Cliente.ativo == True).first():
        raise HTTPException(400, "Carteira possui condomínios ativos. Mova-os antes de excluir.")
    db.delete(c)
    db.commit()
