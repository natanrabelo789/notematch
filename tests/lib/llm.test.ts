import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { translateNaturalLanguage } from "@/lib/llm";
import { OpenAIProvider } from "@/lib/llm/providers/openai";

const create = vi.fn();

vi.mock("openai", () => ({
  default: class FakeOpenAI {
    chat = { completions: { create } };
  },
}));

function completion(payload: unknown) {
  return { choices: [{ message: { content: JSON.stringify(payload) } }] };
}

beforeEach(() => {
  process.env.LLM_PROVIDER = "openai";
  process.env.OPENAI_API_KEY = "test-key";
});

afterEach(() => {
  delete process.env.LLM_PROVIDER;
  delete process.env.OPENAI_API_KEY;
});

describe("translateNaturalLanguage", () => {
  it("returns the provider extraction when a provider is configured", async () => {
    create.mockResolvedValue(
      completion({
        category: "gaming",
        budgetRange: "4000-6000",
        brand: "Lenovo",
        intentClear: true,
        usage: "jogos pesados",
      })
    );

    const extraction = await translateNaturalLanguage(
      "quero jogar valorant sem travar"
    );

    expect(extraction).toEqual({
      category: "gaming",
      budgetRange: "4000-6000",
      brand: "Lenovo",
      intentClear: true,
      usage: "jogos pesados",
      source: "llm",
    });
  });

  it("marks nonsense input as unclear", async () => {
    create.mockResolvedValue(
      completion({
        category: "unclear",
        budgetRange: "unknown",
        brand: null,
        intentClear: false,
        usage: "quero fazer churrasco",
      })
    );

    const extraction = await translateNaturalLanguage("quero fazer churrasco");

    expect(extraction.intentClear).toBe(false);
    expect(extraction.category).toBeNull();
    expect(extraction.source).toBe("llm");
  });

  it("falls back to rules when no API key is configured", async () => {
    delete process.env.OPENAI_API_KEY;

    const extraction = await translateNaturalLanguage(
      "notebook para programação com docker"
    );

    expect(create).not.toHaveBeenCalled();
    expect(extraction).toMatchObject({
      category: "programming",
      budgetRange: "4000-6000",
      intentClear: true,
      source: "rules",
    });
  });

  it("falls back to rules when LLM_PROVIDER is unknown", async () => {
    process.env.LLM_PROVIDER = "some-vendor";

    const extraction = await translateNaturalLanguage("quero jogar fortnite");

    expect(create).not.toHaveBeenCalled();
    expect(extraction.source).toBe("rules");
    expect(extraction.category).toBe("gaming");
  });

  it("falls back to rules without throwing when the provider fails", async () => {
    create.mockRejectedValue(new Error("timeout"));

    const extraction = await translateNaturalLanguage(
      "preciso estudar engenharia com autocad"
    );

    expect(extraction.source).toBe("rules");
    expect(extraction.category).toBe("engineering");
  });
});

describe("OpenAIProvider", () => {
  it("maps unclear category and unknown budget from the structured output", async () => {
    create.mockResolvedValue(
      completion({
        category: "unclear",
        budgetRange: "unknown",
        brand: null,
        intentClear: true,
        usage: "  ",
      })
    );

    const extraction = await new OpenAIProvider().extract("blablabla");

    expect(extraction).toEqual({
      category: null,
      budgetRange: "4000-6000",
      brand: undefined,
      intentClear: false,
      usage: "blablabla",
      source: "llm",
    });
  });

  it("rejects values outside the app enums and falls back to rules", async () => {
    create.mockResolvedValue(
      completion({
        category: "cooking",
        budgetRange: "4000-6000",
        brand: null,
        intentClear: true,
        usage: "jogos",
      })
    );

    const extraction = await new OpenAIProvider().extract("quero jogar");

    expect(extraction.source).toBe("rules");
    expect(extraction.category).toBe("gaming");
  });

  it("is only configured when OPENAI_API_KEY is present", () => {
    const provider = new OpenAIProvider();
    expect(provider.name).toBe("openai");
    expect(provider.isConfigured()).toBe(true);

    delete process.env.OPENAI_API_KEY;
    expect(provider.isConfigured()).toBe(false);
  });

  it("returns the rules extraction when the API call errors", async () => {
    create.mockRejectedValue(new Error("500 from upstream"));

    const extraction = await new OpenAIProvider().extract(
      "quero editar vídeo no photoshop"
    );

    expect(extraction).toMatchObject({ category: "design", source: "rules" });
  });
});
