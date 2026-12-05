from datetime import datetime
from pydantic import BaseModel, ConfigDict, EmailStr, Field

class CadastroEntrada(BaseModel):
    nome: str = Field(min_length=2, max_length=120)
    email: EmailStr
    senha: str = Field(min_length=6, max_length=72)

class VerificacaoEntrada(BaseModel):
    email: EmailStr
    codigo: str = Field(min_length=6, max_length=6)

class ReenvioCodigoEntrada(BaseModel):
    email:EmailStr

class LoginEntrada(BaseModel):
    email: EmailStr
    senha: str = Field(min_length=6, max_length=72)

class UsuarioSaida(BaseModel):
    id: int
    nome: str
    email: EmailStr
    verificado: bool
    perfil: str
    criado_em: datetime

    model_config = ConfigDict(from_attributes=True)

class TokenSaida(BaseModel):
    access_token: str
    tipo_token: str = "bearer"
    usuario: UsuarioSaida

class DominioCriarEntrada(BaseModel):
    nome_dominio: str= Field(min_length=4, max_length=255)
    ip_destino: str = Field(min_length=7, max_length=45)
    tipo_dns: str= Field(default="A", min_length=1, max_length=10)
    status: str = Field(default="ativo", min_length=1, max_length=20)
    ssl_ativo: bool = True
    nota_alteracao: str = Field(default="Versão inicial", min_length=3, max_length=255)

class DominioAtualizarEntrada(BaseModel):
    ip_destino: str = Field(min_length=7, max_length=45)
    tipo_dns: str = Field(min_length=1, max_length=10)
    status: str = Field(min_length=3, max_length=20)
    ssl_ativo: bool
    nota_alteracao: str = Field(min_length=3, max_length=255)

class VersaoDominioSaida(BaseModel):
    id: int
    numero_versao: int
    ip_destino: str
    tipo_dns: str
    status: str
    ssl_ativo: bool
    nota_alteracao: str
    alterado_por: int
    criado_em:datetime

    model_config = ConfigDict(from_attributes=True)

class DominioSaida(BaseModel):
    id: int
    nome_dominio: str
    versao_atual: int
    ip_destino: str
    tipo_dns: str
    status: str
    ssl_ativo: bool
    ultima_validacao_ok: bool | None = None
    verificado_em: datetime | None = None
    criado_por: int
    criado_em: datetime
    atualizado_em: datetime

    model_config = ConfigDict(from_attributes=True)

class ValidacaoDominioEntrada(BaseModel):
    dominio:str = Field(min_length=3, max_length=255)