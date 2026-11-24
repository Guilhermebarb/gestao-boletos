from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from app.database import get_db
from app.models.usuario import Usuario
from app.schemas.usuario import UsuarioCreate, UsuarioOut, UsuarioUpdate
from app.services.auth import hash_senha
from app.routers.auth import get_current_user, require_admin

router = APIRouter(prefix="/usuarios", tags=["Usuários"])


@router.get("/", response_model=List[UsuarioOut])
def listar(db: Session = Depends(get_db), _=Depends(require_admin)):
    return db.query(Usuario).all()


@router.post("/", response_model=UsuarioOut, status_code=201)
def criar(dados: UsuarioCreate, db: Session = Depends(get_db), _=Depends(require_admin)):
    if db.query(Usuario).filter(Usuario.email == dados.email).first():
        raise HTTPException(400, "E-mail já cadastrado")
    u = Usuario(
        nome=dados.nome,
        email=dados.email,
        senha_hash=hash_senha(dados.senha),
        carteira_id=dados.carteira_id,
        is_admin=dados.is_admin,
        permissoes=dados.permissoes,
    )
    db.add(u)
    db.commit()
    db.refresh(u)
    return u


@router.put("/{usuario_id}", response_model=UsuarioOut)
def atualizar(usuario_id: int, dados: UsuarioUpdate, db: Session = Depends(get_db), _=Depends(require_admin)):
    u = db.query(Usuario).filter(Usuario.id == usuario_id).first()
    if not u:
        raise HTTPException(404, "Usuário não encontrado")
    if dados.nome is not None:
        u.nome = dados.nome
    if dados.email is not None:
        if db.query(Usuario).filter(Usuario.email == dados.email, Usuario.id != usuario_id).first():
            raise HTTPException(400, "E-mail já cadastrado")
        u.email = dados.email
    if dados.senha is not None:
        u.senha_hash = hash_senha(dados.senha)
    if dados.carteira_id is not None:
        u.carteira_id = dados.carteira_id
    if dados.is_admin is not None:
        u.is_admin = dados.is_admin
    if dados.ativo is not None:
        u.ativo = dados.ativo
    if dados.permissoes is not None:
        u.permissoes = dados.permissoes
    db.commit()
    db.refresh(u)
    return u


@router.get("/me", response_model=UsuarioOut)
def me(usuario=Depends(get_current_user)):
    return usuario


@router.delete("/{usuario_id}", status_code=204)
def desativar(usuario_id: int, db: Session = Depends(get_db), _=Depends(require_admin)):
    u = db.query(Usuario).filter(Usuario.id == usuario_id).first()
    if not u:
        raise HTTPException(404, "Usuário não encontrado")
    u.ativo = False
    db.commit()
