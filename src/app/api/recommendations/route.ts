import { NextResponse } from "next/server";
import { translateNaturalLanguage } from "@/lib/llm";
import { fetchNotebookCatalog } from "@/lib/notebooks";
import { parseBudgetRange, UNCLEAR_INTENT_MESSAGE } from "@/lib/nl";
import {
  formatBudgetLabel,
  generateRecommendations,
} from "@/lib/recommendations";
import type { BudgetRange, RecommendationRequest } from "@/lib/types";

const VALID_BUDGETS: BudgetRange[] = [
  "ate-4000",
  "4000-6000",
  "acima-6000",
];

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<RecommendationRequest>;
    const queryText = body.query?.trim() || "";
    const queryDriven = queryText.length > 0;

    const usage = (body.usage?.trim() || queryText).trim();

    if (!usage) {
      return NextResponse.json(
        {
          error:
            "Descreva o que você precisa (uso) ou envie um campo usage.",
        },
        { status: 400 }
      );
    }

    // Understanding step: LLM when a provider is configured, rule-based otherwise.
    const extraction = await translateNaturalLanguage(
      queryDriven ? queryText : usage
    );

    // Only recommend when the input maps to a concrete notebook category.
    // Applies to both the free-text query path and the structured form usage field.
    if (!extraction.intentClear) {
      return NextResponse.json(
        {
          error: UNCLEAR_INTENT_MESSAGE,
          unclear: true,
          recommendations: [],
        },
        { status: 422 }
      );
    }

    const explicitBudget =
      body.budgetRange && VALID_BUDGETS.includes(body.budgetRange)
        ? body.budgetRange
        : null;
    const brand = body.brand?.trim() || extraction.brand || undefined;

    // An explicit budget always wins; only free-text input may have it inferred,
    // so the structured form still has to send its own faixa.
    const budgetRange =
      explicitBudget ?? (queryDriven ? extraction.budgetRange : null);

    if (!budgetRange || !VALID_BUDGETS.includes(budgetRange)) {
      return NextResponse.json(
        { error: "Faixa de orçamento inválida ou ausente." },
        { status: 400 }
      );
    }

    const { catalog, source } = await fetchNotebookCatalog();

    const result = generateRecommendations(
      {
        usage: extraction.usage || usage,
        brand,
        budgetRange,
        category: extraction.category ?? undefined,
      },
      catalog
    );

    const budgetDetected =
      Boolean(explicitBudget) || parseBudgetRange(usage) !== null;

    const interpretationParts = [
      `Perfil: ${result.category}`,
      `orçamento ${formatBudgetLabel(budgetRange)}${
        budgetDetected ? "" : " (assumido)"
      }`,
    ];
    if (brand) interpretationParts.push(`marca ${brand}`);
    interpretationParts.push(
      `modelo: ${extraction.source === "llm" ? "llm" : "regras"}`
    );

    return NextResponse.json({
      ...result,
      catalogSource: source,
      budgetDetected,
      brandDetected: Boolean(brand),
      interpretation: interpretationParts.join(" · "),
    });
  } catch {
    return NextResponse.json(
      { error: "Erro ao gerar recomendações." },
      { status: 500 }
    );
  }
}
