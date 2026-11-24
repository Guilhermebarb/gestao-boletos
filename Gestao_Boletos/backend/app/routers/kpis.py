from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.services.kpi_service import calcular_kpis, calcular_historico
from app.routers.auth import get_current_user

router = APIRouter(prefix="/kpis", tags=["KPIs"])


@router.get("/{mes_referencia}")
def kpis_mes(
    mes_referencia: str,
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    return calcular_kpis(db, mes_referencia)


@router.get("/historico/evolucao")
def historico(
    meses: List[str] = Query(..., description="Lista de meses no formato YYYY-MM"),
    db: Session = Depends(get_db),
    _=Depends(get_current_user),
):
    return calcular_historico(db, meses)
