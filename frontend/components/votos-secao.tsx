import Link from "next/link";
import type { ReactNode } from "react";

import { CampoSelect, PilulasAtivas } from "@/components/ui/campos-filtro";
import { PainelFiltros } from "@/components/ui/painel-filtros";
import { TextoLongo } from "@/components/ui/texto-longo";
import { FonteRodape } from "@/components/fonte-rodape";
import { CobrarLinha } from "@/components/perfil/cobrar-linha";
import type { Casa, Placar, Votos } from "@/lib/api";
import { CASA_DA, formatarData } from "@/lib/formato";
import { LinkExterno } from "@/components/link-externo";
import { TermoOficial } from "@/components/termo-oficial";
import { ChaveSoTexto } from "@/components/chave-so-texto";
import { ComoSeparamos } from "@/components/como-separamos-votacoes";
import { PARAM_RECORTE, ROTULO_TIPO, avisoRecorte, rotuloRecorte } from "@/lib/recorte-votacoes";

const PCT = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 1 });

export function VotosSecao({
  dados,
  casa,
  parlamentarId,
}: {
  dados: Votos;
  casa: Casa;
  parlamentarId: number;
}) {
  const paginas = Math.max(1, Math.ceil(dados.total / dados.por_pagina));
  const tipo = dados.tipo ?? "todas";
  // Endereço da seção com a chave no estado `recorte` (padrão: ligada, só sobre o texto).
  const endereco = (extra: Record<string, string>, recorte = tipo) => {
    const params = new URLSearchParams({ ano: String(dados.ano), ...extra });
    if (dados.tema) params.set("tema", dados.tema);
    if (recorte === "todas") params.set(PARAM_RECORTE, "todas");
    return `/parlamentar/${parlamentarId}?${params}#ver-votos`;
  };
  const link = (pagina: number) => endereco({ pagina_votos: String(pagina) });
  const recorte = rotuloRecorte(tipo);

  return (
    <section aria-labelledby="votos-titulo" className="revelar flex flex-col gap-4">
      <div>
        <h2 id="votos-titulo" className="text-2xl">
          Como votou
        </h2>
        <p className="text-sm text-muted-foreground">
          <TermoOficial id="votacao-nominal">Votações nominais</TermoOficial> do Plenário em {dados.ano}
        </p>
      </div>

      {dados.contagem_tipos && (
        <div className="flex flex-col gap-2">
          <ChaveSoTexto ligada={tipo === "merito"} href={endereco({}, tipo === "merito" ? "todas" : "merito")} />
          <p role="status" className="text-sm">
            {avisoRecorte(dados.contagem_tipos, tipo)}
          </p>
        </div>
      )}

      <dl className="grid grid-cols-2 gap-3">
        {dados.governo && (
          <Bloco
            rotulo={
              <>
                Votou como o Governo <TermoOficial id="orientacao">orientou</TermoOficial>
              </>
            }
            placar={dados.governo}
            media={dados.media_governo}
            casa={casa}
            recorte={dados.contagem_tipos ? recorte : undefined}
          />
        )}
        <Bloco
          rotulo="Votou como a maioria do seu partido"
          placar={dados.partido}
          media={dados.media_partido}
          casa={casa}
          recorte={dados.contagem_tipos ? recorte : undefined}
        />
      </dl>
      {dados.contagem_tipos && <ComoSeparamos />}
      <p className="text-sm">
        <a href="#entender-governo" className="alvo-link underline underline-offset-2">
          Como contamos estes votos
        </a>
      </p>

      {dados.temas_disponiveis.length > 0 && (
        <div className="flex flex-col gap-[var(--esp-4)]">
          <PainelFiltros
            key={dados.tema ?? ""}
            action={`/parlamentar/${parlamentarId}`}
            ancora="ver-votos"
            ativos={dados.tema ? 1 : 0}
            limparHref={`/parlamentar/${parlamentarId}?ano=${dados.ano}${tipo === "todas" ? `&${PARAM_RECORTE}=todas` : ""}#ver-votos`}
            ocultos={tipo === "todas" ? { ano: String(dados.ano), [PARAM_RECORTE]: "todas" } : { ano: String(dados.ano) }}
            titulo="Filtrar as votações por tema"
            sempreVisivel
            rotuloAplicar="Filtrar"
          >
            <CampoSelect
              rotulo="Tema da votação"
              name="tema"
              defaultValue={dados.tema ?? ""}
              opcoes={[{ valor: "", rotulo: "Todos os temas" }, ...dados.temas_disponiveis.map((t) => ({ valor: t, rotulo: t }))]}
            />
          </PainelFiltros>
          {dados.tema && (
            <PilulasAtivas
              itens={[
                {
                  rotulo: `Tema: ${dados.tema}`,
                  href: `/parlamentar/${parlamentarId}?ano=${dados.ano}${tipo === "todas" ? `&${PARAM_RECORTE}=todas` : ""}#ver-votos`,
                },
              ]}
            />
          )}
        </div>
      )}

      <div className="flex flex-col gap-1">
        <p className="text-sm font-medium">
          {dados.total} {dados.total === 1 ? "votação" : "votações"}
          {tipo === "merito" && " sobre o texto"}
          {tipo === "procedimento" && " de procedimento"}
          {dados.tema && ` do tema ${dados.tema}`}
        </p>
        <ul className="lista-fios flex flex-col">
          {dados.itens.map((v, i) => (
            <li key={`${v.data}-${i}`} className="flex flex-col gap-2 p-4">
              <div className="flex flex-col gap-0.5">
                <span className="flex flex-wrap items-center gap-2 text-sm text-muted-foreground">
                  {formatarData(v.data)}
                  {v.tipo && (
                    <span className="rounded-sm border border-border px-1.5 text-xs font-medium text-foreground">
                      {ROTULO_TIPO[v.tipo]}
                    </span>
                  )}
                </span>
                {v.proposicao &&
                  (v.id_externo ? (
                    <Link
                      href={`/votacao/${casa}/${encodeURIComponent(v.id_externo)}`}
                      className="font-medium underline underline-offset-2"
                    >
                      {v.proposicao}
                    </Link>
                  ) : v.url ? (
                    <LinkExterno
                      href={v.url}
                      className="font-medium underline underline-offset-2"
                    >
                      {v.proposicao}
                    </LinkExterno>
                  ) : (
                    <span className="font-medium">{v.proposicao}</span>
                  ))}
                {v.proposicao_ementa && <TextoLongo linhas={3}>{v.proposicao_ementa}</TextoLongo>}
                {v.proposicao_id_externo && (
                  <Link
                    href={`/projeto/${casa}/${encodeURIComponent(v.proposicao_id_externo)}`}
                    className="alvo-link text-sm font-medium underline underline-offset-2"
                  >
                    Ver o projeto
                  </Link>
                )}
                {v.temas.length > 0 && (
                  <p className="text-sm text-muted-foreground">{v.temas.join(" · ")}</p>
                )}
              </div>
              <p className="line-clamp-2 text-sm text-muted-foreground">{v.descricao}</p>
              <dl className="grid grid-cols-1 gap-1 text-sm sm:grid-cols-3 sm:gap-2">
                <Voto
                  rotulo={v.voto === "Votação secreta" ? "Voto" : "Votou"}
                  valor={v.voto || "Sem voto registrado"}
                  destaque
                />
                <Voto rotulo="Governo orientou" valor={v.orientacao_governo} />
                <Voto rotulo={`Maioria ${v.partido ?? "do partido"}`} valor={v.maioria_partido} />
              </dl>
            </li>
          ))}
        </ul>
        {paginas > 1 && (
          <nav aria-label="Páginas de votações" className="flex items-center justify-between pt-2 text-sm">
            {dados.pagina > 1 ? (
              <Link href={link(dados.pagina - 1)} className="alvo-link font-medium underline underline-offset-4">
                <span aria-hidden>←</span> Mais recentes
              </Link>
            ) : (
              <span />
            )}
            <span className="text-muted-foreground">
              {dados.pagina} de {paginas}
            </span>
            {dados.pagina < paginas ? (
              <Link href={link(dados.pagina + 1)} className="alvo-link font-medium underline underline-offset-4">
                Mais antigas <span aria-hidden>→</span>
              </Link>
            ) : (
              <span />
            )}
          </nav>
        )}
      </div>

      <CobrarLinha tema="votos" esfera="federal" casa={casa} />
      <FonteRodape fonte={dados.fonte_nome} url={dados.fonte_url} atualizadoEm={dados.atualizado_em} />
    </section>
  );
}

