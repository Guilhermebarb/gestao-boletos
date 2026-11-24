# -*- coding: utf-8 -*-
"""Script de seed inicial: cria carteiras, usuario admin e importa as planilhas."""
import sys
import os

sys.stdout.reconfigure(encoding="utf-8")
sys.path.insert(0, os.path.dirname(__file__))

from app.database import SessionLocal, Base, engine
from app.models.carteira import Carteira
from app.models.usuario import Usuario
from app.services.auth import hash_senha
from app.services.importacao import importar_base, importar_calendario

Base.metadata.create_all(bind=engine)

db = SessionLocal()

# Carteiras
for nome in ["CARTEIRA 1", "CARTEIRA 2", "CARTEIRA 3"]:
    if not db.query(Carteira).filter(Carteira.nome == nome).first():
        db.add(Carteira(nome=nome))
db.commit()
print("OK - Carteiras criadas")

# Usuario admin
if not db.query(Usuario).filter(Usuario.email == "admin@boletos.com").first():
    db.add(Usuario(
        nome="Administrador",
        email="admin@boletos.com",
        senha_hash=hash_senha("admin123"),
        is_admin=True,
    ))
    db.commit()
    print("OK - Usuario admin criado  |  email: admin@boletos.com  |  senha: admin123")
else:
    print("OK - Usuario admin ja existe")

# Importa planilha BASE
base_path = os.path.join(os.path.dirname(__file__), "..", "052026_Controle_Boleto.xlsx")
if os.path.exists(base_path):
    resultado = importar_base(db, base_path)
    print(f"OK - Clientes criados: {resultado['criados']}  |  atualizados: {resultado['atualizados']}  |  ignorados: {resultado['ignorados']}")
else:
    print(f"AVISO - Planilha BASE nao encontrada em: {base_path}")

# Importa calendario
cal_path = os.path.join(os.path.dirname(__file__), "..", "Calendario2026.xlsx")
if os.path.exists(cal_path):
    resultado = importar_calendario(db, cal_path)
    print(f"OK - Calendario importado: {resultado['importados']} entradas")
else:
    print(f"AVISO - Calendario nao encontrado em: {cal_path}")

db.close()
print("\nSeed concluido! Inicie o servidor com:")
print("  cd backend && uvicorn app.main:app --reload")
