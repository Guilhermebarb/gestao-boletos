from fastapi import APIRouter, Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer, OAuth2PasswordRequestForm
from sqlalchemy.orm import Session
from app.database import get_db
from app.services.auth import autenticar_usuario, criar_token, obter_usuario_atual
from app.schemas.usuario import Token, UsuarioOut
from app.services.log_service import registrar as log

router = APIRouter(prefix="/auth", tags=["Autenticação"])
oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/auth/login")


@router.post("/login", response_model=Token)
def login(form: OAuth2PasswordRequestForm = Depends(), db: Session = Depends(get_db)):
    usuario = autenticar_usuario(db, form.username, form.password)
    if not usuario:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Credenciais inválidas")
    token = criar_token({"sub": usuario.email})
    log(db, "LOGIN", usuario)
    db.commit()
    usuario_out = UsuarioOut(
        id=usuario.id,
        nome=usuario.nome,
        email=usuario.email,
        carteira_id=usuario.carteira_id,
        is_admin=usuario.is_admin,
        ativo=usuario.ativo,
        permissoes=usuario.permissoes or [],
    )
    return {"access_token": token, "token_type": "bearer", "usuario": usuario_out}


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    usuario = obter_usuario_atual(db, token)
    if not usuario:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="Não autenticado")
    return usuario


def require_admin(usuario=Depends(get_current_user)):
    if not usuario.is_admin:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="Acesso restrito a administradores")
    return usuario
