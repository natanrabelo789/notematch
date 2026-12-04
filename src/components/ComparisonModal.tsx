"use client";

import { getNotebookProfile } from "@/lib/catalog";
import type { ComparedNotebook } from "@/lib/types";
import { useState } from "react";

interface ComparisonModalProps {
  open: boolean;
  notebooks: ComparedNotebook[];
  onClose: () => void;
}

const SPECS = [
  { label: "Processador", key: "processor" as const },
  { label: "Memória RAM", key: "ram" as const },
  { label: "Armazenamento", key: "storage" as const },
  { label: "Placa de Vídeo", key: "gpu" as const },
  { label: "Tela", key: "screen" as const },
  { label: "Descrição", key: "description" as const },
  { label: "Por que recomendamos", key: "reason" as const },
];

export default function ComparisonModal({
  open,
  notebooks,
  onClose,
}: ComparisonModalProps) {
  const [showDifferencesOnly, setShowDifferencesOnly] = useState(false);

  if (!open) return null;

  return (
    <div
      className="nm-modal-backdrop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-labelledby="comparison-title"
    >
      <div className="nm-modal-card">
        <div className="nm-modal-header">
          <h2 id="comparison-title" className="nm-modal-title">
            Diferenças entre os perfis recomendados
          </h2>
          <button
            type="button"
            className="nm-modal-close"
            onClick={onClose}
            aria-label="Fechar comparação"
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              close
            </span>
          </button>
        </div>
        <div className="nm-modal-body">
          <label htmlFor="showDifferencesOnly" className="nm-diff-toggle">
            <input
              type="checkbox"
              id="showDifferencesOnly"
              checked={showDifferencesOnly}
              onChange={(e) => setShowDifferencesOnly(e.target.checked)}
            />
            <span>Mostrar apenas diferenças</span>
          </label>
          <div className="nm-compare-table-wrap">
            <table className="nm-compare-table">
              <thead>
                <tr>
                  <th>Especificação</th>
                  {notebooks.map((nb) => (
                    <th key={nb.index}>
                      <span className="nm-brand-pill">{nb.brand}</span>
                      <div className="nm-compare-col-title">{nb.name}</div>
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                <tr className="row-different">
                  <td>Melhor para</td>
                  {notebooks.map((nb) => (
                    <td key={nb.index}>{getNotebookProfile(nb).idealFor}</td>
                  ))}
                </tr>
                <tr className="row-different">
                  <td>Menos indicado para</td>
                  {notebooks.map((nb) => (
                    <td key={nb.index}>{getNotebookProfile(nb).watchOut}</td>
                  ))}
                </tr>
                {SPECS.map((spec) => {
                  const values = notebooks.map((nb) => nb[spec.key]);
                  const isDifferent = new Set(values).size > 1;

                  if (showDifferencesOnly && !isDifferent) return null;

                  return (
                    <tr
                      key={spec.key}
                      className={isDifferent ? "row-different" : "row-same"}
                    >
                      <td>{spec.label}</td>
                      {notebooks.map((nb) => (
                        <td key={nb.index}>
                          {isDifferent ? (
                            <span className="spec-highlight">
                              {nb[spec.key]}
                            </span>
                          ) : (
                            nb[spec.key]
                          )}
                        </td>
                      ))}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
}
