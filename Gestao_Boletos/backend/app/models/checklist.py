from sqlalchemy import Boolean, Column, DateTime, ForeignKey, Integer, JSON, String, Text
from sqlalchemy.orm import relationship
from sqlalchemy.sql import func
from app.database import Base


class ChecklistItem(Base):
    __tablename__ = "checklist_itens"

    id = Column(Integer, primary_key=True, index=True)
    cliente_id = Column(Integer, ForeignKey("clientes.id"), nullable=False)
    texto = Column(Text, nullable=False)
    ordem = Column(Integer, default=0)
    ativo = Column(Boolean, default=True)

    cliente = relationship("Cliente", back_populates="checklist_itens")


class ChecklistExecucao(Base):
    __tablename__ = "checklist_execucoes"

    id = Column(Integer, primary_key=True, index=True)
    cliente_id = Column(Integer, ForeignKey("clientes.id"), nullable=False)
    mes_referencia = Column(String(7), nullable=False)
    observacao = Column(Text, nullable=True)
    itens_marcados = Column(JSON, default=list)
    total_itens = Column(Integer, default=0)
    itens_concluidos = Column(Integer, default=0)
    usuario_id = Column(Integer, nullable=True)
    usuario_nome = Column(String(100), nullable=True)
    criado_em = Column(DateTime(timezone=True), server_default=func.now())

    cliente = relationship("Cliente", back_populates="checklist_execucoes")
