from pydantic import BaseModel, EmailStr, BeforeValidator
from typing import Annotated, List, Optional


def _none_para_lista(v):
    return v if v is not None else []

Permissoes = Annotated[List[str], BeforeValidator(_none_para_lista)]


class UsuarioCreate(BaseModel):
    nome: str
    email: EmailStr
    senha: str
    carteira_id: Optional[int] = None
    is_admin: bool = False
    permissoes: List[str] = []


class UsuarioUpdate(BaseModel):
    nome: Optional[str] = None
    email: Optional[EmailStr] = None
    senha: Optional[str] = None
    carteira_id: Optional[int] = None
    is_admin: Optional[bool] = None
    ativo: Optional[bool] = None
    permissoes: Optional[List[str]] = None


class UsuarioOut(BaseModel):
    id: int
    nome: str
    email: str
    carteira_id: Optional[int]
    is_admin: bool
    ativo: bool
    permissoes: Permissoes = []

    class Config:
        from_attributes = True


class Token(BaseModel):
    access_token: str
    token_type: str
    usuario: UsuarioOut


class TokenData(BaseModel):
    email: Optional[str] = None
