import pytest

from app.services import memoria


@pytest.fixture(autouse=True)
def _ligada(monkeypatch):
    monkeypatch.setattr(memoria, "ligada", True)
    memoria.limpar()
    yield
    memoria.limpar()


def test_calcula_uma_vez_e_refaz_quando_vence(monkeypatch):
    agora = [1000.0]
    monkeypatch.setattr(memoria.time, "monotonic", lambda: agora[0])
    chamadas = []
    for _ in range(3):
        assert memoria.lembrar("SP", lambda: chamadas.append(1) or len(chamadas)) == 1
    agora[0] += memoria.SEGUNDOS
    assert memoria.lembrar("SP", lambda: chamadas.append(1) or len(chamadas)) == 2


def test_erro_nao_fica_guardado_e_o_mais_antigo_sai():
    with pytest.raises(ZeroDivisionError):
        memoria.lembrar("x", lambda: 1 / 0)
    assert memoria.lembrar("x", lambda: 7) == 7
    memoria.lembrar("a", lambda: 1, maximo=2)
    memoria.lembrar("b", lambda: 2, maximo=2)
    assert memoria.lembrar("x", lambda: 8, maximo=2) == 8
