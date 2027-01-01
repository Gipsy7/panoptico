import { FonteRodape } from "@/components/fonte-rodape";
import { comparacaoContas, nomeDoGoverno, num, rotuloPeriodo } from "@/components/executivo-dinheiro";
import type { AbaDetalhe } from "@/components/painel/abas-detalhe";
import { BarraComparacao, formatarNumero } from "@/components/painel/barra-comparacao";
import { Pergunta } from "@/components/painel/pergunta";
import { LinhaNovidades, NovidadesProvider } from "@/components/perfil/novidades-perfil";
import { PerguntaPunicoes } from "@/components/perfil/pergunta-punicoes";
import { NumeroMandato, PerguntaMandato, secoesDaAba } from "@/components/perfil/perguntas-mandato";
import type { EleitoDetalhe, PainelExecutivo, Sancoes } from "@/lib/api";
import { formatarReais, formatarReaisCompacto } from "@/lib/formato";
import type { Valores } from "@/lib/novidades-perfil";

function anoPosse(dados: Record<string, unknown> | null): string {
  const periodo = dados?.periodo as { inicio?: string } | undefined;
  return periodo?.inicio?.slice(0, 4) ?? "";
}

/**
 * O perfil de quem só tem dados do TSE ou chefia um governo, no formato das cinco perguntas
 * (ver <ResumoPerfil>). As do governo (contas, medidas, agenda) só aparecem onde existem; não há
 * "Como vota?" porque não há voto publicado para estes cargos aqui.
 */
