import { BRANDS } from "../catalog";
import { parseNaturalLanguage } from "../nl";
import { detectCategory } from "../recommendations";
import type { BudgetRange, NotebookCategory } from "../types";

export const NOTEBOOK_CATEGORIES: NotebookCategory[] = [
  "basic",
  "student",
  "gaming",
  "design",
  "engineering",
  "programming",
];

export const BUDGET_RANGES: BudgetRange[] = [
  "ate-4000",
  "4000-6000",
  "acima-6000",
];

/** Used whenever the input carries no budget cue (matches the rule-based default). */
export const DEFAULT_BUDGET_RANGE: BudgetRange = "4000-6000";

export interface LLMExtraction {
  category: NotebookCategory | null;
  budgetRange: BudgetRange;
  brand?: string;
  intentClear: boolean;
  /** Normalized Portuguese description of the intended usage. */
  usage: string;
  /** Which path produced this extraction. */
  source: "llm" | "rules";
}

export interface LLMProvider {
  readonly name: string;
  /** True when the required env (e.g. API key) is present. */
  isConfigured(): boolean;
  /**
   * CONTRACT: must never throw. On any error, timeout or malformed answer the
   * implementation returns `extractWithRules(input)` (`source: "rules"`).
   */
  extract(input: string): Promise<LLMExtraction>;
}

export function isNotebookCategory(value: unknown): value is NotebookCategory {
  return (
    typeof value === "string" &&
    NOTEBOOK_CATEGORIES.includes(value as NotebookCategory)
  );
}

export function isBudgetRange(value: unknown): value is BudgetRange {
  return (
    typeof value === "string" && BUDGET_RANGES.includes(value as BudgetRange)
  );
}

/**
 * Resolve a model-supplied brand to the exact catalog spelling; unknown brands
 * are dropped because the catalog filter compares `brand` by strict equality.
 */
export function normalizeBrand(value: unknown): string | undefined {
  if (typeof value !== "string") return undefined;
  const lower = value.trim().toLowerCase();
  if (!lower) return undefined;
  if (lower.includes("macbook")) return "Apple";
  return BRANDS.find((brand) => brand.toLowerCase() === lower);
}

/**
 * Rule-based extraction used when no provider is configured and as the fallback
 * inside every provider's catch block. Kept provider-free to avoid import cycles.
 */
export function extractWithRules(input: string): LLMExtraction {
  const parsed = parseNaturalLanguage(input);

  return {
    category: detectCategory(parsed.usage),
    budgetRange: parsed.budgetRange,
    brand: parsed.brand,
    intentClear: parsed.intentClear,
    usage: parsed.usage,
    source: "rules",
  };
}

/** Portuguese-aware instructions shared by every provider. */
export function buildSystemPrompt(): string {
  return [
    "Você é o interpretador de pedidos do NoteMatch, um recomendador de notebooks no Brasil.",
    "Leia a mensagem do usuário (português informal, possivelmente com erros de digitação) e extraia apenas os campos do schema.",
    "",
    "Categorias válidas — escolha a que melhor descreve o uso principal:",
    "- basic: internet, e-mail, Office, streaming, tarefas do dia a dia",
    "- student: estudos, faculdade, escola, trabalhos acadêmicos",
    "- gaming: jogos como Fortnite, Valorant, títulos pesados",
    "- design: Photoshop, Illustrator, edição de vídeo ou foto, criação visual",
    "- engineering: engenharia, AutoCAD, SolidWorks, simulações, modelagem 3D",
    "- programming: programação, desenvolvimento, Docker, Python, máquinas virtuais",
    "- unclear: a mensagem não descreve nenhum uso concreto de notebook",
    "",
    'Faixas de orçamento: ate-4000, 4000-6000, acima-6000. Use "unknown" quando o usuário não citar valor.',
    `Marcas conhecidas: ${BRANDS.join(", ")}. Use exatamente esses nomes ("MacBook" é da marca Apple) e null quando nenhuma marca for citada.`,
    "",
    'Use category "unclear" e intentClear: false quando a mensagem for vaga, fora do tema, ou citar somente marca/orçamento sem dizer o uso — por exemplo "quero fazer churrasco" ou "quero um Lenovo até R$ 4.000".',
    "Em usage, devolva uma descrição curta em português do uso pretendido; repita a mensagem quando não houver uso claro.",
  ].join("\n");
}

/**
 * OpenAI Structured Outputs `response_format`. Other providers reuse
 * `json_schema.schema` so every adapter is constrained to the same enums.
 */
export function buildExtractionSchema() {
  return {
    type: "json_schema" as const,
    json_schema: {
      name: "notematch_extraction",
      strict: true,
      schema: {
        type: "object",
        properties: {
          category: {
            type: "string",
            enum: [...NOTEBOOK_CATEGORIES, "unclear"],
          },
          budgetRange: {
            type: "string",
            enum: [...BUDGET_RANGES, "unknown"],
          },
          brand: { type: ["string", "null"] },
          intentClear: { type: "boolean" },
          usage: { type: "string" },
        },
        required: ["category", "budgetRange", "brand", "intentClear", "usage"],
        additionalProperties: false,
      },
    },
  };
}
