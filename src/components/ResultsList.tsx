"use client";

import ChatCtaInline from "@/components/ChatCtaInline";
import { GlossaryText } from "@/components/TermTooltip";
import { getNotebookProfile } from "@/lib/catalog";
import type { Notebook } from "@/lib/types";

// Amazon Associates compliance:
// - We do NOT render hardcoded prices here. Per Participation Requirements §2(b),
//   prices may only be shown if served by Amazon via a Special Link or obtained via
//   the Creators API / PA API. The catalog still keeps `price`/`priceValue` fields
//   for future PA API integration, but they are intentionally not displayed.
// - When PA API/Creators API is integrated, render <PriceDisclaimer updatedAt={...} />
//   immediately adjacent to each price (see src/components/PriceDisclaimer.tsx).
// - When Amazon Special Links are added to each recommendation, render
//   <AffiliateDisclosure /> here, immediately adjacent to the link, per
//   FTC/Amazon link-level disclosure requirements (see src/components/AffiliateDisclosure.tsx).

interface ResultsListProps {
  recommendations: Notebook[];
  userType: "myself" | "gift";
  giftRecipient: string;
  budgetLabel: string;
  giftAccessories: string[];
  compareSelection: Set<number>;
  onToggleCompare: (index: number) => void;
  onOpenChat: () => void;
}

