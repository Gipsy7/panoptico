"use client";

import Link from "next/link";
import { useEffect, useState } from "react";

import { avisosMudaram, useAnunciarAlvo, useVersaoAvisos } from "@/components/avisos/alvo-da-pagina";
import { MolduraConvite, conviteDaPessoa } from "@/components/avisos/convite";
import { IconeSino } from "@/components/avisos/icone-sino";
import {
  type AlvoTipo,
  type EstadoAviso,
  type Suporte,
  TEXTO_O_QUE_AVISA,
  TEXTO_O_QUE_GUARDA,
  acompanhaAlvo,
  estadoInicial,
  instrucaoSemSuporte,
} from "@/lib/avisos";
import { AVISOS_LIGADOS } from "@/lib/avisos-config";
import { ativar, consultarMinhas, inscricaoAtual, lerPermissao, lerSuporte, mudarAlvo } from "@/lib/avisos-navegador";

/**
 * "Avisar sobre novidades de ...": liga os avisos no celular para um parlamentar ou projeto federal.
 * Não renderiza nada no servidor nem sem a chave pública do build (NEXT_PUBLIC_VAPID_PUBLICA): lê as
 * APIs do navegador só depois da hidratação. A permissão só é pedida no clique. Só consulta o servidor
 * se o aparelho já tiver inscrição, para saber se este alvo está ativo.
 */
type Props = {
  alvoTipo: AlvoTipo;
  alvoChave: string | null;
  destino: string;
  /** Com a pergunta e o exemplo do aviso em volta do botão (perfil de parlamentar). */
  convite?: boolean;
  /** Dentro do sino do cabeçalho: sem anunciar a página nem repetir a explicação. */
  noSino?: boolean;
};

