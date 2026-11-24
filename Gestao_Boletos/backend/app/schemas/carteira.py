from pydantic import BaseModel
from typing import Optional


class CarteiraCreate(BaseModel):
    nome: str


class CarteiraUpdate(BaseModel):
    nome: Optional[str] = None


class CarteiraOut(BaseModel):
    id: int
    nome: str

    class Config:
        from_attributes = True
