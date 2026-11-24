from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from typing import List, Optional
from app.database import get_db
from app.models.log import Log
from app.routers.auth import require_admin

router = APIRouter(prefix="/logs", tags=["Logs"])


@router.get("/")
def listar(
    acao: Optional[str] = None,
    entidade: Optional[str] = None,
    usuario_email: Optional[str] = None,
    limit: int = Query(default=100, le=500),
    offset: int = 0,
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    q = db.query(Log).order_by(Log.criado_em.desc())
    if acao:
        q = q.filter(Log.acao.ilike(f"%{acao}%"))
    if entidade:
        q = q.filter(Log.entidade == entidade)
    if usuario_email:
        q = q.filter(Log.usuario_email.ilike(f"%{usuario_email}%"))
    total = q.count()
    registros = q.offset(offset).limit(limit).all()
    return {
        "total": total,
        "registros": [
            {
                "id": r.id,
                "usuario_nome": r.usuario_nome,
                "usuario_email": r.usuario_email,
                "acao": r.acao,
                "entidade": r.entidade,
                "entidade_id": r.entidade_id,
                "detalhes": r.detalhes,
                "criado_em": r.criado_em.strftime("%d/%m/%Y %H:%M:%S") if r.criado_em else "",
            }
            for r in registros
        ],
    }


@router.get("/acoes")
def listar_acoes(db: Session = Depends(get_db), _=Depends(require_admin)):
    acoes = db.query(Log.acao).distinct().order_by(Log.acao).all()
    return [a[0] for a in acoes]
