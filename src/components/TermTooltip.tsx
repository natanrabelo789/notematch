"use client";

import Link from "next/link";
import { Fragment, useEffect, useRef, useState } from "react";
import { GLOSSARY_TERMS, type GlossaryTerm } from "@/lib/glossary";

interface TermTooltipProps {
  matchedText: string;
  entry: GlossaryTerm;
}

export function TermTooltip({ matchedText, entry }: TermTooltipProps) {
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!open) return;

    function handlePointerDown(event: PointerEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
      }
    }

    document.addEventListener("pointerdown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("pointerdown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  return (
    <span
      ref={containerRef}
      style={{ position: "relative", display: "inline-flex", alignItems: "center", gap: "3px" }}
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <span
        style={{
          textDecoration: "underline",
          textDecorationStyle: "dotted",
          textUnderlineOffset: "3px",
        }}
      >
        {matchedText}
      </span>
      <button
        type="button"
        aria-label={`Explicar termo: ${entry.term}`}
        aria-expanded={open}
        onClick={(e) => {
          e.stopPropagation();
          setOpen((prev) => !prev);
        }}
        style={{
          display: "inline-flex",
          alignItems: "center",
          justifyContent: "center",
          width: "16px",
          height: "16px",
          borderRadius: "9999px",
          border: "1px solid currentColor",
          background: "transparent",
          color: "var(--color-text-secondary)",
          fontSize: "11px",
          fontWeight: 700,
          lineHeight: 1,
          cursor: "pointer",
          padding: 0,
          verticalAlign: "middle",
        }}
      >
        ?
      </button>

      {open && (
        <span
          role="tooltip"
          style={{
            position: "absolute",
            bottom: "calc(100% + 8px)",
            left: "50%",
            transform: "translateX(-50%)",
            width: "min(290px, 80vw)",
            padding: "12px 14px",
            borderRadius: "10px",
            background: "#111827",
            color: "#f9fafb",
            fontSize: "0.85rem",
            lineHeight: 1.45,
            boxShadow: "0 10px 25px rgba(0, 0, 0, 0.22)",
            zIndex: 50,
            textAlign: "left",
            fontWeight: 400,
          }}
        >
          <strong style={{ display: "block", marginBottom: "4px", fontSize: "0.88rem" }}>
            {entry.term}
          </strong>
          <span style={{ display: "block", marginBottom: "8px" }}>
            {entry.simpleSummary}
          </span>
          <Link
            href="/dicionario"
            style={{
              color: "#93c5fd",
              fontSize: "0.8rem",
              textDecoration: "underline",
            }}
          >
            Ver no dicionário &rarr;
          </Link>
        </span>
      )}
    </span>
  );
}

const KEYWORD_MAP = new Map<string, GlossaryTerm>();
const ALL_KEYWORDS: string[] = [];

for (const entry of GLOSSARY_TERMS) {
  for (const kw of entry.keywords) {
    KEYWORD_MAP.set(kw.toLowerCase(), entry);
    ALL_KEYWORDS.push(kw);
  }
}

ALL_KEYWORDS.sort((a, b) => b.length - a.length);

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

const TERM_REGEX = new RegExp(
  `\\b(${ALL_KEYWORDS.map(escapeRegex).join("|")})\\b`,
  "gi"
);

export function GlossaryText({ text }: { text: string }) {
  if (!text) return null;

  const parts: Array<{ text: string; entry?: GlossaryTerm }> = [];
  let lastIndex = 0;

  for (const match of text.matchAll(TERM_REGEX)) {
    const index = match.index ?? 0;
    const matched = match[0];

    if (index > lastIndex) {
      parts.push({ text: text.slice(lastIndex, index) });
    }

    const entry = KEYWORD_MAP.get(matched.toLowerCase());
    parts.push({ text: matched, entry });
    lastIndex = index + matched.length;
  }

  if (lastIndex < text.length) {
    parts.push({ text: text.slice(lastIndex) });
  }

  return (
    <>
      {parts.map((part, idx) =>
        part.entry ? (
          <TermTooltip key={idx} matchedText={part.text} entry={part.entry} />
        ) : (
          <Fragment key={idx}>{part.text}</Fragment>
        )
      )}
    </>
  );
}