export function BotaoAviso({ alvoTipo, alvoChave, destino, convite = false, noSino = false }: Props) {
  const moldura = convite ? conviteDaPessoa(destino) : undefined;
  const versao = useVersaoAvisos();
  useAnunciarAlvo(noSino || !alvoChave ? null : { forma: "pessoa-ou-projeto", alvoTipo, alvoChave, destino });
  const [pronto, setPronto] = useState(false);
  const [suporte, setSuporte] = useState<Suporte>("suportado");
  const [estado, setEstado] = useState<EstadoAviso>("pronto");
  const [mensagem, setMensagem] = useState("");
  const [indisponivel, setIndisponivel] = useState(false);
  const [instrucaoAberta, setInstrucaoAberta] = useState(false);

  useEffect(() => {
    if (!AVISOS_LIGADOS || !alvoChave) return;
    let ativo = true;
    (async () => {
      const s = lerSuporte();
      const permissao = lerPermissao();
      let acompanha = false;
      if (s === "suportado" && permissao === "granted") {
        const sub = await inscricaoAtual();
        if (sub) {
          const minhas = await consultarMinhas(sub);
          if (minhas.ok) acompanha = acompanhaAlvo(minhas.dados, alvoTipo, alvoChave);
          else if (minhas.status === 503) {
            if (ativo) setIndisponivel(true);
          }
        }
      }
      if (!ativo) return;
      setSuporte(s);
      setEstado(estadoInicial(s, permissao, acompanha));
      setPronto(true);
    })();
    return () => {
      ativo = false;
    };
  }, [alvoTipo, alvoChave, versao]);

  if (!AVISOS_LIGADOS || !alvoChave) return null;
  // Reserva a altura do botão até a hidratação, para o conteúdo abaixo não saltar.
  if (!pronto)
    return (
      <MolduraConvite convite={moldura} mostrar>
        <div aria-hidden className="min-h-11" />
      </MolduraConvite>
    );
  if (indisponivel) return null;

  async function alternar() {
    if (!alvoChave) return;
    setMensagem("");
    if (estado === "ativo") {
      setEstado("pedindo");
      const sub = await inscricaoAtual();
      const r = sub ? await mudarAlvo(sub, alvoTipo, alvoChave, "remover") : null;
      if (r?.ok) {
        setEstado("pronto");
        setMensagem(`Avisos desligados para ${destino}.`);
        avisosMudaram();
      } else {
        setEstado("ativo");
        setMensagem(r ? r.mensagem : "Não foi possível desligar agora. Tente de novo.");
      }
      return;
    }
    setEstado("pedindo");
    const r = await ativar(alvoTipo, alvoChave);
    if (r.ok) {
      setEstado("ativo");
      setMensagem(`Avisos ativados para ${destino}.`);
      avisosMudaram();
    } else if (r.motivo === "negado") {
      setEstado("negado");
    } else {
      setEstado("erro");
      setMensagem(r.mensagem);
    }
  }

  if (estado === "sem-suporte" && suporte !== "suportado") {
    return (
      <MolduraConvite convite={moldura} mostrar>
        <div className="flex flex-col gap-2">
          <button
            type="button"
            onClick={() => setInstrucaoAberta((v) => !v)}
            aria-expanded={instrucaoAberta}
            aria-controls="aviso-instrucao"
            aria-label={`Receber avisos sobre novidades de ${destino}`}
            className="botao !h-auto min-h-11 self-start py-2"
          >
            <IconeSino />
            Receber avisos
          </button>
          {instrucaoAberta && (
            <p id="aviso-instrucao" role="status" className="max-w-prose text-sm text-muted-foreground">
              {instrucaoSemSuporte(suporte)}
            </p>
          )}
        </div>
      </MolduraConvite>
    );
  }
  if (estado === "sem-suporte") return null;

  const ocupado = estado === "pedindo";
  const ativoAgora = estado === "ativo";
  // O nome acessível começa pelo texto visível do botão (WCAG 2.5.3).
  const nome = ativoAgora
    ? `Avisos ligados para ${destino}; tocar para parar`
    : `Receber avisos sobre novidades de ${destino}`;

  return (
    <MolduraConvite convite={moldura} mostrar={!ativoAgora}>
      <div className="flex flex-col gap-2">
        {estado !== "negado" && (
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <button
              type="button"
              onClick={alternar}
              disabled={ocupado}
              aria-busy={ocupado}
              aria-label={ocupado ? undefined : nome}
              className={`${
                ativoAgora ? "botao-linha !border-foreground !border-2" : "botao"
              } !h-auto min-h-11 py-2 disabled:opacity-60`}
            >
              <IconeSino cheio={ativoAgora} />
              {ocupado ? "Aguarde…" : ativoAgora ? "Avisos ligados" : "Receber avisos"}
            </button>
          </div>
        )}
        <p role="status" className={mensagem ? "text-sm font-medium" : "sr-only"}>
          {mensagem}
        </p>
        {estado === "negado" && (
          <p className="max-w-prose text-sm text-muted-foreground">
            O navegador está bloqueando os avisos deste site. Para ativar, libere as notificações do Panóptico nas configurações do
            navegador e volte a esta página.
          </p>
        )}
        {ativoAgora ? (
          <p className="max-w-prose text-sm text-muted-foreground">
            <Link href="/avisos" className="underline underline-offset-4">
              Ver o que este aparelho acompanha
            </Link>
            .
          </p>
        ) : (
          estado !== "negado" &&
          !noSino && (
            <details className="max-w-prose text-sm text-muted-foreground">
              <summary className="alvo-44 inline-flex cursor-pointer items-center underline underline-offset-4">O que é isto?</summary>
              <p className="pb-2">
                {TEXTO_O_QUE_AVISA} {TEXTO_O_QUE_GUARDA}{" "}
                <Link href="/privacidade#avisos" className="underline underline-offset-4">
                  Ler a página de privacidade
                </Link>
                .
              </p>
            </details>
          )
        )}
      </div>
    </MolduraConvite>
  );
}
