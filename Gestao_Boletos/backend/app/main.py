from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.database import Base, engine
from app.routers import auth, clientes, processamentos, calendario, importacao, usuarios, kpis, dominios, checklist, logs, carteiras

Base.metadata.create_all(bind=engine)

app = FastAPI(
    title="Gestão de Boletos",
    description="Sistema de controle de emissão e envio de boletos",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(usuarios.router)
app.include_router(clientes.router)
app.include_router(processamentos.router)
app.include_router(calendario.router)
app.include_router(importacao.router)
app.include_router(kpis.router)
app.include_router(dominios.router)
app.include_router(checklist.router)
app.include_router(logs.router)
app.include_router(carteiras.router)


@app.get("/")
def root():
    return {"status": "ok", "sistema": "Gestão de Boletos v1.0"}
