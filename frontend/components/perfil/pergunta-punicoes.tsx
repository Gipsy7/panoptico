import { Pergunta } from "@/components/painel/pergunta";
import { PerguntaMandato } from "@/components/perfil/perguntas-mandato";
import { TEXTO_REGISTRO } from "@/components/sancoes-secao";
import { TermoOficial } from "@/components/termo-oficial";
import type { Sancoes } from "@/lib/api";
import { formatarData } from "@/lib/formato";

/** "Tem punição registrada?": igual em todos os perfis. */
export function PerguntaPunicoes({
  sancoes,
  secoes,
  comExplicacao,
}: {
  sancoes?: Sancoes;
  secoes: { id: string; titulo: string }[];
  comExplicacao: boolean;
}) {
  if (!sancoes && secoes.length === 0) return null;
  return (
    <PerguntaMandato
      id="justica"
      tema="seguranca"
      pergunta="Tem punição registrada?"
      resposta={
        !sancoes
          ? "Não deu para consultar agora"
          : sancoes.itens.length === 0
            ? "Nenhum registro nos cadastros consultados"
            : `${sancoes.itens.length} ${sancoes.itens.length === 1 ? "registro" : "registros"} nos cadastros consultados`
      }
      media={sancoes?.atualizado_em ? `Consulta de ${formatarData(sancoes.atualizado_em)}` : undefined}
      novidades={["sancoes"]}
      secoes={secoes}
    >
      {comExplicacao && (
        <Pergunta
          leve
          id="entender-registro"
          pergunta="O que é um registro na CGU e no TCU?"
          resposta="Uma punição ou decisão que um órgão público registrou"
        >
          <p>
            A Controladoria-Geral da União (CGU) mantém os cadastros de quem foi punido por órgãos públicos{" "}
            <span className="text-muted-foreground">
              (<TermoOficial id="cadastros-cgu">CEIS, CNEP e CEAF</TermoOficial>)
            </span>
            . O Tribunal de Contas da União (TCU) publica quem teve as contas julgadas irregulares ou foi proibido de
            exercer cargo público.
          </p>
          <p>{TEXTO_REGISTRO}</p>
          <p>
            <a href="#ver-sancoes" className="alvo-link underline underline-offset-2">
              Ver os registros desta pessoa
            </a>
          </p>
        </Pergunta>
      )}
    </PerguntaMandato>
  );
}
