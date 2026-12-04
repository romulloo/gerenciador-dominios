from datetime import datetime, timedelta, timezone
from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from app.database import obter_banco
from app.models import Usuario
from app.schemas import(
    CadastroEntrada,
    LoginEntrada,
    ReenvioCodigoEntrada,
    TokenSaida,
    UsuarioSaida,
    VerificacaoEntrada,
)
from app.seguranca import(
    criar_token_acesso,
    gerar_codigo_verificacao,
    gerar_hash_senha,
    obter_usuario_atual,
    verificar_senha,
)

router = APIRouter(prefix="/auth", tags=["Autenticação"])

@router.post("/cadastro", status_code=status.HTTP_201_CREATED)
def cadastrar_usuario(dados: CadastroEntrada, banco: Session = Depends(obter_banco)):
    email_limpo = dados.email.strip().lower()
    existente = banco.query(Usuario).filter(Usuario.email == email_limpo).first()
    if existente:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="E-mail já cadastrado",
        )

    codigo = gerar_codigo_verificacao()
    expira_em = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(minutes=15)

    novo_usuario = Usuario(
        nome=dados.nome.strip(),
        email=email_limpo,
        senha_hash=gerar_hash_senha(dados.senha),
        verificado=False,
        codigo_verificacao=codigo,
        codigo_expira_em=expira_em,
    )
    banco.add(novo_usuario)
    banco.commit()
    banco.refresh(novo_usuario)

    print(f"[VERIFICACAO] Codigo para {email_limpo}: {codigo}")

    return{
        "mensagem": "Cadastro realizado. Confirme o código na tela de verificação.",
        "email": novo_usuario.email,
        "codigo_verificacao_dev": codigo,
    }

@router.post("/verificar")
def verificar_conta(dados: VerificacaoEntrada, banco: Session = Depends(obter_banco)):
    email_limpo= dados.email.strip().lower()
    usuario= banco.query(Usuario).filter(Usuario.email == email_limpo).first()
    if not usuario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuário não encontrado",
        )

    if usuario.verificado:
        return {"mensagem": "Conta já verificada."}

    if usuario.codigo_verificacao != dados.codigo:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Código de verificação inválido.",
        )

    agora = datetime.now(timezone.utc).replace(tzinfo=None)
    if not usuario.codigo_expira_em or usuario.codigo_expira_em < agora:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Código expirado. Solicite um novo código.",
        )

    usuario.verificado = True
    usuario.codigo_verificacao = None
    usuario.codigo_expira_em = None
    banco.commit()

    return{"mensagem": "Conta verificada com sucesso"}

@router.post("/reenviar-codigo")
def reenviar_codigo(dados: ReenvioCodigoEntrada, banco: Session = Depends(obter_banco)):
    email_limpo = dados.email.strip().lower()
    usuario = banco.query(Usuario).filter(Usuario.email == email_limpo).first()
    if not usuario:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Usuario não encontrado",
        )

    if usuario.verificado:
        return {"mensagem": "Conta já verificada"}

    codigo = gerar_codigo_verificacao()
    usuario.codigo_verificacao = codigo
    usuario.codigo_expira_em = datetime.now(timezone.utc).replace(tzinfo=None) + timedelta(minutes=15)
    banco.commit()
    print(f"[VERIFICADO] Novo codigo para {email_limpo}: {codigo}")

    return{
        "mensagem": "Novo código gerado com sucesso",
        "codigo_verificacao_dev": codigo,
    }

@router.post("/login", response_model=TokenSaida)
def fazer_login(dados: LoginEntrada, banco: Session = Depends(obter_banco)):
    email_limpo= dados.email.strip().lower()
    usuario = banco.query(Usuario).filter(Usuario.email == email_limpo).first()

    if not usuario or not verificar_senha(dados.senha, usuario.senha_hash):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="E-mail ou senha inválidos",
        )
    if not usuario.verificado:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Conta pendende de verificação"
        )

    token = criar_token_acesso(usuario)
    return{
        "access_token": token,
        "tipo_token": "bearer",
        "usuario": usuario,
    }

@router.get("/eu", response_model=UsuarioSaida)
def dados_usuario_logado(usuario_atual: Usuario = Depends(obter_usuario_atual)):
    return usuario_atual

    