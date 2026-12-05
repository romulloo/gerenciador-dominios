import ipaddress
import re 
import dns.exception
import dns.resolver

PADRAO_DOMINIO = re.compile(
    r"^(?=.{4,253}$)(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$"
)

def normalizar_dominio(valor: str) -> str:
    limpo = valor.strip().lower()
    if limpo.startswith("https://"):
        limpo = limpo[8:]
    elif limpo.startswith("http://"):
        limpo = limpo[7:]
    return limpo.split("/")[0].rstrip(".")

def sintaxe_dominio_valida(nome_dominio: str) -> bool:
    return bool(PADRAO_DOMINIO.match(nome_dominio))

def ip_valido(endereco: str) -> bool:
    try:
        ipaddress.ip_address(endereco.strip())
        return True
    except ValueError:
        return False

def validar_dominio_completo(valor: str) -> dict:
    dominio = normalizar_dominio(valor)

    if not sintaxe_dominio_valida(dominio):
        return{
            "dominio": dominio,
            "sintaxe_valida": False,
            "dns_resolvido": False,
            "valido": False,
            "ips_encontrados": [],
            "registros_ns": [],
            "mensagem": "Formato de domínio inválido",
        }

    resolvedor = dns.resolver.Resolver()
    resolvedor.timeout = 3.0
    resolvedor.lifetime = 3.0

    ips = []
    try:
        respostas_a = resolvedor.resolve(dominio, "A")
        ips = [str(registro) for registro in respostas_a]
    except dns.exception.DNSException:
        ips = []

    servidores_ns = []
    try: 
        respostas_ns = resolvedor.resolve(dominio, "NS")
        servidores_ns = [str(registro).rstrip(".") for registro in respostas_ns]
    except dns.exception.DNSException:
        servidores_ns = []

    dns_ok = len(ips) > 0 
    mensagem = (
        "Dominio válido e DNS resolvido com sucesso"
        if dns_ok
        else "Sintaxe válida, mas nenhum registro DNS A foi encontrado"
    )

    return {
        "dominio": dominio,
        "sintaxe_valida": True,
        "dns_resolvido": dns_ok,
        "valido": dns_ok,
        "ips_encontrados": ips,
        "registros_ns": servidores_ns,
        "mensagem": mensagem,
    }