"""Guarda em memória, por alguns minutos, contas iguais para várias páginas (a média do estado,
refeita para cada cidade). Os dados só mudam na ingestão diária. Cada processo da API tem a sua."""

import time
from collections import OrderedDict
from collections.abc import Callable, Hashable
from threading import Lock
from typing import Any

SEGUNDOS = 600
MAXIMO = 120

ligada = True
_itens: OrderedDict[Hashable, tuple[float, Any]] = OrderedDict()
_trava = Lock()


def lembrar(chave: Hashable, calcular: Callable[[], Any], maximo: int = MAXIMO) -> Any:
    """O valor guardado ou, se não há ou venceu, o calculado agora. Quem recebe não altera o
    valor: ele é o mesmo objeto para todos os pedidos. Erro no cálculo não é guardado."""
    if not ligada:
        return calcular()
    agora = time.monotonic()
    with _trava:
        item = _itens.get(chave)
        if item and agora - item[0] < SEGUNDOS:
            _itens.move_to_end(chave)
            return item[1]
    valor = calcular()
    with _trava:
        _itens[chave] = (agora, valor)
        _itens.move_to_end(chave)
        while len(_itens) > maximo:
            _itens.popitem(last=False)
    return valor


def limpar() -> None:
    with _trava:
        _itens.clear()
