from sqlalchemy import Boolean, Column, ForeignKey, Integer, String, Text
from sqlalchemy.orm import relationship
from app.database import Base


class Cliente(Base):
    __tablename__ = "clientes"

    id = Column(Integer, primary_key=True, index=True)
    nome = Column(String(150), nullable=False, index=True)
    carteira_id = Column(Integer, ForeignKey("carteiras.id"), nullable=False)

    # Classificação operacional
    grupo = Column(String(10), nullable=False)           # G-0 a G-9, CARNÊ
    rota = Column(String(20), nullable=False)            # SEG, TER, QUA, QUI, DIGITAL
    contador = Column(String(100), nullable=True)        # responsável contábil

    # Dados do boleto
    vencimento = Column(String(30), nullable=True)       # dia(s) do mês — pode ser "2;10;20;30"
    pontualidade = Column(String(30), nullable=True)
    qtd_boletos = Column(Integer, nullable=True)
    boleto_impresso = Column(Boolean, default=False)
    taxas_consumo = Column(Boolean, default=True)
    atrasa_consumo = Column(Boolean, default=False)
    lpc_liberado = Column(Boolean, default=False)

    # Lançamento contábil
    ind_lct = Column(Integer, nullable=True)             # índice de lançamento
    lcto = Column(String(100), nullable=True)            # responsável pelo lcto

    # Envio de consumo
    data_envio_consumo = Column(String(30), nullable=True)  # ex: "17 A 20"
    data_melhor = Column(Integer, nullable=True)             # dia ideal de recebimento

    # Tipo de consumo
    reservas = Column(String(100), nullable=True)
    consumo_agua = Column(String(100), nullable=True)
    energia = Column(String(100), nullable=True)
    gas = Column(String(100), nullable=True)
    carregador_eletrico = Column(String(100), nullable=True)
    outros_consumos = Column(String(100), nullable=True)

    ativo = Column(Boolean, default=True)

    # Dados do FocusConsulta
    referencia = Column(Text, nullable=True)
    ultima_atualizacao = Column(Text, nullable=True)
    forma_envio_detalhe = Column(Text, nullable=True)
    banco = Column(Text, nullable=True)
    desconto_antecipacao = Column(Text, nullable=True)
    taxa_condominio = Column(Text, nullable=True)
    fundo_reserva = Column(Text, nullable=True)
    ultima_ago_age = Column(Text, nullable=True)
    email_condominio = Column(Text, nullable=True)
    observacao_boleto = Column(Text, nullable=True)
    consumo = Column(Text, nullable=True)

    carteira = relationship("Carteira", back_populates="clientes")
    processamentos = relationship("ProcessamentoMensal", back_populates="cliente")
    checklist_itens = relationship("ChecklistItem", back_populates="cliente", order_by="ChecklistItem.ordem")
    checklist_execucoes = relationship("ChecklistExecucao", back_populates="cliente", order_by="ChecklistExecucao.criado_em.desc()")
