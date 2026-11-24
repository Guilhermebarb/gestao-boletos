from sqlalchemy import Boolean, Column, Date, ForeignKey, Integer, String
from sqlalchemy.orm import relationship
from app.database import Base


class ProcessamentoMensal(Base):
    __tablename__ = "processamentos_mensais"

    id = Column(Integer, primary_key=True, index=True)
    cliente_id = Column(Integer, ForeignKey("clientes.id"), nullable=False)

    # Referência do mês (formato YYYY-MM)
    mes_referencia = Column(String(7), nullable=False, index=True)  # ex: "2026-05"
    competencia_apl = Column(String(50), nullable=True)

    # Status principal
    situacao = Column(String(30), nullable=False, default="NÃO INICIADO")
    # NÃO INICIADO | EM PROCESSAMENTO | CONCLUIDO | PENDÊNCIA

    # Guarda a etapa em andamento quando situacao = PENDÊNCIA, para retomar o fluxo depois
    situacao_anterior_pendencia = Column(String(30), nullable=True)

    # Impressão / processamento físico
    data_processamento = Column(Date, nullable=True)
    prazo_impresso = Column(Date, nullable=True)

    # Envio digital / email
    data_envio_email = Column(Date, nullable=True)
    prazo_email = Column(Date, nullable=True)

    # Check de qualidade
    check_status = Column(String(30), nullable=True)     # SIM - REALIZADO | NÃO REALIZADO
    responsavel_check = Column(String(100), nullable=True)

    # Status contábil
    status_contabil = Column(String(50), nullable=True)

    # Importação de consumos
    status_consumos = Column(String(50), nullable=True)
    # NÃO INICIADO | IMPORTAR CONSUMOS | FATURADO/LANÇADO | CHECK | GERAR REMESSA | etc.
    responsavel_importacao = Column(String(100), nullable=True)

    # Pendências (até 5)
    pendencia_01 = Column(String(150), nullable=True)
    pendencia_02 = Column(String(150), nullable=True)
    pendencia_03 = Column(String(150), nullable=True)
    pendencia_04 = Column(String(150), nullable=True)
    pendencia_05 = Column(String(150), nullable=True)

    # Flags de controle (calculadas)
    flag_impresso = Column(Boolean, default=False)
    flag_email = Column(Boolean, default=False)

    cliente = relationship("Cliente", back_populates="processamentos")
