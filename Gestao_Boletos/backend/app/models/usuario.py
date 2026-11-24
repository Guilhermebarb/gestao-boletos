from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, JSON
from sqlalchemy.orm import relationship
from app.database import Base


class Usuario(Base):
    __tablename__ = "usuarios"

    id = Column(Integer, primary_key=True, index=True)
    nome = Column(String(100), nullable=False)
    email = Column(String(150), unique=True, nullable=False, index=True)
    senha_hash = Column(String(255), nullable=False)
    carteira_id = Column(Integer, ForeignKey("carteiras.id"), nullable=True)
    is_admin = Column(Boolean, default=False)
    ativo = Column(Boolean, default=True)
    permissoes = Column(JSON, default=list)

    carteira = relationship("Carteira", back_populates="usuarios")

    @property
    def permissoes_lista(self):
        return self.permissoes if self.permissoes is not None else []
