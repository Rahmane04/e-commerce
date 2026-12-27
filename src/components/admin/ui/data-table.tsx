"use client";

import {
  useState,
  useMemo,
  ReactNode,
} from "react";
import {
  ChevronUp,
  ChevronDown,
  ChevronsUpDown,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { cn } from "@/lib/utils";

export interface ColumnDef<T> {
  key: string;
  header: string;
  sortable?: boolean;
  width?: string;
  /** Masquer cette colonne dans la carte mobile (la vue tableau reste complète). */
  hideOnMobile?: boolean;
  render: (row: T) => ReactNode;
}

interface DataTableProps<T> {
  data: T[];
  columns: ColumnDef<T>[];
  getRowKey: (row: T) => string;
  pageSize?: number;
  searchQuery?: string;
  searchFields?: (keyof T)[];
  emptyState?: ReactNode;
  className?: string;
  /**
   * Carte affichée sur téléphone (< md) à la place d'une ligne du tableau.
   * Sans elle, une carte générique « libellé : valeur » est construite à partir des colonnes.
   */
  renderMobileCard?: (row: T) => ReactNode;
}

type SortDir = "asc" | "desc" | null;

export function DataTable<T extends Record<string, unknown>>({
  data,
  columns,
  getRowKey,
  pageSize = 10,
  searchQuery = "",
  searchFields = [],
  emptyState,
  className,
  renderMobileCard,
}: DataTableProps<T>) {
  const [sortKey, setSortKey] = useState<string | null>(null);
  const [sortDir, setSortDir] = useState<SortDir>(null);
  const [page, setPage] = useState(1);

  // Filtering
  const filtered = useMemo(() => {
    if (!searchQuery.trim() || searchFields.length === 0) return data;
    const q = searchQuery.toLowerCase();
    return data.filter((row) =>
      searchFields.some((field) => {
        const val = row[field];
        return typeof val === "string" && val.toLowerCase().includes(q);
      }),
    );
  }, [data, searchQuery, searchFields]);

  // Sorting
  const sorted = useMemo(() => {
    if (!sortKey || !sortDir) return filtered;
    return [...filtered].sort((a, b) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const aVal = a[sortKey] as any;
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const bVal = b[sortKey] as any;
      if (aVal === bVal) return 0;
      const cmp = aVal < bVal ? -1 : 1;
      return sortDir === "asc" ? cmp : -cmp;
    });
  }, [filtered, sortKey, sortDir]);

  // Pagination
  const totalPages = Math.max(1, Math.ceil(sorted.length / pageSize));
  const paginated = sorted.slice((page - 1) * pageSize, page * pageSize);

  const handleSort = (key: string) => {
    if (sortKey !== key) {
      setSortKey(key);
      setSortDir("asc");
    } else if (sortDir === "asc") {
      setSortDir("desc");
    } else if (sortDir === "desc") {
      setSortKey(null);
      setSortDir(null);
    }
    setPage(1);
  };

  const sortableColumns = columns.filter((c) => c.sortable);
  const sortValue = sortKey && sortDir ? `${sortKey}:${sortDir}` : "";
  const handleMobileSort = (value: string) => {
    const [key, dir] = value.split(":");
    setSortKey(key || null);
    setSortDir((dir as SortDir) || null);
    setPage(1);
  };

  const mobileColumns = columns.filter((c) => !c.hideOnMobile);
  const renderGenericCard = (row: T) => (
    <div className="flex flex-col gap-2">
      {mobileColumns.map((col, i) =>
        // 1re colonne = titre de la carte (nom du produit, du client…) ; colonnes sans en-tête = pleine largeur
        i > 0 && col.header ? (
          <div key={col.key} className="flex items-start justify-between gap-3">
            <span className="pt-0.5 text-xs font-medium text-slate-500">
              {col.header}
            </span>
            <div className="min-w-0 text-right">{col.render(row)}</div>
          </div>
        ) : (
          <div key={col.key}>{col.render(row)}</div>
        ),
      )}
    </div>
  );

  return (
    <div className={cn("flex flex-col gap-2", className)}>
      {/* Tri — téléphone uniquement (sur ordinateur, on clique sur les en-têtes) */}
      {sortableColumns.length > 0 && paginated.length > 0 && (
        <label className="flex items-center gap-2 text-sm text-slate-500 md:hidden">
          Trier par
          <select
            value={sortValue}
            onChange={(e) => handleMobileSort(e.target.value)}
            className="flex-1 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 focus:border-slate-400 focus:outline-none"
          >
            <option value="">Ordre par défaut</option>
            {sortableColumns.map((col) => [
              <option key={`${col.key}-asc`} value={`${col.key}:asc`}>
                {col.header} (croissant)
              </option>,
              <option key={`${col.key}-desc`} value={`${col.key}:desc`}>
                {col.header} (décroissant)
              </option>,
            ])}
          </select>
        </label>
      )}

      {/* Cartes — téléphone */}
      <ul className="flex flex-col gap-3 md:hidden">
        {paginated.length === 0 ? (
          <li className="rounded-lg border border-slate-200 bg-white px-4 py-8 text-center">
            {emptyState ?? (
              <span className="text-sm text-slate-400">Aucun résultat</span>
            )}
          </li>
        ) : (
          paginated.map((row) => (
            <li
              key={getRowKey(row)}
              className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
            >
              {renderMobileCard ? renderMobileCard(row) : renderGenericCard(row)}
            </li>
          ))
        )}
      </ul>

      {/* Tableau — à partir de md */}
      <div className="hidden overflow-x-auto rounded-lg border border-slate-200 md:block">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "px-4 py-3 text-left text-xs font-semibold uppercase tracking-wider text-slate-500",
                    col.sortable && "cursor-pointer select-none hover:text-slate-900",
                    col.width,
                  )}
                  onClick={col.sortable ? () => handleSort(col.key) : undefined}
                >
                  <div className="flex items-center gap-1">
                    {col.header}
                    {col.sortable && (
                      <span className="text-slate-300">
                        {sortKey === col.key ? (
                          sortDir === "asc" ? (
                            <ChevronUp className="h-3.5 w-3.5 text-slate-600" />
                          ) : (
                            <ChevronDown className="h-3.5 w-3.5 text-slate-600" />
                          )
                        ) : (
                          <ChevronsUpDown className="h-3.5 w-3.5" />
                        )}
                      </span>
                    )}
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {paginated.length === 0 ? (
              <tr>
                <td colSpan={columns.length} className="px-4 py-8 text-center">
                  {emptyState ?? (
                    <span className="text-sm text-slate-400">
                      Aucun résultat
                    </span>
                  )}
                </td>
              </tr>
            ) : (
              paginated.map((row) => (
                <tr
                  key={getRowKey(row)}
                  className="border-b border-slate-100 bg-white transition-colors last:border-b-0 hover:bg-slate-50"
                >
                  {columns.map((col) => (
                    <td key={col.key} className="px-4 py-3">
                      {col.render(row)}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className="flex items-center justify-between px-1 text-sm text-slate-500">
          <span>
            {(page - 1) * pageSize + 1}–
            {Math.min(page * pageSize, sorted.length)} sur {sorted.length}
          </span>
          <div className="flex items-center gap-1">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="rounded p-2.5 hover:bg-slate-100 disabled:opacity-30 md:p-1"
              aria-label="Page précédente"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <span className="min-w-[3rem] text-center">
              {page} / {totalPages}
            </span>
            <button
              onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
              disabled={page === totalPages}
              className="rounded p-2.5 hover:bg-slate-100 disabled:opacity-30 md:p-1"
              aria-label="Page suivante"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
