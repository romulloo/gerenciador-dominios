from datetime import datetime, timezone
from sqlalchemy import Column, Integer, String, Boolean, DateTime, ForeignKey
from sqlalchemy.orm import relationship
from app.database import Base


def agora_utc():
    return datetime.now(timezone.utc)

class Usuario(Base):
    __tablename__ = "usuarios"

    id = Column(Integer, primary_key=True, index=True)
    nome = Column(String(120), nullable=False)
    email = Column(String(255), unique=True, index=True, nullable=False)
    senha_hash = Column(String(255), nullable=False)
    verificado = Column(Boolean, default=False, nullable=False)
    codigo_verificacao = Column(String(6), nullable=True)
    codigo_expira_em = Column(DateTime, nullable=True)
    perfil = Column(String(20), default="usuario", nullable=False)
    criado_em = Column(DateTime, default=agora_utc, nullable=False)

class Dominio(Base):
    __tablename__ = "dominios"

    id = Column(Integer, primary_key=True, index=True)
    nome_dominio = Column(String(255), unique=True, index=True, nullable=False)
    versao_atual = Column(Integer, default=1, nullable=False)
    ip_destino = Column(String(45), nullable=False)
    tipo_dns = Column(String(10), default="A", nullable=False)
    status = Column(String(20), default="ativo", nullable=False)
    ssl_ativo = Column(Boolean, default=True, nullable=False)
    ultima_validacao_ok = Column(Boolean, nullable=True)
    verificado_em = Column(DateTime, nullable=True)
    criado_por = Column(Integer, ForeignKey("usuarios.id" ), nullable=False)
    criado_em = Column(DateTime, default=agora_utc, nullable=False)
    atualizado_em = Column(DateTime, default=agora_utc, onupdate=agora_utc, nullable=False)

    versoes = relationship(
        "VersaoDominio",
        back_populates="dominio",
        cascade="all, delete-orphan"
    )

class VersaoDominio(Base):
    __tablename__ = "versoes_dominio"

    id = Column(Integer, primary_key=True, index=True)
    dominio_id = Column(Integer, ForeignKey("dominios.id"), index=True, nullable=False)
    numero_versao = Column(Integer, nullable=False)
    ip_destino = Column(String(45), nullable=False)
    tipo_dns = Column(String(10), nullable=False)
    status = Column(String(20), nullable=False)
    ssl_ativo = Column(Boolean, nullable=False)
    nota_alteracao = Column(String(255), nullable=False)
    alterado_por = Column(Integer, ForeignKey("usuarios.id"), nullable=False)
    criado_em = Column(DateTime, default=agora_utc, nullable=False)

    dominio = relationship("Dominio", back_populates="versoes")