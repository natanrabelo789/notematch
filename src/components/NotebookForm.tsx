"use client";

import { BRANDS, GIFT_ACCESSORIES } from "@/lib/catalog";
import type { BudgetRange, UserType } from "@/lib/types";
import { FormEvent, useState } from "react";

export interface FinderFormData {
  userType: UserType;
  giftRecipient: string;
  giftAccessories: string[];
  usage: string;
  brand: string;
  budgetRange: BudgetRange;
}

interface NotebookFormProps {
  onSubmit: (data: FinderFormData) => void;
  loading: boolean;
}

const USAGE_PRESETS = [
  {
    label: "Excel, internet e vídeos",
    value:
      "Uso diário para Excel, planilhas, e-mails, navegar na internet e assistir vídeos",
  },
  {
    label: "AutoCAD e projetos 3D",
    value:
      "Estudante de engenharia, vou usar AutoCAD, 3DS Max e programas de simulação",
  },
  {
    label: "Photoshop e design",
    value:
      "Designer gráfico, trabalho com Photoshop, Illustrator e edição de fotos",
  },
  {
    label: "Jogos",
    value: "Quero jogar Fortnite, Valorant e outros jogos nas horas vagas",
  },
];

export default function NotebookForm({ onSubmit, loading }: NotebookFormProps) {
  const [userType, setUserType] = useState<UserType>("myself");
  const [giftRecipient, setGiftRecipient] = useState("");
  const [giftAccessories, setGiftAccessories] = useState<string[]>([]);
  const [usage, setUsage] = useState("");
  const [brand, setBrand] = useState("");
  const [budgetRange, setBudgetRange] = useState<BudgetRange>("ate-4000");

  const isGift = userType === "gift";

  function handleUserTypeChange(value: UserType) {
    setUserType(value);
    if (value !== "gift") {
      setGiftAccessories([]);
    }
  }

  function toggleAccessory(accessory: string) {
    setGiftAccessories((prev) =>
      prev.includes(accessory)
        ? prev.filter((item) => item !== accessory)
        : [...prev, accessory]
    );
  }

  function handleSubmit(e: FormEvent) {
    e.preventDefault();
    onSubmit({
      userType,
      giftRecipient,
      giftAccessories,
      usage,
      brand,
      budgetRange,
    });
  }

  return (
    <form onSubmit={handleSubmit} className="nm-finder-form">
      {/* Step 1: Who is it for */}
      <div className="nm-step-group">
        <div className="nm-step-header">
          <span className="nm-step-badge tabular-nums" aria-hidden="true">
            1
          </span>
          <label className="nm-step-title">Quem vai usar o notebook?</label>
        </div>
        <div className="nm-radio-grid-2">
          <label
            htmlFor="myself"
            className={`nm-choice-card ${userType === "myself" ? "selected" : ""}`}
          >
            <input
              type="radio"
              id="myself"
              name="userType"
              value="myself"
              checked={userType === "myself"}
              onChange={() => handleUserTypeChange("myself")}
            />
            <span>Eu mesmo(a)</span>
          </label>
          <label
            htmlFor="gift"
            className={`nm-choice-card ${userType === "gift" ? "selected" : ""}`}
          >
            <input
              type="radio"
              id="gift"
              name="userType"
              value="gift"
              checked={userType === "gift"}
              onChange={() => handleUserTypeChange("gift")}
            />
            <span>Presente para alguém</span>
          </label>
        </div>
      </div>

      {isGift && (
        <div className="nm-step-group">
          <label htmlFor="giftRecipient" className="nm-step-title">
            Quem vai receber o presente?
          </label>
          <input
            type="text"
            id="giftRecipient"
            className="nm-input"
            placeholder="Ex: Minha filha estudante de medicina"
            value={giftRecipient}
            onChange={(e) => setGiftRecipient(e.target.value)}
          />
        </div>
      )}

      {isGift && (
        <div className="nm-step-group">
          <label className="nm-step-title">
            Além do notebook, precisa incluir acessórios?
          </label>
          <div className="nm-accessories-grid">
            {GIFT_ACCESSORIES.map((accessory) => {
              const checked = giftAccessories.includes(accessory);
              return (
                <label
                  key={accessory}
                  className={`nm-choice-card ${checked ? "selected" : ""}`}
                  htmlFor={`acc-${accessory}`}
                >
                  <input
                    type="checkbox"
                    id={`acc-${accessory}`}
                    checked={checked}
                    onChange={() => toggleAccessory(accessory)}
                  />
                  <span>{accessory}</span>
                </label>
              );
            })}
          </div>
          <p className="nm-help-text">
            Essas opções aparecem apenas quando a compra for para presente.
          </p>
        </div>
      )}

      {/* Step 2: Activity Description + Quick Picks */}
      <div className="nm-step-group">
        <div className="nm-step-header">
          <span className="nm-step-badge tabular-nums" aria-hidden="true">
            2
          </span>
          <label htmlFor="usage" className="nm-step-title">
            Descreva como você vai usar o notebook
          </label>
        </div>
        <p className="nm-help-text">
          Toque em uma opção rápida abaixo ou escreva com suas palavras:
        </p>
        <div className="nm-presets-row">
          {USAGE_PRESETS.map((preset) => {
            const isSelected = usage === preset.value;
            return (
              <button
                key={preset.label}
                type="button"
                onClick={() => setUsage(preset.value)}
                className={`nm-preset-chip ${isSelected ? "selected" : ""}`}
              >
                {isSelected && (
                  <span className="material-symbols-outlined" aria-hidden="true">
                    check
                  </span>
                )}
                <span>{preset.label}</span>
              </button>
            );
          })}
        </div>
        <textarea
          id="usage"
          rows={3}
          className="nm-textarea"
          placeholder="Ex.: Uso básico para navegar na internet, usar Excel e assistir vídeos"
          required
          value={usage}
          onChange={(e) => setUsage(e.target.value)}
        />
        <p className="nm-help-text">
          Seu perfil de uso pesa mais que a marca na recomendação final.
        </p>
      </div>

      {/* Step 3 & Step 4 Grid */}
      <div className="nm-steps-3-4-grid">
        {/* Step 3: Brand */}
        <div className="nm-step-group nm-step-brand">
          <div className="nm-step-header">
            <span className="nm-step-badge tabular-nums" aria-hidden="true">
              3
            </span>
            <label htmlFor="brand" className="nm-step-title">
              Preferência de marca (opcional)
            </label>
          </div>
          <select
            id="brand"
            className="nm-select"
            value={brand}
            onChange={(e) => setBrand(e.target.value)}
          >
            <option value="">Sem preferência</option>
            {BRANDS.map((b) => (
              <option key={b} value={b}>
                {b === "Apple" ? "Apple (MacBook)" : b}
              </option>
            ))}
          </select>
        </div>

        {/* Step 4: Budget */}
        <div className="nm-step-group nm-step-budget">
          <div className="nm-step-header">
            <span className="nm-step-badge tabular-nums" aria-hidden="true">
              4
            </span>
            <label className="nm-step-title">Faixa de orçamento</label>
          </div>
          <div className="nm-budget-row">
            <label
              htmlFor="budget-1"
              className={`nm-choice-card tabular-nums ${
                budgetRange === "ate-4000" ? "selected" : ""
              }`}
            >
              <input
                type="radio"
                id="budget-1"
                name="budgetRange"
                value="ate-4000"
                checked={budgetRange === "ate-4000"}
                onChange={() => setBudgetRange("ate-4000")}
              />
              <span>Até R$ 4.000</span>
            </label>
            <label
              htmlFor="budget-2"
              className={`nm-choice-card tabular-nums ${
                budgetRange === "4000-6000" ? "selected" : ""
              }`}
            >
              <input
                type="radio"
                id="budget-2"
                name="budgetRange"
                value="4000-6000"
                checked={budgetRange === "4000-6000"}
                onChange={() => setBudgetRange("4000-6000")}
              />
              <span>De R$ 4.000 a R$ 6.000</span>
            </label>
            <label
              htmlFor="budget-3"
              className={`nm-choice-card tabular-nums ${
                budgetRange === "acima-6000" ? "selected" : ""
              }`}
            >
              <input
                type="radio"
                id="budget-3"
                name="budgetRange"
                value="acima-6000"
                checked={budgetRange === "acima-6000"}
                onChange={() => setBudgetRange("acima-6000")}
              />
              <span>Acima de R$ 6.000</span>
            </label>
          </div>
          <p className="nm-help-text">
            As recomendações exibidas respeitam a faixa selecionada.
          </p>
        </div>
      </div>

      {/* Primary Submit */}
      <button
        type="submit"
        className="nm-btn-primary nm-btn-full"
        disabled={loading}
      >
        <span className="material-symbols-outlined" aria-hidden="true">
          search
        </span>
        <span>
          {loading
            ? "Analisando seu perfil..."
            : "Ver recomendações para meu perfil"}
        </span>
      </button>
    </form>
  );
}
