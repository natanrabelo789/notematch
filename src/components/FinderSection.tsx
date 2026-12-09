"use client";

import CompareBar from "@/components/CompareBar";
import ComparisonModal from "@/components/ComparisonModal";
import NotebookForm, { type FinderFormData } from "@/components/NotebookForm";
import ResultsList from "@/components/ResultsList";
import { openChatWidget } from "@/components/ChatWidget";
import { getPartnerAffiliateUrl } from "@/lib/affiliate";
import type {
  ComparedNotebook,
  Notebook,
  RecommendationResponse,
} from "@/lib/types";
import { useState } from "react";

export default function FinderSection() {
  const [loading, setLoading] = useState(false);
  const [showResults, setShowResults] = useState(false);
  const [recommendations, setRecommendations] = useState<Notebook[]>([]);
  const [budgetLabel, setBudgetLabel] = useState("");
  const [interpretation, setInterpretation] = useState<string | undefined>(
    undefined
  );
  const [formLeadId, setFormLeadId] = useState<string | null>(null);
  const [formSnapshot, setFormSnapshot] = useState<FinderFormData | null>(null);
  const [compareSelection, setCompareSelection] = useState<ComparedNotebook[]>(
    []
  );
  const [comparisonOpen, setComparisonOpen] = useState(false);
  const [comparedNotebooks, setComparedNotebooks] = useState<string[]>([]);
  const [usageError, setUsageError] = useState("");

  async function handleSubmit(data: FinderFormData) {
    setLoading(true);
    setShowResults(false);
    setCompareSelection([]);
    setComparedNotebooks([]);
    setUsageError("");

    try {
      const response = await fetch("/api/recommendations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          usage: data.usage,
          brand: data.brand || undefined,
          budgetRange: data.budgetRange,
        }),
      });

      if (response.status === 422) {
        const unclear = await response.json().catch(() => null);
        setUsageError(
          unclear?.error ||
            "Não entendi bem o que você precisa no notebook. Pode reformular descrevendo o uso (estudos, trabalho, jogos, programação, design…)?"
        );
        return;
      }

      if (!response.ok) throw new Error("Request failed");

      const result = (await response.json()) as RecommendationResponse;
      const leadId =
        typeof crypto !== "undefined" && typeof crypto.randomUUID === "function"
          ? crypto.randomUUID()
          : `lead-${Date.now()}`;
      setRecommendations(result.recommendations);
      setBudgetLabel(result.budgetLabel);
      setInterpretation(result.interpretation);
      setFormLeadId(leadId);
      setFormSnapshot(data);
      setShowResults(true);

      fetch("/api/admin/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: leadId,
          usage: data.usage,
          budget: result.budgetLabel || data.budgetRange,
          brand: data.brand || undefined,
          userType: data.userType,
          giftRecipient: data.giftRecipient || undefined,
          giftAccessories: data.giftAccessories?.length
            ? data.giftAccessories
            : undefined,
          recommendations: result.recommendations.map((nb) => ({
            name: nb.name,
            brand: nb.brand,
            reason: nb.reason,
            affiliateUrl: getPartnerAffiliateUrl(nb),
          })),
          compared: false,
          comparedNotebooks: [],
          chatRequested: false,
        }),
      }).catch(() => {});
    } catch {
      alert("Erro ao buscar recomendações. Tente novamente.");
    } finally {
      setLoading(false);
    }
  }

  function toggleCompare(index: number) {
    const notebook = recommendations[index];
    if (!notebook) return;

    const existing = compareSelection.find((n) => n.index === index);

    if (existing) {
      setCompareSelection((prev) => prev.filter((n) => n.index !== index));
      return;
    }

    if (compareSelection.length >= 2) {
      alert("Você pode comparar até 2 modelos por vez para entender as diferenças.");
      return;
    }

    setCompareSelection((prev) => [...prev, { ...notebook, index }]);
  }

  function removeFromCompare(index: number) {
    setCompareSelection((prev) => prev.filter((n) => n.index !== index));
  }

  function clearComparison() {
    setCompareSelection([]);
  }

  function showComparison() {
    if (compareSelection.length < 2) {
      alert("Selecione pelo menos 2 notebooks para comparar.");
      return;
    }
    const comparedNames = compareSelection.map((n) => n.name);
    setComparedNotebooks(comparedNames);
    if (formLeadId) {
      fetch("/api/admin/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: formLeadId,
          compared: true,
          comparedNotebooks: comparedNames,
        }),
      }).catch(() => {});
    }
    setComparisonOpen(true);
    document.body.style.overflow = "hidden";
  }

  function closeComparison() {
    setComparisonOpen(false);
    document.body.style.overflow = "auto";
  }

  function handleOpenChat() {
    if (!formSnapshot) return;
    openChatWidget({
      formLeadId: formLeadId ?? undefined,
      formData: formSnapshot,
      budgetLabel,
      interpretation,
      compared: comparedNotebooks.length >= 2,
      comparedNotebooks,
      recommendations,
    });
  }

  const compareIndexes = new Set(compareSelection.map((n) => n.index));

  return (
    <div className="finder-section">
      <NotebookForm onSubmit={handleSubmit} loading={loading} />

      {usageError && (
        <div
          className="result-card"
          role="alert"
          style={{ marginBottom: "var(--space-24)" }}
        >
          <div className="result-title" style={{ fontSize: "1.2rem" }}>
            Não entendi bem o que você precisa
          </div>
          <p className="result-description">{usageError}</p>
        </div>
      )}

      {loading && (
        <div className="loading active">
          <div className="spinner" />
          <p>
            Analisando o seu perfil e selecionando modelos compatíveis...
          </p>
        </div>
      )}

      {showResults && formSnapshot && (
        <ResultsList
          recommendations={recommendations}
          userType={formSnapshot.userType}
          giftRecipient={formSnapshot.giftRecipient}
          budgetLabel={budgetLabel}
          giftAccessories={formSnapshot.giftAccessories}
          compareSelection={compareIndexes}
          onToggleCompare={toggleCompare}
          onOpenChat={handleOpenChat}
        />
      )}

      <CompareBar
        selected={compareSelection}
        onRemove={removeFromCompare}
        onClear={clearComparison}
        onCompare={showComparison}
      />

      <ComparisonModal
        open={comparisonOpen}
        notebooks={compareSelection}
        onClose={closeComparison}
      />
    </div>
  );
}
