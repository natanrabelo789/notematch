"use client";

import type { ComparedNotebook } from "@/lib/types";

interface CompareBarProps {
  selected: ComparedNotebook[];
  onRemove: (index: number) => void;
  onClear: () => void;
  onCompare: () => void;
}

export default function CompareBar({
  selected,
  onRemove,
  onClear,
  onCompare,
}: CompareBarProps) {
  if (selected.length === 0) return null;

  return (
    <div className="nm-compare-bar-wrap">
      <div className="nm-compare-bar">
        <div className="nm-compare-chips">
          {selected.map((nb) => (
            <span key={nb.index} className="nm-compare-chip">
              <span>{nb.name}</span>
              <button
                type="button"
                className="nm-compare-chip-remove"
                onClick={() => onRemove(nb.index)}
                aria-label={`Remover ${nb.name}`}
              >
                <span className="material-symbols-outlined" aria-hidden="true">
                  close
                </span>
              </button>
            </span>
          ))}
        </div>
        <div className="nm-compare-actions">
          <button
            type="button"
            className="nm-btn-secondary"
            onClick={onClear}
          >
            Limpar
          </button>
          <button
            type="button"
            className="nm-btn-primary nm-btn-sm tabular-nums"
            onClick={onCompare}
          >
            <span className="material-symbols-outlined" aria-hidden="true">
              compare_arrows
            </span>
            <span>Comparar ({selected.length})</span>
          </button>
        </div>
      </div>
    </div>
  );
}
