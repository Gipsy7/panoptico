import Link from "next/link";
import { Suspense } from "react";

import { AvisoSegundoTurno } from "@/components/aviso-segundo-turno";
import { BuscaGeral } from "@/components/busca-geral";
import { CepForm } from "@/components/cep-form";
import { CuriosidadesCidade } from "@/components/curiosidades-cidade";
import { ExemploRegional } from "@/components/exemplo-regional";
import { LocalizacaoProvider } from "@/components/localizacao-home";
import { FonteRodape } from "@/components/fonte-rodape";
import { MENSAGEM_CARREGANDO, reais, textoSemDado } from "@/components/dinheiro-federal/formatos";
import { MapaHome } from "@/components/home-mapa/mapa-home";
import { PerguntasHome } from "@/components/perguntas-home";
import { PanopticoDesenho } from "@/components/panoptico-desenho";
import { JsonLd } from "@/components/json-ld";
import { IndicadorRolagem } from "@/components/revelar";
import { getDinheiroFederal, getIndicadoresUfs, getObrasEstados } from "@/lib/api";
import { paradasACada100 } from "@/lib/obras";
import { SITE_URL } from "@/lib/site";
import { VideoProjeto } from "@/components/video-projeto";

const REPOSITORIO = "https://github.com/Gipsy7/panoptico";

// Dados estruturados do site: quem publica, o que é e sob que licença os dados abertos são reutilizáveis.
const JSON_LD_SITE = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": `${SITE_URL}/#organizacao`,
      name: "Panóptico",
      url: SITE_URL,
      sameAs: [REPOSITORIO],
    },
    {
      "@type": "WebSite",
      "@id": `${SITE_URL}/#site`,
      url: SITE_URL,
      name: "Panóptico: quem te representa, às claras",
      inLanguage: "pt-BR",
      publisher: { "@id": `${SITE_URL}/#organizacao` },
    },
    {
      "@type": "Dataset",
      name: "Representantes políticos do Brasil: mandato, gastos, votos e patrimônio",
      description:
        "Dados oficiais (Câmara, Senado, TSE, Tesouro e outros) sobre quem representa cada cidadão, do presidente ao vereador, com fonte e data.",
      url: SITE_URL,
      inLanguage: "pt-BR",
      license: "https://creativecommons.org/licenses/by/4.0/",
      isAccessibleForFree: true,
      creator: { "@id": `${SITE_URL}/#organizacao` },
      isBasedOn: REPOSITORIO,
    },
  ],
};

export default function Home() {
  return (
    <div data-largura="larga" className="flex flex-col gap-[var(--esp-16)]">
      <JsonLd dados={JSON_LD_SITE} />
      <LocalizacaoProvider>
      {/* O primeiro bloco ocupa a tela (100svh menos cabeçalho e margem); o resto vem ao rolar. No
          celular é a coluna da esquerda que ocupa a tela, para o exemplo de comparação ficar abaixo. */}
      <section className="relative grid grid-cols-1 items-start gap-12 pt-2 md:min-h-[calc(100svh-5.5rem)] md:grid-cols-[minmax(0,1fr)_minmax(0,25rem)] md:items-center md:gap-16 md:pt-0 md:pb-14">
        <div className="flex min-h-[calc(100svh-6rem)] flex-col gap-6 md:min-h-0">
          <h1 className="text-[2rem] leading-[1.1] text-balance sm:text-5xl lg:text-6xl">
            Quem te representa, <span className="text-bronze-texto italic">às claras</span>
          </h1>
          <p className="max-w-lg text-lg leading-relaxed text-pretty text-muted-foreground">
            Dados oficiais, do presidente ao vereador.
          </p>
          <div id="cep" className="max-w-md scroll-mt-24 border-t border-foreground pt-6">
            <CepForm />
          </div>
          <PerguntasHome />
          <div className="revelar-item empty:hidden">
            <CuriosidadesCidade />
          </div>
          <Suspense fallback={null}>
            <div className="revelar-item max-w-md empty:hidden">
              <AvisoSegundoTurno href="/segundo-turno" />
            </div>
          </Suspense>
          <IndicadorRolagem className="mt-auto flex md:hidden" />
        </div>

        <ExemploRegional />
        <IndicadorRolagem className="absolute inset-x-0 bottom-2 hidden md:flex" />
      </section>
      </LocalizacaoProvider>

      <section aria-labelledby="video-titulo" className="revelar grid grid-cols-1 items-center gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-16">
        <div className="revelar-item flex flex-col gap-3">
          <p className="sobretitulo">Em 1 minuto</p>
          <h2 id="video-titulo" className="text-3xl leading-tight text-balance sm:text-4xl">
            O que é o Panóptico?
          </h2>
          <p className="max-w-lg text-muted-foreground">
            A ideia do projeto num vídeo curto, com legendas.
          </p>
        </div>
        <div className="revelar-item">
          <VideoProjeto />
        </div>
      </section>

      <section aria-labelledby="busca-titulo" className="grid grid-cols-1 items-start gap-6 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)] md:gap-16">
        <div className="revelar-item flex flex-col gap-3">
          <p className="sobretitulo">Busca</p>
          <h2 id="busca-titulo" className="text-3xl leading-tight text-balance sm:text-4xl">
            Procure pelo nome
          </h2>
        </div>
        <div className="revelar-item">
          <BuscaGeral rotulo="Parlamentar, governador, prefeito ou vereador" />
        </div>
      </section>

      <Suspense fallback={<div className="min-h-96" aria-hidden />}>
        <DinheiroFederalHome />
      </Suspense>

      <PorQuePanoptico />
    </div>
  );
}