function Bloco({
  rotulo,
  placar,
  media,
  casa,
  recorte,
}: {
  rotulo: ReactNode;
  placar: Placar;
  media: number | null;
  casa: Casa;
  /** Em que votações a conta foi feita (o número e a média seguem o mesmo recorte). */
  recorte?: string;
}) {
  return (
    <div className="figura flex flex-col gap-0.5">
      <dt className="text-sm text-muted-foreground">{rotulo}</dt>
      <dd className="numero text-2xl break-words sm:text-3xl">
        {placar.total ? `${placar.iguais} de ${placar.total}` : "—"}
      </dd>
      {placar.percentual !== null && (
        <dd className="text-sm text-muted-foreground tabular-nums">
          {PCT.format(placar.percentual)}%
          {media !== null && ` · média ${CASA_DA[casa]} ${PCT.format(media)}%`}
        </dd>
      )}
      {recorte && <dd className="text-xs text-muted-foreground">Recorte: {recorte}</dd>}
    </div>
  );
}

function Voto({ rotulo, valor, destaque }: { rotulo: string; valor: string | null; destaque?: boolean }) {
  return (
    <div className={`flex items-baseline justify-between gap-3 px-2 py-1 sm:block ${destaque ? "rounded-md bg-accent" : ""}`}>
      <dt className="min-w-0 text-muted-foreground">{rotulo}</dt>
      <dd className="text-right font-semibold sm:text-left">{valor || "—"}</dd>
    </div>
  );
}
