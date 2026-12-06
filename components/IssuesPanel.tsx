'use client';
import { useState } from 'react';
import { flushSync } from 'react-dom';
import { suggestFixes } from '@/lib/scheduling';
import type { Suggestion } from '@/lib/scheduling';
import type { Config, Issue, Roster } from '@/lib/types';

interface Props {
  issues: Issue[];
  config: Config;
  roster: Roster;
  month: string;
  onLocate?: (issue: Issue) => void;
  onApply?: (roster: Roster) => void;
}

interface FixResult {
  base: Roster;
  fixes: Suggestion[];
}

export default function IssuesPanel({ issues, config, roster, month, onLocate, onApply }: Props) {
  const [results, setResults] = useState<Record<string, FixResult>>({});
  const [busy, setBusy] = useState<string | null>(null);

  const sorted = [...issues].sort((a, b) =>
    a.severity === b.severity ? a.code.localeCompare(b.code) : a.severity === 'error' ? -1 : 1
  );

  function findFixes(issue: Issue) {
    flushSync(() => setBusy(issue.id));
    setTimeout(() => {
      const fixes = suggestFixes(roster, config, month, issue);
      setResults((r) => ({ ...r, [issue.id]: { base: roster, fixes } }));
      setBusy(null);
    }, 50);
  }

  if (sorted.length === 0) {
    return <p className="p-3 text-sm text-green-700">No issues. All coverage requirements are met.</p>;
  }

  return (
    <ul className="space-y-2">
      {sorted.map((issue) => {
        const isCoverage = issue.code === 'NO_COVERAGE' || issue.code === 'UNDERSTAFFED';
        const entry = results[issue.id];
        const fixes = entry && entry.base === roster ? entry.fixes : undefined;
        const isBusy = busy === issue.id;
        return (
          <li
            key={issue.id}
            className={`rounded border p-3 text-sm ${
              issue.severity === 'error' ? 'border-red-300 bg-red-50' : 'border-amber-300 bg-amber-50'
            }`}
          >
            <div className="flex items-start gap-2">
              <span
                className={`shrink-0 rounded px-2 py-0.5 text-xs font-semibold text-white ${
                  issue.severity === 'error' ? 'bg-red-600' : 'bg-amber-500'
                }`}
              >
                {issue.code}
              </span>
              <p className="flex-1">{issue.message}</p>
            </div>

            {issue.suggestions.length > 0 && (
              <ul className="ml-4 mt-2 list-disc text-xs text-gray-700">
                {issue.suggestions.map((s, i) => (
                  <li key={i}>{s}</li>
                ))}
              </ul>
            )}

            <div className="mt-2 flex items-center gap-2">
              {onLocate && (
                <button
                  className="rounded border bg-white px-2 py-1 text-xs"
                  onClick={() => onLocate(issue)}
                >
                  Show in grid
                </button>
              )}
              {isCoverage && onApply && (
                <button
                  className="rounded bg-blue-600 px-2 py-1 text-xs text-white disabled:opacity-60"
                  disabled={isBusy}
                  onClick={() => findFixes(issue)}
                >
                  {isBusy ? 'Finding fixes...' : 'Suggest fix'}
                </button>
              )}
              {isBusy && (
                <span className="text-xs text-blue-700">
                  Checking every candidate against the whole month...
                </span>
              )}
            </div>

            {fixes && (
              <div className="mt-2 rounded border bg-white p-2">
                {fixes.length === 0 ? (
                  <p className="text-xs font-medium text-red-700">
                    Needs manager decision: no backup available.
                  </p>
                ) : (
                  <ol className="space-y-1">
                    {fixes.map((f, i) => (
                      <li key={i} className="flex items-center justify-between gap-2 text-xs">
                        <span>
                          {i + 1}. {f.description}
                        </span>
                        <button
                          className="shrink-0 rounded bg-green-600 px-2 py-1 text-white"
                          onClick={() => onApply?.(f.apply)}
                        >
                          Apply
                        </button>
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            )}
          </li>
        );
      })}
    </ul>
  );
}
