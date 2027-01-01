from datetime import date

import pytest
from sqlalchemy import select

from app.models import BemDeclarado, Candidatura, Foto, Parlamentar
from app.services import perfil_unico
from tests.test_api import _ingestao, _popular
from tests.test_eleitos_futuros import ANO, _cand


def _foto(session, c):
    session.add(Foto(candidatura_id=c.id, webp=b"RIFF"))
    session.flush()


def test_candidatura_nova_de_quem_ja_governa_aponta_para_o_perfil_atual(client, session):
    ingestao = _ingestao(session).id
    atual = _cand(session, ingestao, "Governador Reeleito", "GOVERNADOR", "ELEITO", ano=ANO - 4,
                  titulo="777")  # fmt: skip
    nova = _cand(session, ingestao, "Governador Reeleito", "GOVERNADOR", "ELEITO", titulo="777")
    _foto(session, atual)
    corpo = client.get(f"/eleitos/{nova.id}").json()
    assert corpo["perfil_principal"] == f"/eleito/{atual.id}"
    # O perfil atual não aponta para si nem para a candidatura nova.
    principal = client.get(f"/eleitos/{atual.id}").json()
    assert principal["perfil_principal"] is None
    assert principal["eleito_2026"]["id"] == nova.id
    assert principal["eleito_2026"]["perfil"] == f"/eleito/{atual.id}"


def test_primeira_eleicao_continua_com_a_propria_pagina(client, session):
    ingestao = _ingestao(session).id
    nova = _cand(session, ingestao, "Estreante", "GOVERNADOR", "ELEITO", titulo="888")
    corpo = client.get(f"/eleitos/{nova.id}").json()
    assert corpo["perfil_principal"] is None
    lista = client.get("/estados/sc/eleitos-2026").json()["governador"]
    assert lista[0]["perfil"] == f"/eleito/{nova.id}"


def test_nao_eleito_em_2026_nao_e_redirecionado(client, session):
    ingestao = _ingestao(session).id
    _cand(session, ingestao, "Derrotado", "GOVERNADOR", "ELEITO", ano=ANO - 4, titulo="999")
    perdeu = _cand(session, ingestao, "Derrotado", "GOVERNADOR", "NÃO ELEITO", titulo="999")
    assert client.get(f"/eleitos/{perdeu.id}").json()["perfil_principal"] is None


def test_parlamentar_reeleito_aponta_para_o_parlamentar(client, session):
    _popular(session)
    p = session.scalars(select(Parlamentar).where(Parlamentar.casa == "camara")).first()
    ingestao = _ingestao(session).id
    nova = _cand(session, ingestao, "Reeleito", "DEPUTADO FEDERAL", "ELEITO POR QP", uf=p.uf,
                 parlamentar_id=p.id)  # fmt: skip
    assert client.get(f"/eleitos/{nova.id}").json()["perfil_principal"] == f"/parlamentar/{p.id}"
    item = client.get(f"/estados/{p.uf}/eleitos-2026").json()["deputados_federais"][0]
    assert item["perfil"] == f"/parlamentar/{p.id}"


def test_perfil_principal_traz_bens_e_votos_de_2026(client, session):
    ingestao = _ingestao(session).id
    atual = _cand(session, ingestao, "Reeleito", "GOVERNADOR", "ELEITO", ano=ANO - 4, titulo="555")
    nova = _cand(session, ingestao, "Reeleito", "GOVERNADOR", "ELEITO", titulo="555", votos=1234)
    session.add(
        BemDeclarado(candidatura_id=atual.id, ordem=1, tipo="Casa", descricao="", valor=100)
    )
    session.add(BemDeclarado(candidatura_id=nova.id, ordem=1, tipo="Casa", descricao="", valor=250))
    session.flush()
    corpo = client.get(f"/eleitos/{atual.id}").json()
    recente = corpo["eleicao_recente"]
    assert recente["id"] == nova.id and recente["ano_eleicao"] == ANO
    assert float(recente["bens"]["total"]) == 250
    assert float(recente["bens"]["anterior"]["total"]) == 100
    assert corpo["eleito_2026"]["votos"] == 1234
    # A página da candidatura nova não repete o bloco.
    assert client.get(f"/eleitos/{nova.id}").json()["eleicao_recente"] is None