export function PerguntasEleito({
  e,
  painel,
  comAtos,
  disputadas,
  sancoes,
  temPessoa,
  abas,
}: {
  e: EleitoDetalhe;
  painel: PainelExecutivo | null;
  comAtos: boolean;
  disputadas: number;
  sancoes?: Sancoes;
  temPessoa: boolean;
  abas: AbaDetalhe[];
}) {
  const secoes = (id: string) => secoesDaAba(abas, id);
  const recente = e.eleicao_recente ?? null;

  const contas = painel?.contas.disponivel && painel.ente.tipo !== "uniao" ? painel.contas.dados : null;
  const porHabitante = num(contas, "despesa_por_habitante");
  const { comparacao } = painel && contas ? comparacaoContas(painel) : { comparacao: undefined };
  const emendas = painel?.emendas.disponivel ? num(painel.emendas.dados, "total_geral") : null;
  const mpv = comAtos && painel?.medidas_provisorias.disponivel ? num(painel.medidas_provisorias.dados, "total") : null;
  const vetos = comAtos && painel?.vetos.disponivel ? num(painel.vetos.dados, "total") : null;
  const posse = mpv != null ? anoPosse(painel!.medidas_provisorias.dados) : vetos != null ? anoPosse(painel!.vetos.dados) : "";

  // Declarações ao TSE, da mais nova para a mais antiga, uma por ano.
  const anos = new Map<number, number>();
  for (const b of [recente?.bens, e.bens]) {
    if (!b) continue;
    if (!anos.has(b.candidatura.ano)) anos.set(b.candidatura.ano, b.total);
    if (b.anterior && !anos.has(b.anterior.candidatura.ano)) anos.set(b.anterior.candidatura.ano, b.anterior.total);
  }
  const bens = [...anos].sort((a, b) => b[0] - a[0]);
  const campanhas = [recente?.campanha, e.campanha].filter((c) => c != null);

  const valores: Valores = {};
  if (bens.length) valores.candidatura = bens[0][1];
  if (sancoes) valores.sancoes = sancoes.itens.length;
  if (mpv != null) valores["gov-mpv"] = mpv;
  if (vetos != null) valores["gov-vetos"] = vetos;

  const temJustica = Boolean(sancoes) || secoes("justica").length > 0;
  const quantas = 2 + (painel ? 1 : 0) + (comAtos ? 1 : 0) + (secoes("agenda-aba").length ? 1 : 0) + (temJustica ? 1 : 0);

  return (
    <NovidadesProvider valores={valores}>
      <section aria-labelledby="mandato-titulo" className="flex flex-col gap-3">
        <h2 id="mandato-titulo" className="text-2xl">
          Este perfil em {["", "", "duas", "três", "quatro", "cinco", "seis"][quantas]} perguntas
        </h2>
        <LinhaNovidades />

        {painel && (
          <PerguntaMandato
            id="governo"
            tema="dinheiro"
            pergunta="Quanto o governo gasta e recebe?"
            resposta={
              porHabitante != null
                ? `${painel.ente.nome}: ${formatarReais(porHabitante, true)} por habitante em ${num(contas, "ano")}`
                : painel.ente.tipo === "uniao"
                  ? "Contas, contratos e viagens do governo federal"
                  : `Contas de ${nomeDoGoverno(painel)}`
            }
            media={
              comparacao ? `${comparacao.media.rotulo}: ${formatarReais(comparacao.media.valor, true)}` : undefined
            }
            secoes={secoes("governo")}
          >
            {comparacao && <BarraComparacao {...comparacao} />}
            {porHabitante != null && (
              <p className="text-sm text-muted-foreground">
                {painel.titular ? `Contas de ${nomeDoGoverno(painel)}.` : "Número do governo, não do vice."}
              </p>
            )}
            {emendas != null && (
              <NumeroMandato
                rotulo={`Emendas recebidas pela cidade ${rotuloPeriodo(painel.emendas.dados)}`}
                valor={formatarReaisCompacto(emendas)}
              >
                <p className="text-sm text-muted-foreground">Todos os tipos de emenda</p>
              </NumeroMandato>
            )}
          </PerguntaMandato>
        )}

        {comAtos && (
          <PerguntaMandato
            id="atos"
            tema="trabalho"
            pergunta="Que medidas e vetos assinou?"
            resposta={
              [
                mpv != null && `${mpv} ${mpv === 1 ? "medida provisória" : "medidas provisórias"}`,
                vetos != null && `${vetos} ${vetos === 1 ? "veto" : "vetos"}`,
              ]
                .filter(Boolean)
                .join(" e ") + (posse ? ` desde a posse (${posse})` : "") || "Medidas provisórias e vetos"
            }
            media="Mandato atual, sem média"
            novidades={["gov-mpv", "gov-vetos"]}
            secoes={secoes("atos")}
          />
        )}

        {secoes("agenda-aba").length > 0 && (
          <PerguntaMandato
            id="agenda"
            tema="trabalho"
            pergunta="Quais são os compromissos?"
            resposta="A agenda oficial, dia a dia"
            secoes={secoes("agenda-aba")}
          />
        )}

        <PerguntaMandato
          id="dinheiro"
          tema="economia"
          pergunta="O que declarou à Justiça Eleitoral?"
          resposta={
            bens.length
              ? `${formatarReaisCompacto(bens[0][1])} em bens em ${bens[0][0]}`
              : campanhas.length
                ? `Arrecadou ${formatarReaisCompacto(campanhas[0].receitas_total)} na campanha de ${campanhas[0].candidatura.ano}`
                : "Sem bens nem contas de campanha registrados"
          }
          media={
            bens.length > 1
              ? bens
                  .slice(1)
                  .map(([ano, total]) => `Em ${ano}: ${formatarReaisCompacto(total)}`)
                  .join(" · ")
              : bens.length
                ? "Valor informado pela própria pessoa"
                : undefined
          }
          novidades={["candidatura"]}
          secoes={secoes("dinheiro")}
        >
          {campanhas.map((c) => (
            <NumeroMandato
              key={c.candidatura.ano}
              rotulo={`Dinheiro arrecadado na campanha de ${c.candidatura.ano}`}
              valor={formatarReaisCompacto(c.receitas_total)}
            >
              <p className="text-sm text-muted-foreground">
                Gasto declarado: {formatarReaisCompacto(c.despesas_total)}
              </p>
            </NumeroMandato>
          ))}
          {(bens.length > 0 || campanhas.length > 0) && (
            <Pergunta
              leve
              id="entender-bens"
              pergunta="De onde vêm os bens e o dinheiro da campanha?"
              resposta="Do que a pessoa declarou ao TSE ao se candidatar"
            >
              <p>
                Os bens são os que a própria pessoa declarou ao registrar a candidatura, com o valor que ela informou. As
                receitas e despesas vêm da prestação de contas da campanha. O TSE não confere o valor de mercado dos bens.
              </p>
              <FonteRodape fonte={e.fonte_nome} url={e.fonte_url} atualizadoEm={e.atualizado_em} />
            </Pergunta>
          )}
        </PerguntaMandato>

        <PerguntaMandato
          id="ficha"
          tema="eleicoes"
          pergunta="Quem é?"
          resposta={
            e.votos != null
              ? `Recebeu ${formatarNumero(e.votos, "inteiro")} votos em ${e.ano_eleicao}`
              : "Eleições e trajetória"
          }
          media={
            disputadas > 0 ? `${disputadas} ${disputadas === 1 ? "eleição disputada" : "eleições disputadas"}` : undefined
          }
          secoes={secoes("ficha")}
        />

        <PerguntaPunicoes sancoes={sancoes} secoes={secoes("justica")} comExplicacao={temPessoa} />
      </section>
    </NovidadesProvider>
  );
}
