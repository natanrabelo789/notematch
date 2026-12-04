import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Dicionário de Termos | NoteMatch",
  description:
    "Explicações simples e sem jargão técnico sobre termos de notebooks como jogos AAA, RAM, SSD, placa de vídeo, Hz e FPS.",
};

interface GlossaryTerm {
  term: string;
  category: string;
  simpleSummary: string;
  example: string;
}

const TERMS: GlossaryTerm[] = [
  {
    term: "Jogos AAA",
    category: "Jogos",
    simpleSummary:
      "São os jogos mais pesados e caros da indústria, feitos por grandes estúdios (como GTA, Cyberpunk 2077, Red Dead Redemption 2 e Call of Duty). Eles têm gráficos muito realistas e exigem um notebook com placa de vídeo dedicada para rodar bem.",
    example:
      "Se você só joga LoL, Valorant ou The Sims, não precisa de um notebook feito para jogos AAA.",
  },
  {
    term: "Placa de vídeo (GPU) dedicada vs. integrada",
    category: "Desempenho gráfico",
    simpleSummary:
      "A placa de vídeo é a peça responsável por desenhar tudo o que aparece na tela. A integrada vem junto com o processador e dá conta de vídeos, estudos e jogos leves. A dedicada (como NVIDIA RTX) é uma peça extra e potente, necessária para jogos pesados, edição de vídeo e 3D.",
    example:
      "Para trabalho de escritório e faculdade, a integrada basta. Para jogos AAA ou AutoCAD, prefira dedicada.",
  },
  {
    term: "Memória RAM (8GB, 16GB, 32GB)",
    category: "Velocidade",
    simpleSummary:
      "Pense na RAM como o tamanho da sua mesa de trabalho: quanto maior, mais programas e abas do navegador você consegue deixar abertos ao mesmo tempo sem o notebook engasgar.",
    example:
      "16GB é o ponto ideal hoje para estudar e trabalhar sem travamentos. 32GB ajuda quem usa programas pesados ou muitas abas e ferramentas juntas.",
  },
  {
    term: "SSD (Armazenamento)",
    category: "Armazenamento",
    simpleSummary:
      "É onde ficam guardados seus arquivos, fotos e programas. O SSD é muito mais rápido que o antigo HD: faz o notebook ligar em poucos segundos e abrir aplicativos quase na hora.",
    example:
      "512GB atende a maioria das pessoas. Quem guarda muitos vídeos, fotos ou jogos grandes se beneficia de 1TB.",
  },
  {
    term: "Processador (CPU)",
    category: "Velocidade",
    simpleSummary:
      "É o 'cérebro' do notebook, responsável por fazer as contas e executar os comandos. Modelos como Intel Core i5/i7, AMD Ryzen 5/7 ou Apple M4 indicam níveis diferentes de força.",
    example:
      "Para uso diário, um Core i5 ou Ryzen 5 moderno já é bem rápido. Para tarefas pesadas, Core i7, Ryzen 7 ou Apple M4 entregam mais fôlego.",
  },
  {
    term: "Taxa de atualização (Hz — 60Hz, 144Hz)",
    category: "Tela",
    simpleSummary:
      "Indica quantas vezes a imagem da tela se atualiza por segundo. Quanto maior o número (em Hz), mais suave e fluida fica a movimentação na tela.",
    example:
      "60Hz é o padrão normal para trabalhar e assistir a filmes. 144Hz ou 165Hz faz diferença real em jogos rápidos de tiro ou corrida.",
  },
  {
    term: "FPS (Quadros por segundo)",
    category: "Jogos",
    simpleSummary:
      "Mede quantas imagens por segundo o notebook consegue gerar em um jogo. Quanto maior o FPS, mais liso e sem 'engasgos' o jogo parece.",
    example:
      "60 FPS já é bem fluido para a maioria dos jogos; acima de 120 FPS deixa jogos competitivos ainda mais responsivos.",
  },
  {
    term: "Resolução da tela (Full HD, 2.8K, 4K, OLED)",
    category: "Tela",
    simpleSummary:
      "Resolução é a nitidez da imagem. Full HD já é bem nítida para a maioria das telas de notebook. Telas 2.8K, 4K e OLED oferecem ainda mais detalhe e cores muito mais vivas.",
    example:
      "Full HD é ótimo para o dia a dia. OLED e 4K brilham para quem trabalha com design, fotografia ou edição de vídeo.",
  },
  {
    term: "Ultrafino",
    category: "Portabilidade",
    simpleSummary:
      "São notebooks bem leves e finos, pensados para caber fácil na mochila e durar bastante tempo longe da tomada.",
    example:
      "Ideal para quem leva o notebook todo dia para a faculdade, café ou escritório.",
  },
  {
    term: "Workstation / Certificação ISV",
    category: "Uso profissional",
    simpleSummary:
      "Workstation é um notebook reforçado para trabalho técnico pesado. Certificação ISV significa que o aparelho foi testado e aprovado pelos fabricantes de programas profissionais.",
    example:
      "Muito usado por engenheiros e arquitetos que rodam AutoCAD, SolidWorks ou simulações complexas.",
  },
];

export default function DicionarioPage() {
  return (
    <main>
      <section className="hero">
        <div className="container">
          <p style={{ marginBottom: "16px" }}>
            <Link
              href="/"
              style={{
                color: "var(--color-text-secondary)",
                textDecoration: "none",
                fontSize: ".95rem",
              }}
            >
              &larr; Voltar para o NoteMatch
            </Link>
          </p>

          <h1>Dicionário de Termos</h1>
          <p
            style={{
              fontSize: "1.05rem",
              color: "var(--color-text-secondary)",
              maxWidth: "70ch",
              margin: "0 0 var(--space-32)",
            }}
          >
            Guia simples e direto para entender o que significam as palavras
            técnicas que aparecem na hora de escolher um notebook — sem precisar
            ser especialista.
          </p>

          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(280px, 1fr))",
              gap: "20px",
            }}
          >
            {TERMS.map((item) => (
              <article
                key={item.term}
                style={{
                  background: "var(--color-surface)",
                  borderRadius: "12px",
                  padding: "24px",
                  border: "1px solid var(--color-border, rgba(0, 0, 0, 0.08))",
                }}
              >
                <span
                  style={{
                    display: "inline-block",
                    fontSize: ".75rem",
                    fontWeight: 600,
                    textTransform: "uppercase",
                    letterSpacing: "0.04em",
                    color: "var(--color-text-secondary)",
                    marginBottom: "8px",
                  }}
                >
                  {item.category}
                </span>
                <h2 style={{ fontSize: "1.15rem", margin: "0 0 10px" }}>
                  {item.term}
                </h2>
                <p style={{ margin: "0 0 12px", lineHeight: 1.6 }}>
                  {item.simpleSummary}
                </p>
                <p
                  style={{
                    margin: 0,
                    fontSize: ".9rem",
                    color: "var(--color-text-secondary)",
                    lineHeight: 1.5,
                  }}
                >
                  <strong>Na prática:</strong> {item.example}
                </p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </main>
  );
}