def test_foto_emprestada_da_candidatura_mais_recente_com_foto(client, session):
    ingestao = _ingestao(session).id
    velha = _cand(session, ingestao, "Sem Foto", "VEREADOR", "ELEITO", ano=ANO - 6, titulo="321")
    media = _cand(session, ingestao, "Sem Foto", "VEREADOR", "ELEITO", ano=ANO - 2, titulo="321")
    nova = _cand(session, ingestao, "Sem Foto", "DEPUTADO ESTADUAL", "ELEITO", titulo="321")
    _foto(session, velha)
    _foto(session, media)
    corpo = client.get(f"/eleitos/{nova.id}").json()
    assert (corpo["foto"], corpo["foto_de"], corpo["foto_ano"]) == (True, media.id, ANO - 2)
    propria = client.get(f"/eleitos/{media.id}").json()
    assert (propria["foto"], propria["foto_de"], propria["foto_ano"]) == (True, None, None)
    item = client.get("/estados/sc/eleitos-2026").json()["deputados_estaduais"][0]
    assert (item["foto"], item["foto_de"], item["foto_ano"]) == (True, media.id, ANO - 2)
    sem = _cand(session, ingestao, "Ninguem", "DEPUTADO ESTADUAL", "ELEITO", titulo="000")
    assert client.get(f"/eleitos/{sem.id}").json()["foto"] is False


def test_busca_leva_ao_perfil_principal_sem_repetir(client, session):
    ingestao = _ingestao(session).id
    atual = _cand(session, ingestao, "Marlene Dupla", "GOVERNADOR", "ELEITO", ano=ANO - 4,
                  titulo="444")  # fmt: skip
    _cand(session, ingestao, "Marlene Dupla", "GOVERNADOR", "ELEITO", titulo="444")
    corpo = client.get("/busca?q=marlene").json()
    caminhos = [i["caminho"] for i in corpo["itens"]] + [
        i["caminho"] for i in corpo["eleitos_2026"]
    ]
    assert caminhos == [f"/eleito/{atual.id}"]
    assert date.today().year == ANO and Candidatura  # só para deixar claro de que ano se fala


def _depois_da_posse(monkeypatch):
    monkeypatch.setattr(perfil_unico, "hoje", lambda: date(ANO + 1, 3, 1))


@pytest.mark.parametrize(
    ("cargo", "ano", "uf", "posse"),
    [
        ("PRESIDENTE", 2022, "BR", date(2023, 1, 1)),
        ("PRESIDENTE", 2026, "BR", date(2027, 1, 5)),
        ("GOVERNADOR", 2022, "SC", date(2023, 1, 1)),
        ("VICE-GOVERNADOR", 2026, "SC", date(2027, 1, 6)),
        ("DEPUTADO DISTRITAL", 2026, "DF", date(2027, 1, 6)),
        ("SENADOR", 2026, "RR", date(2027, 2, 1)),
        ("DEPUTADO FEDERAL", 2026, "RS", date(2027, 2, 1)),
        ("DEPUTADO ESTADUAL", 2026, "SP", date(2027, 2, 1)),
        ("DEPUTADO ESTADUAL", 2026, "RS", date(2027, 1, 31)),
        ("DEPUTADO ESTADUAL", 2026, "RR", date(2027, 1, 1)),
        ("DEPUTADO ESTADUAL", 2030, "RR", date(2031, 1, 5)),
        ("PREFEITO", 2028, "SC", date(2029, 1, 1)),
        ("VEREADOR", 2028, "RR", date(2029, 1, 1)),
    ],
)
def test_data_da_posse_de_cada_cargo(cargo, ano, uf, posse):
    assert perfil_unico.data_posse(cargo, ano, uf) == posse


ELEITOS_2026 = {
    "RR": ("DEPUTADO ESTADUAL", "RR"),
    "pres": ("PRESIDENTE", "BR"),
    "gov": ("GOVERNADOR", "SC"),
    "df": ("DEPUTADO DISTRITAL", "DF"),
    "RS": ("DEPUTADO ESTADUAL", "RS"),
    "SC": ("DEPUTADO ESTADUAL", "SC"),
    "fed": ("DEPUTADO FEDERAL", "SC"),
    "sen": ("SENADOR", "SC"),
}


@pytest.mark.parametrize(
    ("dia", "no_cargo"),
    [
        (date(2026, 12, 31), ""),
        (date(2027, 1, 1), "RR"),
        (date(2027, 1, 4), "RR"),
        (date(2027, 1, 5), "RR pres"),
        (date(2027, 1, 6), "RR pres gov df"),
        (date(2027, 1, 30), "RR pres gov df"),
        (date(2027, 1, 31), "RR pres gov df RS"),
        (date(2027, 2, 1), "RR pres gov df RS SC fed sen"),
        (date(2028, 1, 1), "RR pres gov df RS SC fed sen"),
    ],
)
def test_virada_do_ano_cada_cargo_assume_no_seu_dia(session, monkeypatch, dia, no_cargo):
    monkeypatch.setattr(perfil_unico, "hoje", lambda: dia)
    ingestao = _ingestao(session).id
    for nome, (cargo, uf) in ELEITOS_2026.items():
        _cand(session, ingestao, nome, cargo, "ELEITO", ano=2026, uf=uf)
    todos = list(session.scalars(select(Candidatura)))
    esperado = set(no_cargo.split())
    sql = session.scalars(select(Candidatura.nome).where(perfil_unico.posse_aconteceu()))
    assert set(sql) == esperado
    falta = session.scalars(select(Candidatura.nome).where(perfil_unico.posse_por_acontecer()))
    assert set(falta) == set(ELEITOS_2026) - esperado
    # A condição do banco e a função em Python dizem a mesma coisa.
    assert {c.nome for c in todos if perfil_unico.tomou_posse(c)} == esperado


