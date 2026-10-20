import { OpenAIProvider } from "./providers/openai";
import { extractWithRules, type LLMExtraction, type LLMProvider } from "./types";

const DEFAULT_PROVIDER = "openai";

/** Register new adapters here; the key is the value of LLM_PROVIDER. */
const PROVIDERS: Record<string, () => LLMProvider> = {
  openai: () => new OpenAIProvider(),
};

/**
 * Env is read on every call (not at module load) so runtime/test configuration
 * changes take effect. Returns null when the provider is unknown or unconfigured.
 */
export function pickProvider(): LLMProvider | null {
  const name = (process.env.LLM_PROVIDER || DEFAULT_PROVIDER)
    .trim()
    .toLowerCase();

  const factory = PROVIDERS[name];
  if (!factory) return null;

  const provider = factory();
  return provider.isConfigured() ? provider : null;
}

/** Translate free text into the structured fields the recommender understands. */
export async function translateNaturalLanguage(
  input: string
): Promise<LLMExtraction> {
  const provider = pickProvider();
  if (!provider) return extractWithRules(input);

  try {
    return await provider.extract(input);
  } catch {
    // Providers must not throw, but callers must never see an exception either.
    return extractWithRules(input);
  }
}

export {
  buildExtractionSchema,
  buildSystemPrompt,
  extractWithRules,
} from "./types";
export type { LLMExtraction, LLMProvider } from "./types";