export default function ResultsList({
  recommendations,
  userType,
  giftRecipient,
  budgetLabel,
  giftAccessories,
  compareSelection,
  onToggleCompare,
  onOpenChat,
}: ResultsListProps) {
  const title =
    userType === "gift" && giftRecipient
      ? `Recomendações para ${giftRecipient}`
      : "Suas Recomendações Personalizadas";

  const introText =
    recommendations.length > 0
      ? `Selecionamos ${recommendations.length} ${
          recommendations.length > 1
            ? "modelos compatíveis"
            : "modelo compatível"
        } com o seu cenário de uso e orçamento (${budgetLabel}).`
      : `Não encontramos um modelo que atenda bem a esse perfil dentro da faixa ${budgetLabel}.`;

  return (
    <section id="recomendacoes" className="nm-results-section">
      <div className="nm-results-header">
        <div className="nm-results-title-row">
          <h2 className="nm-results-title">{title}</h2>
          {/* Site-wide Associates disclosure duplicated near the recommendations
              list (FTC/Amazon placement requirement). Keep wording consistent
              with src/components/Footer.tsx. */}
          <span className="nm-results-disclosure">
            Como associado da Amazon, podemos receber comissão por compras
            qualificadas.
          </span>
        </div>
        <p className="nm-results-intro tabular-nums">
          {introText}
          {userType === "gift" && giftAccessories.length > 0 && (
            <>
              <br />
              <strong>Acessórios desejados:</strong>{" "}
              {giftAccessories.join(", ")}.
            </>
          )}
        </p>
      </div>

      {recommendations.length === 0 ? (
        <div className="nm-rec-card">
          <h3 className="nm-rec-title">Nenhum modelo ideal nessa faixa</h3>
          <p className="nm-rec-desc">
            Não encontramos um modelo que atenda bem a esse perfil dentro dessa
            faixa. Podemos sugerir ajustes de expectativa, prioridades técnicas
            ou alternativas equivalentes.
          </p>
          <ChatCtaInline
            title="Quer conversar sobre alternativas?"
            description="Podemos ajudar a repriorizar critérios técnicos ou ajustar a faixa de orçamento."
            buttonLabel="Conversar sobre alternativas"
            onOpenChat={onOpenChat}
          />
        </div>
      ) : (
        <div className="nm-results-list">
          {recommendations.map((rec, index) => {
            const profile = getNotebookProfile(rec);
            return (
              <article key={rec.id} className="nm-rec-card">
                <div className="nm-rec-top">
                  <div className="nm-rec-heading">
                    <span className="nm-brand-pill" role="status">
                      {rec.brand}
                    </span>
                    <h3 className="nm-rec-title">{rec.name}</h3>
                  </div>
                </div>

                {/* Plain Language Why It Fits */}
                <div className="nm-why-box">
                  <p className="nm-why-label">
                    Por que esse modelo faz sentido para você
                  </p>
                  <p className="nm-why-text">
                    <GlossaryText text={rec.reason} />
                  </p>
                </div>

                {/* Use Case & Caution */}
                <div className="nm-fit-grid">
                  <div className="nm-fit-box nm-fit-ideal">
                    <span className="nm-fit-label">Indicado para</span>
                    <p className="nm-fit-text">{profile.idealFor}.</p>
                  </div>
                  <div className="nm-fit-box nm-fit-caution">
                    <span className="nm-fit-label">Pontos de atenção</span>
                    <p className="nm-fit-text">
                      Menos indicado para {profile.watchOut}.
                    </p>
                  </div>
                </div>

                {/* Specs Grid */}
                <div className="nm-specs-grid">
                  <div className="nm-spec-cell">
                    <span className="nm-spec-label">Processador</span>
                    <span className="nm-spec-value">{rec.processor}</span>
                  </div>
                  <div className="nm-spec-cell">
                    <span className="nm-spec-label">Memória RAM</span>
                    <span className="nm-spec-value">{rec.ram}</span>
                  </div>
                  <div className="nm-spec-cell">
                    <span className="nm-spec-label">Armazenamento</span>
                    <span className="nm-spec-value">{rec.storage}</span>
                  </div>
                  <div className="nm-spec-cell">
                    <span className="nm-spec-label">Placa de Vídeo</span>
                    <span className="nm-spec-value">{rec.gpu}</span>
                  </div>
                  <div className="nm-spec-cell">
                    <span className="nm-spec-label">Tela</span>
                    <span className="nm-spec-value">{rec.screen}</span>
                  </div>
                </div>

                <p className="nm-rec-desc">
                  <GlossaryText text={rec.description} />
                </p>

                {/*
                  Amazon Associates compliance — do NOT render hardcoded prices here.
                  Per Participation Requirements §2(b), prices may only be shown if
                  served by Amazon via a Special Link or obtained via the Creators
                  API / PA API. The catalog keeps `price`/`priceValue` for future PA
                  API use but they must not be displayed as Amazon product prices now.

                  When PA API/Creators API is integrated, render the price here with:
                    <PriceDisclaimer updatedAt={lastRefreshedAt} />
                  immediately adjacent to the displayed price.

                  When Amazon Special Links are added to each recommendation, render:
                    <AffiliateDisclosure />
                  immediately adjacent to the link, per FTC/Amazon link-level
                  disclosure requirements.
                */}

                <footer className="nm-rec-footer">
                  <label
                    htmlFor={`compare-${index}`}
                    className="nm-compare-check"
                  >
                    <input
                      type="checkbox"
                      id={`compare-${index}`}
                      checked={compareSelection.has(index)}
                      onChange={() => onToggleCompare(index)}
                    />
                    <span>Adicionar à comparação</span>
                  </label>
                  <span className="nm-rec-disclaimer">
                    As recomendações são editoriais; a disponibilidade e o preço
                    podem variar na loja.
                  </span>
                </footer>
              </article>
            );
          })}
        </div>
      )}

      {userType === "gift" &&
        giftAccessories.length > 0 &&
        recommendations.length > 0 && (
          <div className="nm-rec-card" style={{ marginTop: "24px" }}>
            <h3 className="nm-rec-title">
              Acessórios para complementar o presente
            </h3>
            <p className="nm-rec-desc">
              Você indicou estes itens extras:{" "}
              <strong>{giftAccessories.join(", ")}</strong>.
            </p>
            <div className="nm-why-box">
              <p className="nm-why-label">Sugestão</p>
              <p className="nm-why-text">
                Considere esses itens para montar um conjunto mais completo de
                acordo com o perfil de uso de quem vai receber.
              </p>
            </div>
          </div>
        )}

      {recommendations.length > 0 && (
        <div style={{ marginTop: "24px" }}>
          <ChatCtaInline
            description="Quer entender qual dessas recomendações faz mais sentido para o seu perfil? Tire suas dúvidas com a gente."
            onOpenChat={onOpenChat}
          />
        </div>
      )}
    </section>
  );
}