def test_em_1_de_janeiro_os_eleitos_continuam_a_parte(client, session, monkeypatch):
    monkeypatch.setattr(perfil_unico, "hoje", lambda: date(2027, 1, 1))
    ingestao = _ingestao(session).id
    _cand(session, ingestao, "Zulmira Atual", "GOVERNADOR", "ELEITO", ano=2022)
    _cand(session, ingestao, "Zulmira Nova", "GOVERNADOR", "ELEITO", ano=2026)
    federal = _cand(session, ingestao, "Zulmira Federal", "DEPUTADO FEDERAL", "ELEITO POR QP",
                    ano=2026)  # fmt: skip
    for uf in ("SC", "RR"):
        for ano in (2022, 2026):
            _cand(session, ingestao, f"Zulmira {uf} {ano}", "DEPUTADO ESTADUAL", "ELEITO POR QP",
                  ano=ano, uf=uf)  # fmt: skip

    futuros = client.get("/estados/sc/eleitos-2026").json()
    assert futuros["ano_eleicao"] == 2026
    assert [i["nome_urna"] for i in futuros["governador"]] == ["Zulmira Nova"]
    assert [i["nome_urna"] for i in futuros["deputados_estaduais"]] == ["Zulmira SC 2026"]
    assert client.get("/estados/rr/eleitos-2026").json()["deputados_estaduais"] == []
    assert client.get(f"/eleitos/{federal.id}").status_code == 200
    assert client.get("/estados/sc/deputados-estaduais").json()["ano_eleicao"] == 2022
    assert client.get("/estados/rr/deputados-estaduais").json()["ano_eleicao"] == 2026

    # A posse em Roraima não tira da busca os deputados dos outros estados.
    corpo = client.get("/busca?q=zulmira").json()
    assert {i["nome"] for i in corpo["itens"]} == {
        "Zulmira Atual", "Zulmira SC 2022", "Zulmira RR 2026",
    }  # fmt: skip
    assert {i["nome"] for i in corpo["eleitos_2026"]} == {
        "Zulmira Nova", "Zulmira Federal", "Zulmira SC 2026",
    }  # fmt: skip


def test_antes_da_posse_a_nova_aponta_para_a_antiga(client, session, monkeypatch):
    monkeypatch.setattr(perfil_unico, "hoje", lambda: date(ANO, 12, 31))
    ingestao = _ingestao(session).id
    antiga = _cand(session, ingestao, "Gov Simetrico", "GOVERNADOR", "ELEITO", ano=ANO - 4,
                   titulo="111")  # fmt: skip
    nova = _cand(session, ingestao, "Gov Simetrico", "GOVERNADOR", "ELEITO", titulo="111")
    assert client.get(f"/eleitos/{nova.id}").json()["perfil_principal"] == f"/eleito/{antiga.id}"
    assert client.get(f"/eleitos/{antiga.id}").json()["perfil_principal"] is None


def test_depois_da_posse_a_antiga_aponta_para_a_nova(client, session, monkeypatch):
    ingestao = _ingestao(session).id
    antiga = _cand(session, ingestao, "Gov Simetrico", "GOVERNADOR", "ELEITO", ano=ANO - 4,
                   titulo="111")  # fmt: skip
    nova = _cand(session, ingestao, "Gov Simetrico", "GOVERNADOR", "ELEITO", titulo="111")
    _depois_da_posse(monkeypatch)
    assert client.get(f"/eleitos/{antiga.id}").json()["perfil_principal"] == f"/eleito/{nova.id}"
    assert client.get(f"/eleitos/{nova.id}").json()["perfil_principal"] is None


def test_depois_da_posse_parlamentar_nao_e_redirecionado(session, monkeypatch):
    _popular(session)
    p = session.scalars(select(Parlamentar).where(Parlamentar.casa == "camara")).first()
    ingestao = _ingestao(session).id
    antiga = _cand(session, ingestao, "Fed", "DEPUTADO FEDERAL", "ELEITO", ano=ANO - 4,
                   parlamentar_id=p.id, titulo="222")  # fmt: skip
    _cand(session, ingestao, "Fed", "DEPUTADO FEDERAL", "ELEITO", parlamentar_id=p.id,
          titulo="222")  # fmt: skip
    _depois_da_posse(monkeypatch)
    assert perfil_unico.principais(session, [antiga]) == {}
