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
