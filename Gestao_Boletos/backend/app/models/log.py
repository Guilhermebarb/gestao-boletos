from sqlalchemy import Column, DateTime, Integer, JSON, String
from sqlalchemy.sql import func
from app.database import Base


class Log(Base):
    __tablename__ = "logs"

    id = Column(Integer, primary_key=True, index=True)
    usuario_id = Column(Integer, nullable=True)
    usuario_email = Column(String(150), nullable=True)
    usuario_nome = Column(String(100), nullable=True)
    acao = Column(String(100), nullable=False, index=True)
    entidade = Column(String(50), nullable=True, index=True)
    entidade_id = Column(Integer, nullable=True)
    detalhes = Column(JSON, nullable=True)
    criado_em = Column(DateTime(timezone=True), server_default=func.now(), index=True)
