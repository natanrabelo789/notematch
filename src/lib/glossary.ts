export interface GlossaryTerm {
  term: string;
  keywords: string[];
  category: string;
  simpleSummary: string;
  example: string;
}

export const GLOSSARY_TERMS: GlossaryTerm[] = [
  {
    term: "Jogos AAA",
    keywords: ["jogos AAA", "jogo AAA", "AAA"],
    category: "Jogos",
    simpleSummary:
      "São os jogos mais pesados e caros da indústria, feitos por grandes estúdios (como GTA, Cyberpunk 2077, Red Dead Redemption 2 e Call of Duty). Eles têm gráficos muito realistas e exigem um notebook com placa de vídeo dedicada para rodar bem.",
    example:
      "Se você só joga LoL, Valorant ou The Sims, não precisa de um notebook feito para jogos AAA.",
  },
  {
    term: "Placa de vídeo (GPU) dedicada vs. integrada",
    keywords: ["GPU dedicada", "placa de vídeo dedicada", "GPU integrada", "GPU"],
    category: "Desempenho gráfico",
    simpleSummary:
      "A placa de vídeo é a peça responsável por desenhar tudo o que aparece na tela. A integrada vem junto com o processador e dá conta de vídeos, estudos e jogos leves. A dedicada (como NVIDIA RTX) é uma peça extra e potente, necessária para jogos pesados, edição de vídeo e 3D.",
    example:
      "Para trabalho de escritório e faculdade, a integrada basta. Para jogos AAA ou AutoCAD, prefira dedicada.",
  },
  {
    term: "Memória RAM (8GB, 16GB, 32GB)",
    keywords: ["memória RAM", "RAM"],
    category: "Velocidade",
    simpleSummary:
      "Pense na RAM como o tamanho da sua mesa de trabalho: quanto maior, mais programas e abas do navegador você consegue deixar abertos ao mesmo tempo sem o notebook engasgar.",
    example:
      "16GB é o ponto ideal hoje para estudar e trabalhar sem travamentos. 32GB ajuda quem usa programas pesados ou muitas abas e ferramentas juntas.",
  },
  {
    term: "SSD (Armazenamento)",
    keywords: ["SSD NVMe", "SSD"],
    category: "Armazenamento",
    simpleSummary:
      "É onde ficam guardados seus arquivos, fotos e programas. O SSD é muito mais rápido que o antigo HD: faz o notebook ligar em poucos segundos e abrir aplicativos quase na hora.",
    example:
      "512GB atende a maioria das pessoas. Quem guarda muitos vídeos, fotos ou jogos grandes se beneficia de 1TB.",
  },
  {
    term: "Processador (CPU)",
    keywords: ["processador", "CPU"],
    category: "Velocidade",
    simpleSummary:
      "É o 'cérebro' do notebook, responsável por fazer as contas e executar os comandos. Modelos como Intel Core i5/i7, AMD Ryzen 5/7 ou Apple M4 indicam níveis diferentes de força.",
    example:
      "Para uso diário, um Core i5 ou Ryzen 5 moderno já é bem rápido. Para tarefas pesadas, Core i7, Ryzen 7 ou Apple M4 entregam mais fôlego.",
  },
  {
    term: "Taxa de atualização (Hz — 60Hz, 144Hz)",
    keywords: ["taxa de atualização", "144Hz", "165Hz", "240Hz", "60Hz"],
    category: "Tela",
    simpleSummary:
      "Indica quantas vezes a imagem da tela se atualiza por segundo. Quanto maior o número (em Hz), mais suave e fluida fica a movimentação na tela.",
    example:
      "60Hz é o padrão normal para trabalhar e assistir a filmes. 144Hz ou 165Hz faz diferença real em jogos rápidos de tiro ou corrida.",
  },
  {
    term: "FPS (Quadros por segundo)",
    keywords: ["FPS"],
    category: "Jogos",
    simpleSummary:
      "Mede quantas imagens por segundo o notebook consegue gerar em um jogo. Quanto maior o FPS, mais liso e sem 'engasgos' o jogo parece.",
    example:
      "60 FPS já é bem fluido para a maioria dos jogos; acima de 120 FPS deixa jogos competitivos ainda mais responsivos.",
  },
  {
    term: "Resolução da tela (Full HD, 2.8K, 4K, OLED)",
    keywords: ["Full HD", "OLED", "2.8K", "4K"],
    category: "Tela",
    simpleSummary:
      "Resolução é a nitidez da imagem. Full HD já é bem nítida para a maioria das telas de notebook. Telas 2.8K, 4K e OLED oferecem ainda mais detalhe e cores muito mais vivas.",
    example:
      "Full HD é ótimo para o dia a dia. OLED e 4K brilham para quem trabalha com design, fotografia ou edição de vídeo.",
  },
  {
    term: "Ultrafino",
    keywords: ["ultrafino", "ultraportátil"],
    category: "Portabilidade",
    simpleSummary:
      "São notebooks bem leves e finos, pensados para caber fácil na mochila e durar bastante tempo longe da tomada.",
    example:
      "Ideal para quem leva o notebook todo dia para a faculdade, café ou escritório.",
  },
  {
    term: "Workstation / Certificação ISV",
    keywords: ["certificações ISV", "certificação ISV", "workstation"],
    category: "Uso profissional",
    simpleSummary:
      "Workstation é um notebook reforçado para trabalho técnico pesado. Certificação ISV significa que o aparelho foi testado e aprovado pelos fabricantes de programas profissionais.",
    example:
      "Muito usado por engenheiros e arquitetos que rodam AutoCAD, SolidWorks ou simulações complexas.",
  },
];
