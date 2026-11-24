from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship
from app.database import Base


class Carteira(Base):
    __tablename__ = "carteiras"

    id = Column(Integer, primary_key=True, index=True)
    nome = Column(String(50), unique=True, nullable=False)  # CARTEIRA 1, CARTEIRA 2, CARTEIRA 3

    usuarios = relationship("Usuario", back_populates="carteira")
    clientes = relationship("Cliente", back_populates="carteira")
