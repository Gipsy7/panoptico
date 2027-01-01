"use client";

import Link from "next/link";
import { useEffect, useId, useRef, useState } from "react";

import { useAlvoDaPagina, useVersaoAvisos } from "@/components/avisos/alvo-da-pagina";
import { IconeSino } from "@/components/avisos/icone-sino";
import { BotaoAviso } from "@/components/botao-aviso";
import { BotaoAvisoLugar } from "@/components/botao-aviso-lugar";
import { useLugar } from "@/components/lugar-escolhido";
import { AVISOS_LIGADOS } from "@/lib/avisos-config";
import { inscricaoAtual, lerPermissao, lerSuporte } from "@/lib/avisos-navegador";

/**
 * O sino do cabeçalho: em qualquer página, abre o que dá para acompanhar (quem é a página, a cidade
 * escolhida, o Brasil) e o caminho para mudar ou desligar. Só abre no toque e nunca pede a permissão
 * sozinho. Cheio quando este aparelho já recebe avisos.
 */
export function SinoCabecalho() {
  const [visivel, setVisivel] = useState(false);
  const [ligado, setLigado] = useState(false);
  const [aberto, setAberto] = useState(false);
  const dialogo = useRef<HTMLDialogElement>(null);
  const idTitulo = useId();
  const versao = useVersaoAvisos();
  const pagina = useAlvoDaPagina();
  const lugar = useLugar();

  useEffect(() => {
    if (!AVISOS_LIGADOS) return;
    let vivo = true;
    (async () => {
      const s = lerSuporte();
      const sub = s === "suportado" && lerPermissao() === "granted" ? await inscricaoAtual() : null;
      if (!vivo) return;
      setVisivel(s !== "sem-suporte");
      setLigado(Boolean(sub));
    })();
    return () => {
      vivo = false;
    };
  }, [versao]);

  useEffect(() => {
    if (aberto) dialogo.current?.showModal();
  }, [aberto]);

  if (!AVISOS_LIGADOS) return null;
  // Reserva o lugar até a leitura do navegador, para o cabeçalho não pular.
  if (!visivel) return <span aria-hidden className="block size-10 shrink-0" />;

  const fechar = () => dialogo.current?.close();
  const mostraCidade = lugar && !(pagina?.forma === "lugar" && pagina.ibge === lugar.ibge);
  const mostraBrasil = !(pagina?.forma === "lugar" && !pagina.uf);

  return (
    <>
      <button
        type="button"
        onClick={() => setAberto(true)}
        aria-haspopup="dialog"
        aria-label={ligado ? "Avisos no celular: ligados neste aparelho" : "Receber avisos no celular"}
        className="flex size-10 shrink-0 cursor-pointer items-center justify-center rounded-[var(--raio)] border border-border hover:border-foreground/40 focus-visible:outline-2 focus-visible:outline-bronze"
      >
        <IconeSino cheio={ligado} />
      </button>
      {aberto && (
        // eslint-disable-next-line jsx-a11y/click-events-have-key-events, jsx-a11y/no-noninteractive-element-interactions -- toque no véu; no teclado, Esc e o botão Fechar
        <dialog
          ref={dialogo}
          aria-labelledby={idTitulo}
          onClose={() => setAberto(false)}
          onClick={(e) => {
            if (e.target === e.currentTarget) fechar();
          }}
          className="m-0 mt-auto max-h-[88dvh] w-full max-w-none overflow-y-auto border-t-4 border-bronze bg-background p-0 whitespace-normal text-foreground backdrop:bg-black/60 sm:m-auto sm:max-w-lg sm:border"
        >
          <div className="flex flex-col gap-5 p-4 pb-8 sm:p-6">
            <div className="flex items-start justify-between gap-4">
              <h2 id={idTitulo} className="text-2xl leading-tight">
                Receber avisos no celular
              </h2>
              <button type="button" onClick={fechar} className="botao-linha shrink-0">
                Fechar
              </button>
            </div>
            <p>
              Escolha o que acompanhar. O celular avisa quando sair dado novo, no máximo uma vez por dia. Sem cadastro,
              e-mail ou telefone.
            </p>
            {pagina?.forma === "pessoa-ou-projeto" && (
              <Item titulo={pagina.destino}>
                <BotaoAviso {...pagina} noSino />
              </Item>
            )}
            {pagina?.forma === "lugar" && (
              <Item titulo={pagina.nome}>
                <BotaoAvisoLugar uf={pagina.uf} ibge={pagina.ibge} nome={pagina.nome} noSino />
              </Item>
            )}
            {mostraCidade && (
              <Item titulo="A sua cidade">
                <BotaoAvisoLugar uf={lugar.uf} ibge={lugar.ibge} nome={lugar.nome} noSino />
              </Item>
            )}
            {!lugar && pagina?.forma !== "lugar" && (
              <Item titulo="A sua cidade">
                <Link href="/#cep" onClick={fechar} className="botao-linha self-start">
                  Escolher a cidade
                </Link>
              </Item>
            )}
            {mostraBrasil && (
              <Item titulo="O país">
                <BotaoAvisoLugar uf={null} nome="Brasil" noSino />
              </Item>
            )}
            <p className="flex flex-wrap gap-x-5 border-t border-border pt-3 text-sm">
              <Link href="/avisos" onClick={fechar} className="alvo-link underline underline-offset-4">
                {ligado ? "Mudar assuntos, frequência ou desligar" : "Meus avisos"}
              </Link>
              <Link href="/privacidade#avisos" onClick={fechar} className="alvo-link underline underline-offset-4">
                O que é guardado
              </Link>
            </p>
          </div>
        </dialog>
      )}
    </>
  );
}

function Item({ titulo, children }: { titulo: string; children: React.ReactNode }) {
  return (
    <div className="flex flex-col gap-2 border-t border-border pt-3">
      <h3 className="font-medium">{titulo}</h3>
      {children}
    </div>
  );
}
