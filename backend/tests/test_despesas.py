import io
import zipfile
from decimal import Decimal

import pytest
from sqlalchemy import func, select

from app.models import Despesa, Parlamentar, ResumoParlamentar
from app.services import gastos
from ingestion import comum, resumos
from ingestion.camara import despesas as despesas_camara
from ingestion.senado import despesas as despesas_senado
from tests.test_api import _ingestao, _popular

CABECALHO = (
    "txNomeParlamentar;cpf;ideCadastro;nuCarteiraParlamentar;nuLegislatura;sgUF;sgPartido;"
    "codLegislatura;numSubCota;txtDescricao;numEspecificacaoSubCota;txtDescricaoEspecificacao;"
    "txtFornecedor;txtCNPJCPF;txtNumero;indTipoDocumento;datEmissao;vlrDocumento;vlrGlosa;"
    "vlrLiquido;numMes;numAno;numParcela;txtPassageiro;txtTrecho;numLote;numRessarcimento;"
    "datPagamentoRestituicao;vlrRestituicao;nuDeputadoId;ideDocumento;urlDocumento"
)


def _linha(
    ide: str, descricao: str, valor: str, mes: int, doc: str, documento: str | None = None
) -> str:
    campos = [""] * 32
    campos[2], campos[9], campos[12], campos[19], campos[20] = (
        ide,
        descricao,
        "FORN",
        valor,
        str(mes),
    )
    campos[17] = valor if documento is None else documento
    campos[16], campos[30] = "2026-01-08T00:00:00", doc
    campos[31] = f"https://www.camara.leg.br/doc/{doc}.pdf"
    return ";".join(campos)


def _zip_ceap(*linhas: str) -> bytes:
    buffer = io.BytesIO()
    with zipfile.ZipFile(buffer, "w") as z:
        z.writestr("Ano-2026.csv", "﻿" + "\n".join([CABECALHO, *linhas]))
    return buffer.getvalue()


def test_limpar_categoria():
    assert comum.limpar_categoria("COMBUSTÍVEIS E LUBRIFICANTES.") == "Combustíveis e lubrificantes"
    assert comum.limpar_categoria("HOSPEDAGEM ,EXCETO DO PARLAMENTAR") == (
        "Hospedagem, exceto do parlamentar"
    )
    assert comum.limpar_categoria("Divulgação da atividade parlamentar") == (
        "Divulgação da atividade parlamentar"
    )
    assert comum.limpar_categoria(None) == "Não informado"


def test_normalizar_ceap_camara_ignora_liderancas():
    conteudo = _zip_ceap(
        _linha("204379", "TELEFONIA", "100.50", 1, "1"),
        _linha("", "TELEFONIA", "999", 1, "2"),  # liderança, sem ideCadastro
        _linha("204379", "TELEFONIA", "-20", 2, "3"),  # restituição
    )
    registros = despesas_camara.normalizar(conteudo)
    assert [r["valor"] for r in registros] == [Decimal("100.50"), Decimal("-20")]
    assert registros[0]["categoria"] == "Telefonia"
    assert registros[0]["id_externo_parlamentar"] == "204379"


def test_ceap_sinal_vem_do_documento_e_uuid_fica_sem_id():
    """Arquivo da Câmara desde 22/12/2026: líquido com sinal trocado e UUID nas passagens."""
    uuid = "843FC296-5884-4910-8892-9654929853A8"
    registros = despesas_camara.normalizar(
        _zip_ceap(
            _linha("1", "TELEFONIA", "-100.0", 1, "10", documento="100.0"),
            _linha("1", "TELEFONIA", "-8060.01", 1, "11", documento="10000.0"),  # glosa
            _linha("1", "PASSAGEM AÉREA - SIGEPA", "1007.14", 1, uuid, documento="1007.14"),
            _linha("1", "PASSAGEM AÉREA - SIGEPA", "-1899.39", 1, uuid, documento="-1899.39"),
            _linha("1", "TELEFONIA", "0.0", 1, "12", documento="77.0"),  # restituída
        )
    )
    assert [r["valor"] for r in registros] == [
        Decimal(v) for v in ("100.0", "8060.01", "1007.14", "-1899.39", "0.0")
    ]
    assert [r["id_externo"] for r in registros] == ["10", "11", None, None, "12"]


