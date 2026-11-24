from pydantic import BaseModel
from typing import Optional
from datetime import date


class HistoricoStatusOut(BaseModel):
    situacao: str
    usuario_nome: Optional[str] = None
    criado_em: str


class ProcessamentoUpdate(BaseModel):
    situacao: Optional[str] = None
    competencia_apl: Optional[str] = None
    data_processamento: Optional[date] = None
    prazo_impresso: Optional[date] = None
    data_envio_email: Optional[date] = None
    prazo_email: Optional[date] = None
    check_status: Optional[str] = None
    responsavel_check: Optional[str] = None
    status_contabil: Optional[str] = None
    status_consumos: Optional[str] = None
    responsavel_importacao: Optional[str] = None
    pendencia_01: Optional[str] = None
    pendencia_02: Optional[str] = None
    pendencia_03: Optional[str] = None
    pendencia_04: Optional[str] = None
    pendencia_05: Optional[str] = None
    flag_impresso: Optional[bool] = None
    flag_email: Optional[bool] = None


class ProcessamentoOut(ProcessamentoUpdate):
    id: int
    cliente_id: int
    mes_referencia: str
    situacao: str
    situacao_anterior_pendencia: Optional[str] = None

    # dados do cliente (join)
    cliente_nome: Optional[str] = None
    cliente_grupo: Optional[str] = None
    cliente_rota: Optional[str] = None
    cliente_carteira: Optional[str] = None
    cliente_contador: Optional[str] = None
    cliente_vencimento: Optional[str] = None
    cliente_pontualidade: Optional[str] = None
    cliente_qtd_boletos: Optional[int] = None
    cliente_boleto_impresso: Optional[bool] = None
    cliente_taxas_consumo: Optional[bool] = None

    class Config:
        from_attributes = True


class ProcessamentoResumo(BaseModel):
    total: int
    nao_iniciado: int
    em_processamento: int
    concluido: int
    pendencia: int
    por_carteira: dict
    por_grupo: dict
