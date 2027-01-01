import { LinhaPessoa, type PessoaLinha } from "@/components/linha-pessoa";
import { AoAbrir } from "@/components/painel/ao-abrir";

/** Lista de pessoas com fios; com `limite`, o restante fica em "Ver todos" e só é montado ao abrir. */
export function ListaPessoas({ pessoas, limite }: { pessoas: PessoaLinha[]; limite?: number }) {
  const corte = limite && pessoas.length > limite + 1 ? limite : pessoas.length;
  const resto = pessoas.slice(corte);
  return (
    <div className="flex flex-col gap-3">
      <ul className="grid border-t border-border sm:grid-cols-2 sm:gap-x-10">
        {pessoas.slice(0, corte).map((p) => (
          <LinhaPessoa key={p.id} p={p} />
        ))}
      </ul>
      {resto.length > 0 && (
        <AoAbrir
          resumo={`Ver todos os ${pessoas.length.toLocaleString("pt-BR")} (mais ${resto.length})`}
          lista={{ tipo: "pessoas", itens: resto }}
        />
      )}
    </div>
  );
}
