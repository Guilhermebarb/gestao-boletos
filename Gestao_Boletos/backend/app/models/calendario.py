from sqlalchemy import Column, Date, Integer, String, UniqueConstraint
from app.database import Base


class CalendarioGrupo(Base):
    __tablename__ = "calendario_grupos"

    id = Column(Integer, primary_key=True, index=True)
    grupo = Column(String(10), nullable=False)       # G-0 a G-9, CARNÊ
    ano = Column(Integer, nullable=False)
    mes = Column(Integer, nullable=False)            # 1-12
    dt_processamento = Column(Date, nullable=True)   # G-X P
    dt_remessa = Column(Date, nullable=True)         # G-X E

    __table_args__ = (
        UniqueConstraint("grupo", "ano", "mes", name="uq_calendario_grupo_mes"),
    )


class Feriado(Base):
    __tablename__ = "feriados"

    id = Column(Integer, primary_key=True, index=True)
    data = Column(Date, nullable=False, unique=True)
    descricao = Column(String(150), nullable=True)
