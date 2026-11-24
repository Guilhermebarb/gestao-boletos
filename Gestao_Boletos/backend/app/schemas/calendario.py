from pydantic import BaseModel
from typing import Optional
from datetime import date


class CalendarioGrupoCreate(BaseModel):
    grupo: str
    ano: int
    mes: int
    dt_processamento: Optional[date] = None
    dt_remessa: Optional[date] = None


class CalendarioGrupoOut(CalendarioGrupoCreate):
    id: int

    class Config:
        from_attributes = True


class FeriadoCreate(BaseModel):
    data: date
    descricao: Optional[str] = None


class FeriadoOut(FeriadoCreate):
    id: int

    class Config:
        from_attributes = True
