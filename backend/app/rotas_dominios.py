from datetime import datetime, timezone
from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy.orm import Session
from app.database import obter_banco
from app.models import Dominio, Usuario, VersaoDominio
from app.schemas import(
    DominioAtualizarEntrada,
    DominioCriarEntrada,
    DominioSaida,
    ValidacaoDominioEntrada,
    VersaoDominioSaida,
)
from app.seguranca import obter_usuario_atual
from app.validador_dominio import(
    ip_valido,
    normalizar_dominio,
    sintaxe_dominio_valida,
    validar_dominio_completo,
)

router = APIRouter (prefix="/dominios", tags=["Domínios"])

@router.get("", response_model=list[DominioSaida])
def listar_dominios(
    busca: str | None = Query(default=None),
    banco: Session = Depends(obter_banco),
    usuario_atual: Usuario = Depends(obter_usuario_atual),
):
    consulta = banco.query(Dominio)
    if busca:
        termo = f"%{busca.strip().lower()}%"
        consulta = consulta.filter(Dominio.nome_dominio.ilike(termo))
    return consulta.order_by(Dominio.atualizado_em.desc()).all()

@router.post("/validar")
def validar_dominio_avulso(
    dados: ValidacaoDominioEntrada,
    usuario_atual: Usuario = Depends(obter_usuario_atual),
):
    return validar_dominio_completo(dados.dominio)

@router.post("", response_model=DominioSaida,
status_code=status.HTTP_201_CREATED)
def criar_dominio(
    dados: DominioCriarEntrada,
    banco: Session = Depends(obter_banco),
    usuario_atual: Usuario = Depends(obter_usuario_atual),
):
    nome_limpo = normalizar_dominio(dados.nome_dominio)
    if not sintaxe_dominio_valida(nome_limpo): 
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST,
        detail ="Formato de dominio invalido",
        )
    if not ip_valido(dados.ip_destino):
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Endereço IP de destino inválido",
        )

    existente = banco.query(Dominio).filter(Dominio.nome_dominio == nome_limpo).first()
    if existente:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="Domínio já cadastrado",
        )

    novo_dominio = Dominio(
        nome_dominio = nome_limpo,
        versao_atual = 1,
        ip_destino = dados.ip_destino.strip(),
        tipo_dns = dados.tipo_dns.strip().upper(),
        status = dados.status.strip().lower(),
        ssl_ativo = dados.ssl_ativo,
        criado_por = usuario_atual.id,
    )
    banco.add(novo_dominio)
    banco.flush()

    primeira_versao = VersaoDominio(
        dominio_id = novo_dominio.id,
        numero_versao = 1,
        ip_destino = novo_dominio.ip_destino,
        tipo_dns = novo_dominio.tipo_dns,
        status = novo_dominio.status,
        ssl_ativo = novo_dominio.ssl_ativo,
        nota_alteracao = dados.nota_alteracao.strip(),
        alterado_por = usuario_atual.id,
    )
    banco.add(primeira_versao)
    banco.commit()
    banco.refresh(novo_dominio)
    return novo_dominio

@router.put("/{dominio_id}", response_model = DominioSaida)
def atualizar_dominio(
    dominio_id: int,
    dados: DominioAtualizarEntrada,
    banco: Session = Depends(obter_banco),
    usuario_atual: Usuario = Depends(obter_usuario_atual),
): 
    dominio = banco.query(Dominio).filter(Dominio.id == dominio_id).first()
    if not dominio:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail = "Domínio não encontrado",
        )

    if not ip_valido(dados.ip_destino):
        raise HTTPException(
            status_code = status.HTTP_400_BAD_REQUEST,
            detail = "Endereço IP de destino inválido",
        )

    nova_versao_num = dominio.versao_atual + 1
    dominio.versao_atual = nova_versao_num
    dominio.ip_destino = dados.ip_destino.strip()
    dominio.tipo_dns = dados.tipo_dns.strip().upper()
    dominio.status = dados.status.strip().lower()
    dominio.ssl_ativo = dados.ssl_ativo

    registro_versao = VersaoDominio(
        dominio_id = dominio.id,
        numero_versao = nova_versao_num,
        ip_destino = dominio.ip_destino,
        tipo_dns = dominio.tipo_dns,
        status = dominio.status,
        ssl_ativo = dominio.ssl_ativo,
        nota_alteracao = dados.nota_alteracao.strip(),
        alterado_por = usuario_atual.id,
    )
    banco.add(registro_versao)
    banco.commit()
    banco.refresh(dominio)
    return dominio

