import os 
import secrets
from datetime import datetime, timedelta, timezone
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from jose import JWTError, jwt
from passlib.context import CryptContext
from sqlalchemy.orm import Session
from app.database import obter_banco
from app.models import Usuario

CHAVE_JWT = os.getenv("JWT_SECRET")
if not CHAVE_JWT:
    raise RuntimeError("JWT_SECRET não encontrada no arquivo .env")

ALGORITMO = "HS256"
EXPIRACAO_HORAS = 8

contexto_senha = CryptContext(schemes=["bcrypt"], deprecated="auto")
esquema_bearer = HTTPBearer()

def gerar_hash_senha(senha: str) -> str:
    return contexto_senha.hash(senha)

def verificar_senha(senha: str, senha_hash: str) -> bool:
    return contexto_senha.verify(senha, senha_hash)

def gerar_codigo_verificacao() -> str:
    return f"{secrets.randbelow(1000000):06d}"

def criar_token_acesso(usuario:Usuario) -> str:
    expira_em = datetime.now(timezone.utc) + timedelta(hours=EXPIRACAO_HORAS)
    dados = {
        "sub": str(usuario.id),
        "email": usuario.email,
        "perfil": usuario.perfil,
        "exp": expira_em,
    }
    return jwt.encode(dados, CHAVE_JWT, algorithm=ALGORITMO)


def obter_usuario_atual(
    credenciais: HTTPAuthorizationCredentials = Depends(esquema_bearer),
    banco: Session = Depends(obter_banco),
) -> Usuario:
    erro_auth = HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="TOKEN invalido ou expirado"
        )

    try:
        payload = jwt.decode(credenciais.credentials, CHAVE_JWT, algorithms=[ALGORITMO])
        usuario_id = payload.get("sub")
        if usuario_id is None:
            raise erro_auth
    except JWTError:
            raise erro_auth

    usuario = banco.query(Usuario).filter(Usuario.id ==int(usuario_id)).first()
    if not usuario:
            raise erro_auth

    if not usuario.verificado:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Conta pendente de verificaçao",
            )
    return usuario