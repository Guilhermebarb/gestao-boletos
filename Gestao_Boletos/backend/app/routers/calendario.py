from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.calendario import CalendarioGrupo, Feriado
from app.schemas.calendario import (
    CalendarioGrupoCreate, CalendarioGrupoOut,
    FeriadoCreate, FeriadoOut,
)
from app.routers.auth import get_current_user

router = APIRouter(prefix="/calendario", tags=["Calendário"])


@router.get("/grupos/{ano}/{mes}", response_model=List[CalendarioGrupoOut])
def listar_grupos(ano: int, mes: int, db: Session = Depends(get_db), _=Depends(get_current_user)):
    return db.query(CalendarioGrupo).filter(
        CalendarioGrupo.ano == ano, CalendarioGrupo.mes == mes
    ).order_by(CalendarioGrupo.grupo).all()


@router.post("/grupos", response_model=CalendarioGrupoOut, status_code=201)
def criar_ou_atualizar_grupo(
    dados: CalendarioGrupoCreate,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    existente = db.query(CalendarioGrupo).filter(
        CalendarioGrupo.grupo == dados.grupo,
        CalendarioGrupo.ano == dados.ano,
        CalendarioGrupo.mes == dados.mes,
    ).first()
    if existente:
        for campo, valor in dados.model_dump().items():
            setattr(existente, campo, valor)
        db.commit()
        db.refresh(existente)
        return existente
    novo = CalendarioGrupo(**dados.model_dump())
    db.add(novo)
    db.commit()
    db.refresh(novo)
    return novo


@router.get("/feriados", response_model=List[FeriadoOut])
def listar_feriados(db: Session = Depends(get_db), _=Depends(get_current_user)):
    return db.query(Feriado).order_by(Feriado.data).all()


@router.post("/feriados", response_model=FeriadoOut, status_code=201)
def criar_feriado(dados: FeriadoCreate, db: Session = Depends(get_db), _=Depends(get_current_user)):
    if db.query(Feriado).filter(Feriado.data == dados.data).first():
        raise HTTPException(400, "Feriado já cadastrado para esta data")
    f = Feriado(**dados.model_dump())
    db.add(f)
    db.commit()
    db.refresh(f)
    return f


@router.delete("/feriados/{feriado_id}", status_code=204)
def remover_feriado(feriado_id: int, db: Session = Depends(get_db), _=Depends(get_current_user)):
    f = db.query(Feriado).filter(Feriado.id == feriado_id).first()
    if not f:
        raise HTTPException(404, "Feriado não encontrado")
    db.delete(f)
    db.commit()
