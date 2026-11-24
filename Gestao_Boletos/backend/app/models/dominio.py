from sqlalchemy import Boolean, Column, Integer, String
from app.database import Base


class Dominio(Base):
    __tablename__ = "dominios"

    id = Column(Integer, primary_key=True, index=True)
    tipo = Column(String(50), nullable=False, index=True)
    valor = Column(String(150), nullable=False)
    ordem = Column(Integer, default=0)
    ativo = Column(Boolean, default=True)