async function DinheiroFederalHome() {
  const [r, obrasR, indR] = await Promise.all([getDinheiroFederal(), getObrasEstados(), getIndicadoresUfs()]);
  // Camada "Obras" do mapa: paradas a cada 100 começadas e não terminadas (Obrasgov.br).
  const obrasPorUf = new Map(
    obrasR.ok ? obrasR.dados.ufs.map((u) => [u.uf, paradasACada100(u.por_situacao)] as const) : [],
  );
  if (!r.ok) return null;
  if (r.dados.sem_dados) {
    return (
      <section aria-labelledby="impostos-titulo" className="revelar flex flex-col gap-3">
        <p className="sobretitulo">Mapa</p>
        <h2 id="impostos-titulo" className="text-3xl leading-tight text-balance sm:text-4xl">
          Quanto a União arrecada e repassa em cada estado
        </h2>
        <p className="text-muted-foreground">{MENSAGEM_CARREGANDO}</p>
        <div>
          <Link href="/impostos-e-repasses" className="botao-linha">
            Ir para a página de impostos e repasses
          </Link>
        </div>
      </section>
    );
  }
  const { brasil, ufs, ano, avisos, fontes } = r.dados;
  const dataFonte = fontes.map((f) => f.atualizado_em).filter((d): d is string => Boolean(d)).sort()[0] ?? null;
  return (
    <section aria-labelledby="impostos-titulo" className="revelar grid grid-cols-1 items-start gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] md:gap-16">
      <div className="flex flex-col gap-4">
        <div className="revelar-item flex flex-col gap-3">
          <p className="sobretitulo">Mapa dos estados</p>
          <h2 id="impostos-titulo" className="text-3xl leading-tight text-balance sm:text-4xl">
            Explore o Brasil, estado por estado
          </h2>
        </div>
        <p className="revelar-item text-muted-foreground">
          Escolha um símbolo para mudar o que o mapa mostra. Toque num estado para abrir o Mapa completo, com as
          cidades e quem as representa.
        </p>
        <details className="revelar-item border-t border-border pt-3">
          <summary className="cursor-pointer text-sm font-semibold">Impostos e repasses da União em {ano}</summary>
          <div className="mt-3 flex flex-col gap-4">
            <dl className="grid grid-cols-2 gap-4">
              <div>
                <dt className="text-sm text-muted-foreground">Arrecadado no país</dt>
                <dd className="numero text-2xl">{reais(brasil.arrecadacao)}</dd>
              </div>
              <div>
                <dt className="text-sm text-muted-foreground">Repassado a estados e cidades</dt>
                <dd className="numero text-2xl">{reais(brasil.repasse)}</dd>
              </div>
            </dl>
            {textoSemDado(brasil, ano) && <p className="text-sm text-muted-foreground">{textoSemDado(brasil, ano)}</p>}
            {avisos.map((a) => (
              <p key={a} className="text-sm text-muted-foreground">
                {a}
              </p>
            ))}
            <div>
              <Link href="/impostos-e-repasses" className="botao-linha">
                Ver o mapa completo, com as 5.570 cidades
              </Link>
            </div>
            <FonteRodape fonte={fontes[0]?.nome ?? "Tesouro Nacional e Receita Federal"} url={fontes[0]?.url} atualizadoEm={dataFonte} />
          </div>
        </details>
      </div>
      <div className="revelar-item">
      <MapaHome
        ufs={ufs.map((u) => ({
          uf: u.uf,
          nome: u.nome,
          arrecadacao: u.arrecadacao,
          repasse: u.repasse,
          obrasParadas: obrasPorUf.get(u.uf) ?? null,
        }))}
        fonteObras={obrasR.ok && obrasPorUf.size > 0 ? obrasR.dados.fonte_nome : null}
        indicadores={indR.ok ? indR.dados : null}
        anoDinheiro={ano}
        fonteDinheiro={fontes[0]?.nome ?? "Tesouro Nacional e Receita Federal"}
      />
      </div>
    </section>
  );
}

function PorQuePanoptico() {
  return (
    <section aria-labelledby="porque-titulo" className="revelar grid grid-cols-1 items-center gap-8 md:grid-cols-[minmax(0,1fr)_minmax(0,18rem)] md:gap-16">
      <div className="revelar-item flex flex-col gap-3">
        <p className="sobretitulo">A ideia</p>
        <h2 id="porque-titulo" className="text-4xl leading-tight text-balance">
          Por que &ldquo;Panóptico&rdquo;?
        </h2>
        <p className="max-w-lg text-muted-foreground">
          Uma prisão imaginada em 1791 para vigiar todos, usada aqui ao contrário: quem está sob o
          olhar de todos é quem exerce o mandato.
        </p>
        <div>
          <Link href="/o-panoptico" className="botao-linha">
            Entenda a ideia →
          </Link>
        </div>
      </div>
      <PanopticoDesenho estado={4} idBase="home" className="revelar-item mx-auto h-auto w-full max-w-64 md:order-last" />
    </section>
  );
}