def test_recarregar_despesas_recusa_arquivo_com_defeito(session, monkeypatch):
    _popular(session)
    monkeypatch.setattr(comum, "MINIMO_PARA_CONFERIR", 10)
    p = session.scalars(select(Parlamentar).where(Parlamentar.casa == "camara")).first()

    def carregar(valor, n):
        linhas = [x | {"mes": 1} for x in _despesas(session, p, [("A", valor)] * n)]
        return comum.recarregar_despesas(session, "camara", 2026, linhas, _ingestao(session))

    assert carregar("10", 20) == 20
    with pytest.raises(ValueError, match="não é positiva"):
        carregar("-10", 20)
    with pytest.raises(ValueError, match="caíram de 20 para 17"):
        carregar("10", 17)
    total = select(func.sum(Despesa.valor)).where(Despesa.casa == "camara")
    assert session.scalar(total) == Decimal("200")  # o que estava continua
    monkeypatch.setattr(comum, "forcar", True)
    assert carregar("10", 17) == 17


def test_normalizar_ceaps_senado():
    registros = despesas_senado.normalizar(
        [
            {
                "id": 1, "ano": 2026, "mes": 2, "codSenador": 5672, "tipoDespesa": None,
                "cpfCnpj": "765.***.***-15", "fornecedor": " X ", "data": "2026-02-05",
                "valorReembolsado": 3189.66,
            }
        ]
    )  # fmt: skip
    assert registros[0]["valor"] == Decimal("3189.66")
    assert registros[0]["categoria"] == "Não informado"
    assert registros[0]["fornecedor"] == "X"


def _despesas(session, parlamentar, valores, ano=2026):
    linhas = [
        {"parlamentar_id": parlamentar.id, "mes": i + 1, "categoria": cat, "valor": Decimal(v),
         "fornecedor": "F", "url_documento": None}
        for i, (cat, v) in enumerate(valores)
    ]  # fmt: skip
    return linhas


def test_recarregar_despesas_substitui_o_ano(session):
    _popular(session)
    p = session.scalars(select(Parlamentar).where(Parlamentar.casa == "camara")).first()
    comum.recarregar_despesas(
        session,
        "camara",
        2026,
        _despesas(session, p, [("A", "10"), ("B", "5")]),
        _ingestao(session),
    )
    comum.recarregar_despesas(
        session, "camara", 2026, _despesas(session, p, [("A", "7")]), _ingestao(session)
    )
    total = session.scalar(select(func.sum(Despesa.valor)).where(Despesa.casa == "camara"))
    assert total == Decimal("7")


def test_gastos_endpoint(client, session):
    _popular(session)
    deps = session.scalars(select(Parlamentar).where(Parlamentar.casa == "camara")).all()
    linhas = _despesas(session, deps[0], [("Telefonia", "100"), ("Combustíveis", "300")])
    linhas += _despesas(session, deps[1], [("Telefonia", "200")])
    comum.recarregar_despesas(session, "camara", 2026, linhas, _ingestao(session))
    session.flush()

    corpo = client.get(f"/parlamentares/{deps[0].id}/gastos").json()
    assert corpo["ano"] == 2026
    assert corpo["total"] == 400
    # 3 deputados em exercício na fixture: (400 + 200 + 0) / 3
    assert corpo["media_casa"] == 200
    assert [c["categoria"] for c in corpo["por_categoria"]] == ["Combustíveis", "Telefonia"]
    assert corpo["maiores_despesas"][0]["valor"] == 300
    assert corpo["ultimo_mes"] == 2

    assert client.get(f"/parlamentares/{deps[0].id}/gastos?ano=1999").status_code == 404
    senador = session.scalars(select(Parlamentar).where(Parlamentar.casa == "senado")).first()
    assert client.get(f"/parlamentares/{senador.id}/gastos").status_code == 404


