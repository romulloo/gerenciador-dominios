from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import Base, engine
from app import models
from app.rotas_auth import router as  auth_router
from app.rotas_dominios import router as dominios_router


Base.metadata.create_all(bind=engine)

app = FastAPI(title="Gerenciador de Domínios", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:3000"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_router)
app.include_router(dominios_router)

@app.get("/saude")
def verificar_saude():
    return {"status": "ok", "servico": "gerenciador de dominios"}