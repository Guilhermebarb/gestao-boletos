from pydantic import BaseModel
from typing import Optional


class ClienteCreate(BaseModel):
    nome: str
    carteira_id: int
    grupo: str
    rota: str
    contador: Optional[str] = None
    vencimento: Optional[str] = None
    pontualidade: Optional[str] = None
    qtd_boletos: Optional[int] = None
    boleto_impresso: bool = False
    taxas_consumo: bool = True
    atrasa_consumo: bool = False
    lpc_liberado: bool = False
    ind_lct: Optional[int] = None
    lcto: Optional[str] = None
    data_envio_consumo: Optional[str] = None
    data_melhor: Optional[int] = None
    reservas: Optional[str] = None
    consumo_agua: Optional[str] = None
    energia: Optional[str] = None
    gas: Optional[str] = None
    carregador_eletrico: Optional[str] = None
    outros_consumos: Optional[str] = None


class ClienteUpdate(ClienteCreate):
    nome: Optional[str] = None
    carteira_id: Optional[int] = None
    grupo: Optional[str] = None
    rota: Optional[str] = None
    ativo: Optional[bool] = None


class ClienteOut(ClienteCreate):
    id: int
    ativo: bool
    carteira_nome: Optional[str] = None

    class Config:
        from_attributes = True
