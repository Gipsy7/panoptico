// Auditoria de texto (docs/AUDITORIA_INTERFACE.md): abre as páginas no Chromium do Playwright, em
// 390 px, e mede palavras (na página e na primeira tela), seções h2, altura em telas, textos com
// menos de 13 px e termos técnicos que aparecem sem nenhuma explicação (<TermoOficial> ou "i").
// Com o site e a API no ar:  node scripts/auditoria-texto.mjs [http://localhost:3000]
// Os ids das páginas de exemplo são do banco local; troque se não existirem no seu.
import { chromium } from "@playwright/test";

const BASE = process.argv[2] ?? "http://localhost:3000";
const PAGINAS = [
  "/", "/representantes?cep=01310-100", "/parlamentar/1", "/parlamentar/518",
  "/deputado-estadual/905", "/vereador/2027", "/eleito/182706", "/cidade/3550308",
  "/estado/SP", "/votacao/camara/2236186-60", "/projeto/camara/2236186",
  "/partidos", "/parlamentares", "/segundo-turno", "/projetos",
];
const JARGAO = {
  "CEAP": "\\bCEAPS?\\b", "cota parlamentar": "cota parlamentar", "orientação": "\\borienta(ção|ções|ou|dos?)\\b",
  "votação nominal": "votaç(ão|ões) nomina", "obstrução": "obstruç", "quórum": "qu[oó]rum", "empenho": "\\bempenh",
  "liquidado": "liquidad", "restos a pagar": "restos a pagar", "PEC": "\\bPECs?\\b", "PLP": "\\bPLPs?\\b",
  "PDL": "\\bPDLs?\\b", "MP": "\\bMPs?\\b", "emenda de relator": "emendas? de relator", "transf. especial": "transfer[eê]ncias? especia",
  "FPM": "\\bFPM\\b", "FPE": "\\bFPE\\b", "Fundeb": "\\bFundeb\\b", "LOA": "\\bLOA\\b", "LDO": "\\bLDO\\b",
  "TCU": "\\bTCU\\b", "TCE": "\\bTCEs?\\b", "CGU": "\\bCGU\\b", "PNCP": "\\bPNCP\\b", "suplente": "\\bsuplent",
  "legislatura": "legislatura", "relator": "\\brelator", "parecer": "\\bparecer", "subsídio": "subs[ií]dio",
  "dispensa": "dispensa de licita", "inexigibilidade": "inexigib", "CNPJ": "\\bCNPJ\\b", "Ideb": "\\bIDEB\\b",
  "plenário": "\\bplen[aá]rio", "bancada": "\\bbancada", "ementa": "\\bementa", "tramitação": "\\btramita",
  "veto/sanção": "\\b(sancionad|vetad|veto)\\b", "fundo partidário": "fundo partid", "fundo eleitoral": "fundo eleitoral|FEFC",
  "federação": "\\bfederaç", "coligação": "\\bcoligaç", "abstenção": "\\babsten", "nota técnica": "\\bnota técnica",
};
const SIGLAS = /\b[A-Z]{3,6}\b/g;

const b = await chromium.launch();
const pg = await b.newPage({ viewport: { width: 390, height: 800 } });
for (const c of PAGINAS) {
  try {
    await pg.goto(BASE + c, { waitUntil: "networkidle", timeout: 60000 });
    const r = await pg.evaluate(() => {
      const main = document.querySelector("main") ?? document.body;
      const clone = main.cloneNode(true);
      const termos = [...clone.querySelectorAll(".termo-oficial, .explicacao-i")].map((e) => e.textContent).join(" ");
      clone.querySelectorAll(".termo-oficial, .explicacao-i").forEach((e) => e.remove());
      const visivel = main.innerText;
      const primeiraTela = [...main.querySelectorAll("*")]
        .filter((e) => e.children.length === 0 && e.getBoundingClientRect().top < 800 && e.getBoundingClientRect().bottom > 0)
        .map((e) => e.textContent).join(" ");
      return {
        livre: clone.innerText ?? clone.textContent,
        termos,
        palavras: (visivel.match(/[\p{L}\p{N}]+/gu) ?? []).length,
        palavrasTela1: (primeiraTela.match(/[\p{L}\p{N}]+/gu) ?? []).length,
        h2: main.querySelectorAll("h2").length,
        altura: Math.round(document.documentElement.scrollHeight / 800),
        pequenos: [...main.querySelectorAll("*")].filter((e) => {
          if (!e.childNodes.length || ![...e.childNodes].some((n) => n.nodeType === 3 && n.textContent.trim())) return false;
          const s = getComputedStyle(e); return parseFloat(s.fontSize) < 13 && s.visibility !== "hidden" && e.offsetParent;
        }).length,
      };
    });
    const sem = [];
    for (const [nome, rx] of Object.entries(JARGAO)) {
      const n = (r.livre.match(new RegExp(rx, "giu")) ?? []).length;
      const ex = (r.termos.match(new RegExp(rx, "giu")) ?? []).length;
      if (n && !ex) sem.push(`${nome}×${n}`);
    }
    const siglas = {};
    for (const s of r.livre.match(SIGLAS) ?? []) siglas[s] = (siglas[s] ?? 0) + 1;
    const topSiglas = Object.entries(siglas).sort((a, z) => z[1] - a[1]).slice(0, 12).map(([s, n]) => `${s}×${n}`);
    console.log(`${c}\n  palavras=${r.palavras} na 1ª tela=${r.palavrasTela1} h2=${r.h2} telas de altura=${r.altura} textos<13px=${r.pequenos}\n  jargão sem explicação: ${sem.join(", ") || "-"}\n  siglas: ${topSiglas.join(" ")}`);
  } catch (e) {
    console.log(c, "ERRO", e.message.split("\n")[0]);
  }
}
await b.close();
