from pydantic import BaseModel
from typing import Optional


class DominioCreate(BaseModel):
    tipo: str
    valor: str
    ordem: int = 0


class DominioUpdate(BaseModel):
    valor: Optional[str] = None
    ordem: Optional[int] = None
    ativo: Optional[bool] = None


class DominioOut(BaseModel):
    id: int
    tipo: str
    valor: str
    ordem: int
    ativo: bool

    class Config:
        from_attributes = True
