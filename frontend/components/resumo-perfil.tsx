import type { ReactNode } from "react";

import { FonteRodape } from "@/components/fonte-rodape";
import type { AbaDetalhe } from "@/components/painel/abas-detalhe";
import { BarraComparacao, formatarNumero } from "@/components/painel/barra-comparacao";
import { CopiarResumo } from "@/components/perfil/copiar-resumo";
import { LinhaNovidades, NovidadesProvider } from "@/components/perfil/novidades-perfil";
import { NumeroMandato, PerguntaMandato } from "@/components/perfil/perguntas-mandato";
import { TermoOficial } from "@/components/termo-oficial";
import type { Casa, CandidaturaTse, Gastos, Presenca, Projetos, Sancoes, Votos } from "@/lib/api";
import { CASA_CURTA, formatarData, formatarGastos, formatarReaisCompacto } from "@/lib/formato";
import type { Valores } from "@/lib/novidades-perfil";
import { gerarFrases } from "@/lib/resumo-frases";

/**
 * O perfil federal em cinco perguntas (escolha de 01/01/2027, docs/DECISOES.md): cada número aparece
 * uma vez só, com a média ao lado, e cada bloco guarda as explicações e todas as seções do assunto.
 * `abas` são as mesmas do <AbasDetalhe soGaveta> da página, que abre as seções na gaveta.
 */
