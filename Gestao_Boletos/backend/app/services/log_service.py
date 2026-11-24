from sqlalchemy.orm import Session
from app.models.log import Log


def registrar(db: Session, acao: str, usuario=None, entidade: str = None,
              entidade_id: int = None, detalhes: dict = None):
    log = Log(
        usuario_id=usuario.id if usuario else None,
        usuario_email=usuario.email if usuario else None,
        usuario_nome=usuario.nome if usuario else None,
        acao=acao,
        entidade=entidade,
        entidade_id=entidade_id,
        detalhes=detalhes,
    )
    db.add(log)
