"""Gastos da cota parlamentar (CEAP) dos deputados, arquivo anual da Câmara.

Usa o CSV e não o JSON: só o CSV traz `ideCadastro`, que é o id do deputado na API
de Dados Abertos. O `numeroDeputadoID` do JSON é outro identificador.
"""

import argparse
import csv
import io
import zipfile
from datetime import date
from decimal import Decimal
from pathlib import Path
from typing import Any

import httpx
from sqlalchemy.orm import Session

from app.models import FonteIngestao
from app.textos import sem_cpf
from ingestion import comum

FONTE = "camara_despesas"
CASA = "camara"
URL = "https://www.camara.leg.br/cotas/Ano-{ano}.csv.zip"


def _data(texto: str) -> date | None:
    return date.fromisoformat(texto[:10]) if texto else None


def _valor(linha: dict[str, str]) -> Decimal:
    """Valor líquido com o sinal do documento: despesa positiva, devolução negativa.

    O sinal de `vlrLiquido` não é confiável: desde 22/12/2026 o arquivo o traz invertido na
    maioria das linhas (e antes disso, só no auxílio-moradia). O módulo está certo, e com o sinal
    de `vlrDocumento` a soma bate com o total da página de cada deputado no site da Câmara."""
    liquido = Decimal(linha["vlrLiquido"] or "0")
    documento = Decimal(linha["vlrDocumento"] or "0")
    return liquido.copy_sign(documento) if documento and liquido else liquido


def _id_documento(linha: dict[str, str]) -> str | None:
    """`ideDocumento` numérico. As passagens (SIGEPA) trazem um UUID, que não identifica
    documento consultável no site e não cabe na coluna: ficam sem id, como antes de 22/12/2026."""
    ide = linha["ideDocumento"].strip()
    return ide if ide and len(ide) <= 30 else None


def normalizar(conteudo_zip: bytes) -> list[dict[str, Any]]:
    with zipfile.ZipFile(io.BytesIO(conteudo_zip)) as z:
        texto = z.read(z.namelist()[0]).decode("utf-8-sig")
    registros = []
    for linha in csv.DictReader(io.StringIO(texto), delimiter=";"):
        if not linha["ideCadastro"]:
            continue  # lideranças e órgãos, não deputados
        registros.append(
            {
                "id_externo_parlamentar": linha["ideCadastro"],
                "mes": int(linha["numMes"]),
                "categoria": comum.limpar_categoria(linha["txtDescricao"]),
                "fornecedor": sem_cpf(linha["txtFornecedor"]),
                "cnpj_cpf": linha["txtCNPJCPF"].strip() or None,
                "valor": _valor(linha),
                "data": _data(linha["datEmissao"]),
                "url_documento": linha["urlDocumento"] or None,
                "id_externo": _id_documento(linha),
            }
        )
    return registros


def executar(ano: int, de_raw: Path | None = None) -> int:
    def baixar(client: httpx.Client) -> bytes:
        return comum.get_bytes(client, URL.format(ano=ano))

    def carregar(session: Session, payload: bytes, ingestao: FonteIngestao) -> int:
        linhas = comum.vincular_parlamentares(session, CASA, normalizar(payload))
        return comum.recarregar_despesas(session, CASA, ano, linhas, ingestao)

    return comum.executar_ingestao(
        FONTE, URL.format(ano=ano), baixar, carregar, de_raw=de_raw, prefixo_raw=f"{ano}_"
    )


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=f"Ingestão: {FONTE}")
    parser.add_argument("--ano", type=int, nargs="*", default=comum.anos_padrao())
    parser.add_argument("--de-raw", type=Path, help="Reprocessa um arquivo bruto (um ano só)")
    args = parser.parse_args()
    for ano in args.ano:
        print(f"{FONTE} {ano}: {executar(ano, de_raw=args.de_raw)} registros")
