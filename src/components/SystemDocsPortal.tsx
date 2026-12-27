import { useMemo, useState } from 'react';
import { BookOpen, Download, Printer, Search } from 'lucide-react';
import {
  SYSTEM_DOCS_CATALOG,
  serializeDocToMarkdown,
  type SystemDocEntry,
} from '../lib/system-docs';

function downloadMarkdown(doc: SystemDocEntry) {
  const md = serializeDocToMarkdown(doc);
  const blob = new Blob([md], { type: 'text/markdown;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${doc.code}.md`;
  a.click();
  URL.revokeObjectURL(url);
}

export function SystemDocsPortal() {
  const [selectedId, setSelectedId] = useState(SYSTEM_DOCS_CATALOG[0]!.id);
  const [query, setQuery] = useState('');

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return SYSTEM_DOCS_CATALOG;
    return SYSTEM_DOCS_CATALOG.filter(
      (d) =>
        d.code.toLowerCase().includes(q) ||
        d.title.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.summary.toLowerCase().includes(q),
    );
  }, [query]);

  const activeDoc =
    filtered.find((d) => d.id === selectedId) ??
    filtered[0] ??
    SYSTEM_DOCS_CATALOG[0]!;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Navigation Sidebar */}
      <aside className="lg:col-span-4 neu-surface rounded-2xl p-4 space-y-3 no-print">
        <div className="flex items-center gap-2 px-1">
          <BookOpen className="w-4 h-4 text-[var(--accent)] shrink-0" />
          <div className="text-xs font-semibold text-[var(--ink-primary)]">
            Комплект документации ТЗ-ПУС-001
          </div>
        </div>

        <div className="relative">
          <Search className="w-3.5 h-3.5 text-[var(--ink-muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Поиск по коду или названию..."
            className="swiss-input w-full rounded-lg pl-8 pr-3 py-2 text-xs"
          />
        </div>

        <div className="space-y-1 max-h-[540px] overflow-y-auto pr-1">
          {filtered.map((doc) => {
            const active = doc.id === activeDoc.id;
            return (
              <button
                key={doc.id}
                type="button"
                onClick={() => setSelectedId(doc.id)}
                className={`w-full text-left px-3 py-2.5 rounded-xl transition-all ${
                  active
                    ? 'neu-surface-sm text-[var(--ink-primary)]'
                    : 'text-[var(--ink-secondary)] hover:bg-black/[0.03] dark:hover:bg-white/[0.03]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`font-mono-num text-[10px] font-semibold ${
                      active ? 'text-[var(--accent)]' : 'text-[var(--ink-muted)]'
                    }`}
                  >
                    {doc.code}
                  </span>
                  <span className="text-[10px] text-[var(--ink-muted)] truncate">
                    v{doc.version}
                  </span>
                </div>
                <div className="mt-0.5 text-xs font-medium leading-snug">{doc.title}</div>
                <div className="mt-0.5 text-[10px] text-[var(--ink-muted)]">{doc.category}</div>
              </button>
            );
          })}
          {filtered.length === 0 && (
            <div className="py-6 text-center text-xs text-[var(--ink-muted)]">
              Ничего не найдено
            </div>
          )}
        </div>
      </aside>

      {/* Active Document Reader */}
      <article className="lg:col-span-8 neu-surface rounded-2xl overflow-hidden">
        <div className="px-6 py-5 border-b swiss-hairline flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1 min-w-0">
            <div className="font-mono-num text-xs font-semibold text-[var(--accent)]">
              {activeDoc.code} · v{activeDoc.version} · {activeDoc.status}
            </div>
            <h3 className="text-lg font-semibold text-[var(--ink-primary)] leading-snug">
              {activeDoc.title}
            </h3>
            <p className="text-xs text-[var(--ink-secondary)] leading-relaxed max-w-2xl">
              {activeDoc.summary}
            </p>
            <div className="pt-1 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-[var(--ink-muted)]">
              <span>Категория: {activeDoc.category}</span>
              <span>Аудитория: {activeDoc.audience}</span>
              <span className="font-mono-num">{activeDoc.repoPath}</span>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 no-print">
            <button
              type="button"
              onClick={() => downloadMarkdown(activeDoc)}
              className="swiss-btn-secondary px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Download className="w-3.5 h-3.5" />
              MD
            </button>
            <button
              type="button"
              onClick={() => window.print()}
              className="swiss-btn-secondary px-3 py-1.5 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
            >
              <Printer className="w-3.5 h-3.5" />
              PDF
            </button>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {activeDoc.sections.map((sec, idx) => (
            <section key={idx} className="space-y-3">
              <h4 className="text-sm font-semibold text-[var(--ink-primary)]">{sec.heading}</h4>
              {sec.paragraphs?.map((p, pi) => (
                <p key={pi} className="text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {p}
                </p>
              ))}
              {sec.bullets && (
                <ul className="space-y-1.5 pl-4 list-disc text-xs leading-relaxed text-[var(--ink-secondary)]">
                  {sec.bullets.map((b, bi) => (
                    <li key={bi}>{b}</li>
                  ))}
                </ul>
              )}
              {sec.table && (
                <div className="overflow-x-auto rounded-xl neu-inset">
                  <table className="w-full text-left border-collapse min-w-[540px]">
                    <thead>
                      <tr className="border-b swiss-hairline text-[11px] font-semibold text-[var(--ink-muted)]">
                        {sec.table.headers.map((h, hi) => (
                          <th key={hi} className="py-2.5 px-4 whitespace-nowrap">
                            {h}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y swiss-hairline text-xs">
                      {sec.table.rows.map((row, ri) => (
                        <tr key={ri}>
                          {row.map((cell, ci) => (
                            <td
                              key={ci}
                              className={`py-2.5 px-4 ${
                                ci === 0
                                  ? 'font-medium text-[var(--ink-primary)] whitespace-nowrap'
                                  : 'text-[var(--ink-secondary)]'
                              }`}
                            >
                              {cell}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>
          ))}
        </div>
      </article>
    </div>
  );
}
