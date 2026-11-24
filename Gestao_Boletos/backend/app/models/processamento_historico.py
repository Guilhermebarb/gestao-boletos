from sqlalchemy import Column, DateTime, ForeignKey, Integer, String
from sqlalchemy.sql import func
from app.database import Base


class ProcessamentoStatusHistorico(Base):
    __tablename__ = "processamento_status_historico"

    id = Column(Integer, primary_key=True, index=True)
    processamento_id = Column(Integer, ForeignKey("processamentos_mensais.id"), nullable=False, index=True)
    situacao = Column(String(30), nullable=False)
    usuario_id = Column(Integer, nullable=True)
    usuario_nome = Column(String(100), nullable=True)
    criado_em = Column(DateTime(timezone=True), server_default=func.now(), index=True)
