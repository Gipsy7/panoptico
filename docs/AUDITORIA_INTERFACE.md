# Auditoria de interface (dezembro de 2026)

Ponto de partida: a avaliação do OBVC 2026 (2º lugar, categoria ampla). Os avaliadores deram exemplos ("Votou nas votações", mouse sem a mãozinha, "Votou como o Governo orientou: o que significa?", texto pequeno e cinza, telas poluídas, primeira tela que não diz para que serve o site). Este documento mapeia **todos** os casos do mesmo tipo, não só os exemplos, e diz o que já foi corrigido e o que depende de desenho.

## Como medir de novo

Com API e site no ar (skill `rodar-e-verificar`):

```bash
cd frontend && node scripts/auditoria-texto.mjs            # usa http://localhost:3000
```

O script abre 15 páginas no Chromium a 390 px e mede: palavras na página e na primeira tela, seções `h2`, altura em telas, textos com menos de 13 px e termos técnicos que aparecem **sem nenhuma** explicação (nem `<TermoOficial>` nem "i"). A lista de termos fica no próprio script. Os ids de exemplo são do banco local.

Verificações no código, sem o site no ar:

```bash
grep -rn ' title=[{"]' app components --include=*.tsx      # dica que só aparece com o mouse
grep -rn "text-\[0\.[0-7]" app components --include=*.tsx   # tamanho fixo abaixo de 13 px
grep -rn "<\(div\|span\|li\)[^>]*onClick" app components    # clique em elemento que não é botão
```

## Medição de 31/12/2026 (antes das correções)

| Página | Palavras | Na 1ª tela | Seções h2 | Altura (telas) | Termos sem explicação |
|---|---:|---:|---:|---:|---|
| `/` | 304 | 65 | 4 | 5 | cota parlamentar, orientação, plenário |
| `/representantes?cep=…` | 424 | 71 | 10 | 5 | PNCP, suplente, bancada |
| `/parlamentar/[id]` (deputado) | 511 | 168 | 26 | 5 | 17 termos: empenho, plenário, abstenção, relator, TCU, CGU, obstrução, quórum… |
| `/parlamentar/[id]` (senador) | 508 | 169 | 27 | 5 | 16 termos: empenho, plenário, parecer, suplente, TCU, CGU, PLP, PDL… |
| `/deputado-estadual/[id]` | 368 | 141 | 21 | 4 | relator, TCU, CGU, fundo partidário e eleitoral, federação |
| `/vereador/[id]` | 256 | 144 | 18 | 4 | TCU, CGU, fundos, federação, bancada, legislatura |
| `/eleito/[id]` | 346 | 132 | 15 | 4 | TCU, CGU, PNCP, fundos, suplente |
| `/cidade/[ibge]` | 542 | 107 | 7 | 5 | PNCP (7×), CGU, LDO, TCE, empenho |
| `/votacao/[casa]/[id]` | 787 | 85 | 3 | 8 | orientação, obstrução, plenário, bancada, federação, abstenção |
| `/projeto/[casa]/[id]` | 264 | 81 | 2 | 4 | plenário (34×), parecer, PLP, tramitação |
| `/partidos` | 1.095 | 65 | 4 | 7 | fundo partidário, fundo eleitoral |
| `/projetos` | 2.910 | 98 | 6 | 14 | relator, parecer, plenário, abstenção |

Leitura: o perfil é o caso mais grave. Tem de 15 a 27 seções e de 130 a 170 palavras já na primeira tela do celular, e é a página que o cidadão mais abre. A primeira tela de quase todas as páginas passa de 65 palavras.

## Falhas mapeadas, por tipo

### 1. Termo técnico sem explicação (corrigido em parte)

A regra "linguagem do dia a dia, termo oficial em letra menor" vale nas seções de detalhe, que quase sempre usam `<TermoOficial>`. Ela falha em três lugares:
- **Camada de resumo**: cartões, frases de "Em poucas palavras", perguntas rápidas. O cartão inteiro é um link, então não cabe um botão dentro.
- **Títulos e sobretítulos** das páginas de votação e de projeto.
- **Páginas da cidade**: o PNCP aparecia 7 vezes e nunca era explicado.

Corrigido agora:
- "Plenário" na votação e no projeto.
- "Orientação", "federações" e "bancadas" na votação.
- "Fundo eleitoral" e "fundo partidário" na campanha.
- PNCP: termo novo no dicionário (Lei 14.133/2021, arts. 174 e 176), explicado nos contratos e no rodapé de dinheiro da cidade.
- "Bancada da Assembleia" e "Bancada da câmara da cidade" viraram "Deputados estaduais por partido" e "Vereadores por partido".

