from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Dict, List
from app.database import get_db
from app.models.dominio import Dominio
from app.schemas.dominio import DominioCreate, DominioOut, DominioUpdate
from app.routers.auth import get_current_user, require_admin

router = APIRouter(prefix="/dominios", tags=["Domínios"])

TIPOS_VALIDOS = {"SITUACAO", "STATUS_CONSUMOS", "STATUS_CONTABIL", "RESPONSAVEL", "CHECK_STATUS", "PENDENCIA", "BANCO", "CONSUMO"}


@router.get("/", response_model=Dict[str, List[str]])
def listar_por_tipo(db: Session = Depends(get_db), _=Depends(get_current_user)):
    """Retorna todos os domínios ativos agrupados por tipo, ordenados."""
    dominios = db.query(Dominio).filter(Dominio.ativo == True).order_by(Dominio.tipo, Dominio.ordem, Dominio.valor).all()
    resultado: Dict[str, List[str]] = {t: [] for t in TIPOS_VALIDOS}
    for d in dominios:
        if d.tipo in resultado:
            resultado[d.tipo].append(d.valor)
        else:
            resultado[d.tipo] = [d.valor]
    return resultado


@router.get("/completo", response_model=List[DominioOut])
def listar_completo(db: Session = Depends(get_db), _=Depends(require_admin)):
    """Lista todos os registros (admin) para gerenciamento."""
    return db.query(Dominio).order_by(Dominio.tipo, Dominio.ordem, Dominio.valor).all()


@router.post("/", response_model=DominioOut, status_code=201)
def criar(dados: DominioCreate, db: Session = Depends(get_db), _=Depends(require_admin)):
    existente = db.query(Dominio).filter(Dominio.tipo == dados.tipo, Dominio.valor == dados.valor).first()
    if existente:
        raise HTTPException(400, "Valor já cadastrado para este tipo")
    d = Dominio(tipo=dados.tipo.upper(), valor=dados.valor, ordem=dados.ordem)
    db.add(d)
    db.commit()
    db.refresh(d)
    return d


@router.put("/{dominio_id}", response_model=DominioOut)
def atualizar(dominio_id: int, dados: DominioUpdate, db: Session = Depends(get_db), _=Depends(require_admin)):
    d = db.query(Dominio).filter(Dominio.id == dominio_id).first()
    if not d:
        raise HTTPException(404, "Domínio não encontrado")
    if dados.valor is not None:
        d.valor = dados.valor
    if dados.ordem is not None:
        d.ordem = dados.ordem
    if dados.ativo is not None:
        d.ativo = dados.ativo
    db.commit()
    db.refresh(d)
    return d


@router.delete("/{dominio_id}", status_code=204)
def deletar(dominio_id: int, db: Session = Depends(get_db), _=Depends(require_admin)):
    d = db.query(Dominio).filter(Dominio.id == dominio_id).first()
    if not d:
        raise HTTPException(404, "Domínio não encontrado")
    db.delete(d)
    db.commit()