def test_gastos_guardado_e_consulta_unica_iguais_ao_calculo_na_hora(session):
    """Anos, último mês e média da Casa: o caminho novo (uma consulta de anos e a média do
    resumo_parlamentar) devolve o mesmo que as contas diretas na tabela de despesas."""
    _popular(session)
    deps = session.scalars(select(Parlamentar).where(Parlamentar.casa == "camara")).all()
    for ano, valores in ((2025, [("A", "10.10"), ("B", "5.05"), ("C", "1")]), (2026, [("A", "7")])):
        linhas = _despesas(session, deps[0], valores) + _despesas(session, deps[1], valores[:1])
        comum.recarregar_despesas(session, "camara", ano, linhas, _ingestao(session))
    session.flush()
    session.execute(ResumoParlamentar.__table__.insert(), resumos.calcular(session, [2025, 2026]))
    session.flush()

    assert gastos.anos_e_ultimo_mes(session, "camara") == {2026: 1, 2025: 3}
    assert gastos.anos_e_ultimo_mes(session, "senado") == {}
    antigo = session.execute(
        select(Despesa.ano, func.max(Despesa.mes))
        .where(Despesa.casa == "camara")
        .group_by(Despesa.ano)
        .order_by(Despesa.ano.desc())
    ).all()
    assert list(gastos.anos_e_ultimo_mes(session, "camara").items()) == antigo
    assert gastos.anos_disponiveis(session, deps[0]) == [2026, 2025]
    for ano in (2025, 2026):
        assert gastos._media_guardada(session, "camara", ano) == gastos.media_da_casa(
            session, "camara", ano
        )
        for p in deps:
            assert gastos.resumo(session, p, ano) == gastos.resumo(
                session, p, ano, usar_guardado=False
            )
    # Resumo incompleto ou ano sem resumo: cai no cálculo direto.
    assert gastos._media_guardada(session, "camara", 2024) is None
    session.execute(
        ResumoParlamentar.__table__.delete().where(ResumoParlamentar.parlamentar_id == deps[2].id)
    )
    assert gastos._media_guardada(session, "camara", 2026) is None


def test_nome_proprio():
    assert comum.nome_proprio("ADILSON BARROSO OLIVEIRA") == "Adilson Barroso Oliveira"
    assert comum.nome_proprio("MARIA DAS DORES E SILVA") == "Maria das Dores e Silva"
    assert comum.nome_proprio("Já Formatado") == "Já Formatado"
    assert comum.nome_proprio(None) is None


def test_gastos_nao_devolve_cpf_no_nome_nem_no_documento(client, session):
    """A razão social de MEI traz o CPF do titular; pessoa física tem CPF no documento."""
    _popular(session)
    p = session.scalars(select(Parlamentar).where(Parlamentar.casa == "camara")).first()
    base = {"parlamentar_id": p.id, "categoria": "Divulgação", "url_documento": None}
    linhas = [
        {**base, "mes": 1, "valor": Decimal("300"), "fornecedor": "JOSE DA SILVA 12345678901",
         "cnpj_cpf": "11.222.333/0001-81"},
        {**base, "mes": 2, "valor": Decimal("200"), "fornecedor": "FULANO DE TAL",
         "cnpj_cpf": "123.456.789-01"},
        {**base, "mes": 3, "valor": Decimal("100"), "fornecedor": "EMPRESA LTDA",
         "cnpj_cpf": "11222333000180"},
    ]  # fmt: skip
    comum.recarregar_despesas(session, "camara", 2026, linhas, _ingestao(session))
    session.flush()

    resposta = client.get(f"/parlamentares/{p.id}/gastos")
    assert "12345678901" not in resposta.text and "123.456.789" not in resposta.text
    mei, pessoa, invalido = resposta.json()["maiores_despesas"]
    assert (mei["fornecedor"], mei["fornecedor_cnpj"]) == ("JOSE DA SILVA", "11222333000181")
    # CPF nunca vira documento; CNPJ com dígito verificador errado também não.
    assert (pessoa["fornecedor"], pessoa["fornecedor_cnpj"]) == ("FULANO DE TAL", None)
    assert invalido["fornecedor_cnpj"] is None
