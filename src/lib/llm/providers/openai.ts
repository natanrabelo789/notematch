/**
 * Default adapter — OpenAI `gpt-4o-mini`.
 *
 * Why this model: cheap and fast enough to run on every recommendation request,
 * native JSON-schema Structured Outputs (the answer is constrained to the app's
 * own enums, so no parsing drift), strong Brazilian Portuguese, mature SDK.
 *
 * To add another provider: create a sibling file exporting a class that
 * implements `LLMProvider` (reusing `buildSystemPrompt` / `buildExtractionSchema`
 * so the contract stays identical), register it in the `PROVIDERS` map in
 * `../index.ts`, then set `LLM_PROVIDER=<name>` plus that provider's API key.
 * The route and the recommendation engine need no changes.
 */
import OpenAI from "openai";
import {
  buildExtractionSchema,
  buildSystemPrompt,
  DEFAULT_BUDGET_RANGE,
  extractWithRules,
  isBudgetRange,
  isNotebookCategory,
  normalizeBrand,
  type LLMExtraction,
  type LLMProvider,
} from "../types";

const MODEL = "gpt-4o-mini";

export class OpenAIProvider implements LLMProvider {
  readonly name = "openai";

  isConfigured(): boolean {
    return Boolean(process.env.OPENAI_API_KEY);
  }

  /** Never throws: any failure degrades to the rule-based extraction. */
  async extract(input: string): Promise<LLMExtraction> {
    try {
      // Constructed per call so importing this module without a key is safe.
      const client = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

      const completion = await client.chat.completions.create({
        model: MODEL,
        response_format: buildExtractionSchema(),
        messages: [
          { role: "system", content: buildSystemPrompt() },
          { role: "user", content: input },
        ],
      });

      const content = completion.choices[0]?.message?.content;
      if (!content) return extractWithRules(input);

      return mapExtraction(input, JSON.parse(content));
    } catch {
      return extractWithRules(input);
    }
  }
}

/** Structured Outputs is not a guarantee: values are re-checked against the real enums. */
function mapExtraction(input: string, raw: unknown): LLMExtraction {
  if (typeof raw !== "object" || raw === null) return extractWithRules(input);

  const { category, budgetRange, brand, intentClear, usage } = raw as Record<
    string,
    unknown
  >;

  if (typeof intentClear !== "boolean") return extractWithRules(input);
  if (category !== "unclear" && !isNotebookCategory(category)) {
    return extractWithRules(input);
  }
  if (budgetRange !== "unknown" && !isBudgetRange(budgetRange)) {
    return extractWithRules(input);
  }

  const resolvedCategory = category === "unclear" ? null : category;
  const trimmedUsage = typeof usage === "string" ? usage.trim() : "";

  return {
    category: resolvedCategory,
    budgetRange:
      budgetRange === "unknown" ? DEFAULT_BUDGET_RANGE : budgetRange,
    brand: normalizeBrand(brand),
    intentClear: resolvedCategory === null ? false : intentClear,
    usage: trimmedUsage || input.trim(),
    source: "llm",
  };
}