Falta:
- Abstenção e tramitação ainda não estão no dicionário. Precisam da fonte no Regimento, conferida antes de escrever.
- Na camada de resumo, a troca é por palavra do dia a dia. Por exemplo, "Registros na CGU e no TCU" viraria "Punições registradas por órgãos de controle", com a sigla no detalhe. Isso entra no redesenho do perfil (item 6).

### 2. Métrica sem definição à vista (corrigido)

A comparação mostrava "Votou como o Governo orientou" sem dizer o que conta, embora a API já mandasse a `definicao` de cada critério. Agora toda linha da comparação tem o "i" (`<ExplicacaoI>`). Na seção de votos do perfil, "orientou" abre o dicionário.

### 3. Informação que só aparece ao passar o mouse (corrigido)

Eram 11 atributos `title`. Dois escondiam informação que não estava em outro lugar:
- O nome da comissão aparecia só como sigla ("CCJC · 3"). Agora aparece o nome, com a sigla entre parênteses.
- O percentual de cada categoria de gasto. Agora fica ao lado do valor.

O `title` redundante dos temas saiu. Os demais repetem um texto visível ou ficam em SVG e botões com nome acessível.

### 4. Texto pequeno e cinza (corrigido)

- `text-xs` passou de 12 para 13 px em todo o site. Eram 110 usos, 86 deles cinza.
- O cinza do tema escuro foi de 6,4:1 para 7,8:1 de contraste.
- Os 5 tamanhos fixos de texto abaixo de 12 px (0,65 a 0,7 rem) subiram para 12 a 13 px.
- Ficaram de fora os rótulos decorativos em SVG ("TOQUE", nos prédios) e o painel interno de acessos.

### 5. Mouse sem a mãozinha (corrigido)

O Tailwind v4 tira a mãozinha dos botões. Agora uma regra geral na camada base cobre botões, `summary`, `select`, `label[for]`, abas e caixas de marcar. A busca por `onClick` em `div` e `span` só achou véus de gaveta (`aria-hidden`), que estão corretos.

### 6. Muito texto e informação repetida por tela (depende de desenho)

Achados nos prints de 390 px:
- **Perfil**: "Em poucas palavras" mostra quatro números que reaparecem nos seis cartões logo abaixo. A mesma informação aparece duas vezes na primeira tela.
- **Perfil, topo**: um parágrafo miúdo de procedência ("conferidos com a fonte oficial… em 06/10/2026 · último registro oficial…"), a frase "Guardado só neste aparelho…" sem contexto e o bloco "Este perfil tem 7 de 7 dados". São três textos de apoio antes do conteúdo.
- **Perfil, meio**: cinco atalhos "Ligado a", quatro perguntas e depois nove seções. Tudo tem o mesmo peso visual.
- **Representantes**: a legenda "Ver: — Elege -- Fiscaliza ··· Julga -·- Sanciona" é críptica. O cartão do prédio junta cargo, ocupante, aviso de posse, pode, não pode e quanto ganha, com citação de lei.
- **Votação** (8 telas de altura) e **Projetos** (14 telas, 2.910 palavras): listas longas sem resumo no alto.

Encaminhamento: são o plano "simplificar sem perder" (resumo, detalhe, tudo) e começam com **3 protótipos** de cada tela, perfil primeiro, antes de qualquer código.

### 7. Primeira tela não diz para que serve (depende de desenho)

Hoje a home abre com "Quem te representa, às claras" e a história da prisão. Falta dizer o que a pessoa ganha (escolher em quem votar, cobrar, ver o dinheiro da cidade) e o contraste factual com os portais oficiais, que é o diferencial que os avaliadores não encontraram. Também começa com 3 protótipos.

### 8. Velocidade da página de representantes (a medir)

Um avaliador notou demora. Feito em 01/01/2027: medido na produção e corrigido em `/representantes` e `/cidade` (ver DECISOES.md). Falta reduzir o HTML das cidades grandes.

## Ordem proposta

1. Feito em 31/12: itens 2 a 5 e parte do 1.
2. Feito em 01/01/2027: home (item 7) e perfil de deputado federal e senador (item 6), escolhidos entre três protótipos (`docs/DECISOES.md`). Falta levar o padrão a vereador, deputado estadual e eleito.
3. Representantes, votação e projetos (item 6).
4. Abstenção e tramitação no dicionário. Medir a velocidade (item 8).