export function ResumoPerfil({
  nome,
  casa,
  gastos,
  presenca,
  projetos,
  votos,
  bens,
  sancoes,
  subsidio,
  abas,
  explicacoes,
}: {
  nome: string;
  casa: Casa;
  gastos?: Gastos;
  presenca?: Presenca;
  projetos?: Projetos;
  votos?: Votos;
  bens?: CandidaturaTse["bens"];
  sancoes?: Sancoes;
  subsidio: number;
  abas: AbaDetalhe[];
  /** Explicações (<Pergunta>) que entram em cada bloco, por assunto. */
  explicacoes: { votacoes?: ReactNode; justica?: ReactNode };
}) {
  const daCasa = `${casa === "camara" ? "da" : "do"} ${CASA_CURTA[casa]}`;
  const media = `Média ${daCasa}`;
  const governo = votos?.governo && votos.governo.total > 0 ? votos.governo : null;
  const comVotacoes = presenca && presenca.total_votacoes > 0 ? presenca : undefined;
  const secoes = (id: string) =>
    (abas.find((a) => a.id === id)?.secoes ?? []).filter((s) => s.conteudo).map((s) => ({ id: s.id, titulo: s.titulo }));

  const frases = gerarFrases({
    presenca,
    gastos,
    projetos,
    governo: governo
      ? {
          iguais: governo.iguais,
          total: governo.total,
          media_percentual: votos?.media_governo ?? null,
        }
      : null,
  });
  const ano = presenca?.ano ?? gastos?.ano ?? votos?.ano;
  const fontesDados = [presenca, gastos, projetos, governo ? votos : undefined].filter((d) => d !== undefined);
  const fontes = [...new Set(fontesDados.map((d) => d.fonte_nome))];
  const datas = fontesDados.map((d) => d.atualizado_em).filter((d): d is string => !!d);
  const atualizadoEm = datas.length ? datas.reduce((a, b) => (a > b ? a : b)) : null;

  // Valores dos números, para o "mudou desde a sua última visita" (guardado só no aparelho).
  const valores: Valores = {};
  if (comVotacoes) {
    valores["presenca.total"] = comVotacoes.total_votacoes;
    valores["presenca.votou"] = comVotacoes.votou;
  }
  if (gastos) valores.gastos = gastos.total;
  if (projetos) valores.projetos = projetos.primeiro_autor;
  if (governo) {
    valores["votos.total"] = governo.total;
    valores["votos.iguais"] = governo.iguais;
  }
  if (bens) valores.candidatura = bens.total;
  if (sancoes) valores.sancoes = sancoes.itens.length;

  const desde = projetos?.desde.slice(0, 4);

  return (
    <NovidadesProvider valores={valores}>
      <section aria-labelledby="mandato-titulo" className="flex flex-col gap-3">
        <h2 id="mandato-titulo" className="text-2xl">
          O mandato em cinco perguntas
        </h2>
        <LinhaNovidades />

        <PerguntaMandato
          id="votacoes"
          tema="votos"
          pergunta="Como vota?"
          resposta={
            comVotacoes
              ? `Votou em ${comVotacoes.votou} de ${comVotacoes.total_votacoes} votações em ${comVotacoes.ano}`
              : `Ainda sem votações registradas${ano ? ` em ${ano}` : ""}`
          }
          media={
            comVotacoes && comVotacoes.percentual !== null && comVotacoes.media_casa_percentual !== null
              ? `${formatarNumero(comVotacoes.percentual, "percentual")} delas · ${media}: ${formatarNumero(comVotacoes.media_casa_percentual, "percentual")}`
              : undefined
          }
          novidades={["presenca", "votos"]}
          secoes={secoes("votacoes")}
        >
          {comVotacoes && comVotacoes.percentual !== null && comVotacoes.media_casa_percentual !== null && (
            <BarraComparacao
              pessoa={{ rotulo: nome, valor: comVotacoes.percentual }}
              media={{ rotulo: media, valor: comVotacoes.media_casa_percentual }}
              formato="percentual"
              escala={100}
            />
          )}
          {governo && (
            <NumeroMandato
              rotulo={
                <>
                  Votou como o Governo <TermoOficial id="orientacao">orientou</TermoOficial>
                </>
              }
              valor={`${governo.iguais} de ${governo.total}`}
            >
              {governo.percentual !== null && votos?.media_governo != null && (
                <BarraComparacao
                  pessoa={{ rotulo: nome, valor: governo.percentual }}
                  media={{ rotulo: media, valor: votos.media_governo }}
                  formato="percentual"
                  escala={100}
                />
              )}
            </NumeroMandato>
          )}
          {explicacoes.votacoes}
        </PerguntaMandato>

        <PerguntaMandato
          id="dinheiro"
          tema="dinheiro"
          pergunta="Quanto gasta e recebe?"
          resposta={
            !gastos
              ? `Salário bruto de ${formatarReaisCompacto(subsidio)} por mês`
              : gastos.total === 0
                ? `${formatarGastos(0)} do gabinete em ${gastos.ano}`
                : `Gastou ${formatarReaisCompacto(gastos.total)} do gabinete em ${gastos.ano}`
          }
          media={gastos ? `${media}: ${formatarReaisCompacto(gastos.media_casa)}` : undefined}
          novidades={["gastos"]}
          secoes={secoes("dinheiro")}
        >
          {gastos && (
            <BarraComparacao
              pessoa={{ rotulo: nome, valor: gastos.total }}
              media={{ rotulo: media, valor: gastos.media_casa }}
              formato="reais-compacto"
            />
          )}
          {gastos && (
            <NumeroMandato rotulo="Salário bruto por mês" valor={formatarReaisCompacto(subsidio)}>
              <p className="text-sm text-muted-foreground">Igual para todos</p>
            </NumeroMandato>
          )}
        </PerguntaMandato>

        <PerguntaMandato
          id="projetos"
          tema="trabalho"
          pergunta="O que propõe?"
          resposta={
            projetos
              ? `Apresentou ${formatarNumero(projetos.primeiro_autor, "inteiro")} ${projetos.primeiro_autor === 1 ? "projeto" : "projetos"} desde ${desde}`
              : "Projetos de lei e temas"
          }
          media={projetos ? `${media}: ${formatarNumero(projetos.media_casa_primeiro_autor, "decimal")}` : undefined}
          novidades={["projetos"]}
          secoes={secoes("projetos")}
        >
          {projetos && (
            <>
              <BarraComparacao
                pessoa={{ rotulo: nome, valor: projetos.primeiro_autor }}
                media={{ rotulo: media, valor: projetos.media_casa_primeiro_autor }}
                formato="decimal"
              />
              <p className="text-sm text-muted-foreground">Contam os projetos em que é o autor principal.</p>
            </>
          )}
        </PerguntaMandato>

        <PerguntaMandato
          id="ficha"
          tema="eleicoes"
          pergunta="Quem é?"
          resposta={
            bens
              ? `Declarou ${formatarReaisCompacto(bens.total)} em bens em ${bens.candidatura.ano}`
              : "Eleições, trajetória e contato"
          }
          media={
            bens
              ? bens.anterior
                ? `Em ${bens.anterior.candidatura.ano}: ${formatarReaisCompacto(bens.anterior.total)}`
                : "Valor informado à Justiça Eleitoral"
              : undefined
          }
          novidades={["candidatura"]}
          secoes={secoes("ficha")}
        />

        {(sancoes || secoes("justica").length > 0) && (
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
            secoes={secoes("justica")}
          >
            {explicacoes.justica}
          </PerguntaMandato>
        )}

        {fontes.length > 0 && <FonteRodape fonte={fontes.join(", ")} atualizadoEm={atualizadoEm} />}
        {frases.length >= 2 && (
          <CopiarResumo
            cabecalho={`${nome}, ${casa === "camara" ? "Câmara dos Deputados" : "Senado"}${ano ? `, em ${ano}` : ""}:`}
            frases={frases}
            fontes={fontes}
            atualizadoEm={atualizadoEm}
          />
        )}
      </section>
    </NovidadesProvider>
  );
}
