import type { AbaDetalhe } from "@/components/painel/abas-detalhe";
import { BarraComparacao, formatarNumero } from "@/components/painel/barra-comparacao";
import { Pergunta } from "@/components/painel/pergunta";
import { LinhaNovidades, NovidadesProvider } from "@/components/perfil/novidades-perfil";
import { PerguntaPunicoes } from "@/components/perfil/pergunta-punicoes";
import { NumeroMandato, PerguntaMandato, secoesDaAba } from "@/components/perfil/perguntas-mandato";
import type { EleitoDetalhe, EmendasDeputadoEstadual, Sancoes, VereadorDetalhe, VotacoesLocais } from "@/lib/api";
import { formatarGastos, formatarReais, formatarReaisCompacto } from "@/lib/formato";
import type { Valores } from "@/lib/novidades-perfil";

/**
 * As mesmas cinco perguntas do perfil federal (ver <ResumoPerfil>), com o que a câmara municipal ou
 * a assembleia publica. Dado que a casa não publica é dito na resposta, sem deixar o bloco de fora.
 */
export function PerguntasLocais({
  v,
  nomeCasa,
  votacoes,
  emendas,
  eleicao,
  sancoes,
  temPessoa,
  abas,
}: {
  v: VereadorDetalhe;
  nomeCasa: string;
  votacoes: VotacoesLocais | null;
  emendas: EmendasDeputadoEstadual | null;
  eleicao: EleitoDetalhe | null;
  sancoes?: Sancoes;
  temPessoa: boolean;
  abas: AbaDetalhe[];
}) {
  const media = `Média da ${nomeCasa}`;
  const gastos = v.gastos;
  const presenca = v.presenca && v.presenca.sessoes > 0 ? v.presenca : null;
  const percentual = presenca ? (100 * presenca.presencas) / presenca.sessoes : null;
  const votos = votacoes?.casa_registra && votacoes.total > 0 ? votacoes : null;
  const salario = v.subsidio?.valor ?? null;
  // Declarações ao TSE, da mais nova para a mais antiga, uma por ano.
  const anos = new Map<number, number>();
  for (const b of [v.eleicao_recente?.bens, eleicao?.bens]) {
    if (!b) continue;
    if (!anos.has(b.candidatura.ano)) anos.set(b.candidatura.ano, b.total);
    if (b.anterior && !anos.has(b.anterior.candidatura.ano)) anos.set(b.anterior.candidatura.ano, b.anterior.total);
  }
  const bens = [...anos].sort((a, b) => b[0] - a[0]);

  const valores: Valores = { projetos: v.projetos };
  if (presenca) {
    valores["presenca.sessoes"] = presenca.sessoes;
    valores["presenca.presencas"] = presenca.presencas;
  }
  if (votos) valores["votos.votou"] = votos.votou;
  if (gastos) valores.gastos = gastos.total;
  if (bens.length) valores.candidatura = bens[0][1];
  if (sancoes) valores.sancoes = sancoes.itens.length;

  const textoPresenca = presenca && `Presente em ${presenca.presencas} de ${presenca.sessoes} sessões`;
  const mediaPresenca =
    percentual !== null && presenca?.media_casa != null
      ? `${formatarNumero(percentual, "percentual")} delas · ${media}: ${formatarNumero(presenca.media_casa, "percentual")}`
      : undefined;
  const barraPresenca = percentual !== null && presenca?.media_casa != null && (
    <BarraComparacao
      pessoa={{ rotulo: v.nome, valor: percentual }}
      media={{ rotulo: media, valor: presenca.media_casa }}
      formato="percentual"
      escala={100}
    />
  );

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
            votos
              ? `Votou em ${votos.votou} de ${votos.total} votações, no ano atual e no anterior`
              : votacoes?.casa_registra
                ? "Ainda sem votações registradas"
                : !votacoes
                  ? "Não deu para buscar os votos agora"
                  : `A ${nomeCasa} não publica o voto de cada parlamentar`
          }
          media={
            textoPresenca ? [textoPresenca, mediaPresenca].filter(Boolean).join(" · ") : undefined
          }
          novidades={["presenca", "votos"]}
          secoes={secoesDaAba(abas, "votacoes")}
        >
          {presenca && (
            <NumeroMandato
              rotulo="Presença nas sessões, ano atual e anterior"
              valor={`${presenca.presencas} de ${presenca.sessoes}`}
            >
              {barraPresenca}
            </NumeroMandato>
          )}
          {presenca && (
            <Pergunta
              leve
              id="entender-presenca"
              pergunta="O que entra na conta da presença?"
              resposta="As sessões plenárias com lista de presença lançada"
            >
              <p>
                Em {presenca.sessoes} sessões, {v.nome} aparece na lista de presença de {presenca.presencas}. Ausências
                justificadas (licença, missão oficial) não aparecem separadas nos dados da {nomeCasa}.
              </p>
              <p className="text-muted-foreground">
                Parte do trabalho de quem está no cargo acontece fora das sessões e não entra neste número.
              </p>
            </Pergunta>
          )}
        </PerguntaMandato>

        <PerguntaMandato
          id="dinheiro"
          tema="dinheiro"
          pergunta="Quanto gasta e recebe?"
          resposta={
            gastos
              ? gastos.total === 0
                ? `${formatarGastos(0)} do gabinete em ${gastos.ano}`
                : `Gastou ${formatarReaisCompacto(gastos.total)} do gabinete em ${gastos.ano}`
              : salario !== null
                ? `Salário bruto de ${formatarReais(salario, true)} por mês`
                : `A ${nomeCasa} não publica os gastos do gabinete em dados abertos`
          }
          media={gastos?.media_casa != null ? `${media}: ${formatarReaisCompacto(gastos.media_casa)}` : undefined}
          novidades={["gastos"]}
          secoes={secoesDaAba(abas, "dinheiro")}
        >
          {gastos?.media_casa != null && (
            <div className="flex flex-col gap-1.5">
              <BarraComparacao
                pessoa={{ rotulo: v.nome, valor: gastos.total }}
                media={{ rotulo: media, valor: gastos.media_casa }}
                formato="reais-compacto"
              />
              {gastos.media_descricao && <p className="text-sm text-muted-foreground">{gastos.media_descricao}</p>}
            </div>
          )}
          {gastos && salario !== null && (
            <NumeroMandato rotulo="Salário bruto por mês" valor={formatarReais(salario, true)}>
              <p className="text-sm text-muted-foreground">
                Igual para toda a {v.uf === "DF" ? "Câmara Legislativa" : "Assembleia"}
              </p>
            </NumeroMandato>
          )}
          {emendas && (
            <NumeroMandato
              rotulo="Emendas ao orçamento do Estado, pagas"
              valor={formatarReaisCompacto(emendas.total_pago)}
            >
              {emendas.media_casa_pago !== null && (
                <BarraComparacao
                  pessoa={{ rotulo: v.nome, valor: emendas.total_pago }}
                  media={{ rotulo: media, valor: emendas.media_casa_pago }}
                  formato="reais-compacto"
                />
              )}
              {emendas.media_descricao && <p className="text-sm text-muted-foreground">{emendas.media_descricao}</p>}
            </NumeroMandato>
          )}
        </PerguntaMandato>

        <PerguntaMandato
          id="projetos"
          tema="trabalho"
          pergunta="O que propõe?"
          resposta={`${formatarNumero(v.projetos, "inteiro")} ${v.projetos === 1 ? "projeto" : "projetos"} como autor ou coautor, no ano atual e no anterior`}
          media={`${formatarNumero(v.proposicoes, "inteiro")} proposições no total`}
          novidades={["projetos"]}
          secoes={secoesDaAba(abas, "projetos")}
        />

        <PerguntaMandato
          id="ficha"
          tema="eleicoes"
          pergunta="Quem é?"
          resposta={
            bens.length
              ? `Declarou ${formatarReaisCompacto(bens[0][1])} em bens em ${bens[0][0]}`
              : "Eleições, trajetória e contato"
          }
          media={
            bens.length > 1
              ? bens
                  .slice(1)
                  .map(([ano, total]) => `Em ${ano}: ${formatarReaisCompacto(total)}`)
                  .join(" · ")
              : bens.length
                ? "Valor informado à Justiça Eleitoral"
                : undefined
          }
          novidades={["candidatura"]}
          secoes={secoesDaAba(abas, "ficha")}
        >
          {eleicao?.votos != null && (
            <NumeroMandato
              rotulo={`Votos recebidos em ${eleicao.ano_eleicao}`}
              valor={formatarNumero(eleicao.votos, "inteiro")}
            />
          )}
        </PerguntaMandato>

        <PerguntaPunicoes sancoes={sancoes} secoes={secoesDaAba(abas, "justica")} comExplicacao={temPessoa} />
      </section>
    </NovidadesProvider>
  );
}