@router.get("/{dominio_id}/versoes", response_model = list[VersaoDominioSaida])
def listar_versoes_dominio(
    dominio_id: int,
    banco: Session = Depends(obter_banco),
    usuario_atual: Usuario = Depends(obter_usuario_atual),
): 
    dominio = banco.query(Dominio).filter(Dominio.id == dominio_id).first()
    if not dominio:
        raise HTTPException(
            status_code = status.HTTP_404_NOT_FOUND,
            detail="Domínio não encontrado",
        )
    return(
        banco.query(VersaoDominio).filter(VersaoDominio.dominio_id == dominio_id).order_by(VersaoDominio.numero_versao.desc()).all()
    )

@router.post("/{dominio_id}/restaurar/{numero_versao}", response_model = DominioSaida)
def restaurar_versao_dominio(
    dominio_id: int,
    numero_versao: int,
    banco: Session = Depends(obter_banco),
    usuario_atual: Usuario = Depends(obter_usuario_atual),
): 
    dominio = banco.query(Dominio).filter(Dominio.id == dominio_id).first()
    if not dominio:
        raise HTTPException(
            status_code = status.HTTP_404_NOT_FOUND,
            detail = "Domínio não encontrado",
        )

    versao_alvo = (
        banco.query(VersaoDominio).filter(
            VersaoDominio.dominio_id == dominio_id,
            VersaoDominio.numero_versao == numero_versao,
        )
        .first()
    )
    if not versao_alvo:
        raise HTTPException(
            status_code = status.HTTP_404_NOT_FOUND,
            detail = "Versão não encontrada",
        )

    nova_versao_num = dominio.versao_atual + 1
    dominio.versao_atual = nova_versao_num
    dominio.ip_destino = versao_alvo.ip_destino
    dominio.tipo_dns = versao_alvo.tipo_dns
    dominio.status = versao_alvo.status
    dominio.ssl_ativo = versao_alvo.ssl_ativo

    registro_rollback = VersaoDominio(
        dominio_id = dominio.id,
        numero_versao = nova_versao_num,
        ip_destino = dominio.ip_destino,
        tipo_dns = dominio.tipo_dns,
        status = dominio.status,
        ssl_ativo = dominio.ssl_ativo,
        nota_alteracao = f"Restaurado a partir da versão v{numero_versao}",
        alterado_por = usuario_atual.id,
    )
    banco.add(registro_rollback)
    banco.commit()
    banco.refresh(dominio)
    return dominio

@router.post("/{dominio_id}/validar")
def validar_dominio_cadastrado(
    dominio_id: int,
    banco: Session = Depends(obter_banco),
    usuario_atual: Usuario = Depends(obter_usuario_atual),
):
    dominio = banco.query(Dominio).filter(Dominio.id == dominio_id).first()
    if not dominio:
        raise HTTPException(
            status_code = status.HTTP_404_NOT_FOUND,
            detail ="Domínio não encontrado",
        )

    resultado = validar_dominio_completo(dominio.nome_dominio)
    dominio.ultima_validacao_ok = resultado["valido"]
    dominio.verificado_em = datetime.now(timezone.utc).replace(tzinfo=None)
    banco.commit()
    return resultado

@router.delete("/{dominio_id}", status_code=status.HTTP_204_NO_CONTENT)
def excluir_dominio(
    dominio_id: int,
    banco: Session = Depends(obter_banco),
    usuario_atual: Usuario = Depends(obter_usuario_atual),
):
    dominio = banco.query(Dominio).filter(Dominio.id == dominio_id).first()
    if not dominio:
        raise HTTPException(
            status_code = status.HTTP_404_NOT_FOUND,
            detail = "Domínio não encontrado",
        )

    banco.delete(dominio)
    banco.commit()