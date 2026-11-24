from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
import tempfile, os
from app.database import get_db
from app.services.importacao import importar_base, importar_calendario, importar_controle_mensal
from app.services.importacao_pdf import importar_pdf
from app.routers.auth import require_admin, get_current_user
from app.services.log_service import registrar as log

router = APIRouter(prefix="/importacao", tags=["Importação"])


@router.post("/base")
async def importar_planilha_base(
    arquivo: UploadFile = File(...),
    db: Session = Depends(get_db),
    usuario=Depends(require_admin),
):
    tmp_path = None
    try:
        conteudo = await arquivo.read()
        fd, tmp_path = tempfile.mkstemp(suffix=".xlsx")
        with os.fdopen(fd, "wb") as f:
            f.write(conteudo)
        resultado = importar_base(db, tmp_path)
        log(db, "IMPORTACAO_BASE", usuario, detalhes=resultado)
        db.commit()
        return resultado
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=422, detail=f"{type(e).__name__}: {e}")
    finally:
        if tmp_path:
            try:
                os.unlink(tmp_path)
            except OSError:
                pass


@router.post("/controle")
async def importar_planilha_controle(
    arquivo: UploadFile = File(...),
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    tmp_path = None
    try:
        conteudo = await arquivo.read()
        fd, tmp_path = tempfile.mkstemp(suffix=".xlsx")
        with os.fdopen(fd, "wb") as f:
            f.write(conteudo)
        resultado = importar_controle_mensal(db, tmp_path)
        return resultado
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=422, detail=f"{type(e).__name__}: {e}")
    finally:
        if tmp_path:
            try:
                os.unlink(tmp_path)
            except OSError:
                pass


@router.post("/calendario")
async def importar_planilha_calendario(
    arquivo: UploadFile = File(...),
    db: Session = Depends(get_db),
    _=Depends(require_admin),
):
    tmp_path = None
    try:
        conteudo = await arquivo.read()
        fd, tmp_path = tempfile.mkstemp(suffix=".xlsx")
        with os.fdopen(fd, "wb") as f:
            f.write(conteudo)
        resultado = importar_calendario(db, tmp_path)
        return resultado
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=422, detail=f"{type(e).__name__}: {e}")
    finally:
        if tmp_path:
            try:
                os.unlink(tmp_path)
            except OSError:
                pass


@router.post("/particularidades-pdf")
async def importar_particularidades_pdf(
    arquivo: UploadFile = File(...),
    db: Session = Depends(get_db),
    usuario=Depends(require_admin),
):
    tmp_path = None
    try:
        conteudo = await arquivo.read()
        fd, tmp_path = tempfile.mkstemp(suffix=".pdf")
        with os.fdopen(fd, "wb") as f:
            f.write(conteudo)
        resultado = importar_pdf(db, tmp_path)
        log(db, "IMPORTACAO_PDF_PARTICULARIDADES", usuario, detalhes={
            "atualizados": resultado["atualizados"],
            "itens_criados": resultado["itens_criados"],
        })
        db.commit()
        return resultado
    except HTTPException:
        raise
    except Exception as e:
        db.rollback()
        raise HTTPException(status_code=422, detail=f"{type(e).__name__}: {e}")
    finally:
        if tmp_path:
            try:
                os.unlink(tmp_path)
            except OSError:
                pass
