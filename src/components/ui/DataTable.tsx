"use client";

import React from "react";
import { motion } from "framer-motion";
import { SpringPressable } from "./SpringPressable";

export interface DataTableColumn<T> {
  key: string;
  header: string;
  align?: "left" | "center" | "right";
  className?: string;
  render: (row: T) => React.ReactNode;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  keyExtractor: (row: T) => string;
  onRowClick?: (row: T) => void;
  rowClassName?: (row: T) => string;
  emptyMessage?: string;
  emptyIcon?: React.ReactNode;
}

export function DataTable<T>({
  columns,
  data,
  keyExtractor,
  onRowClick,
  rowClassName,
  emptyMessage = "No records found.",
  emptyIcon,
}: DataTableProps<T>) {
  if (data.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center rounded-2xl border border-black/[0.08] bg-white/70 px-6 py-14 text-center backdrop-blur-xl">
        {emptyIcon && <div className="mb-3 text-[#6E6E73]">{emptyIcon}</div>}
        <p className="text-sm font-medium text-[#6E6E73]">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="overflow-hidden rounded-2xl border border-black/[0.08] bg-white/75 backdrop-blur-xl shadow-[0_4px_24px_rgba(0,0,0,0.04)]">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-black/[0.08] bg-[#F5F5F7]/70">
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={`px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#6E6E73] ${
                    col.align === "right"
                      ? "text-right"
                      : col.align === "center"
                      ? "text-center"
                      : "text-left"
                  } ${col.className ?? ""}`}
                >
                  {col.header}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-black/[0.05]">
            {data.map((row, idx) => {
              const id = keyExtractor(row);
              const extraClass = rowClassName ? rowClassName(row) : "";
              return (
                <motion.tr
                  key={id}
                  initial={{ opacity: 0, y: 6 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.18, delay: Math.min(idx * 0.02, 0.25) }}
                  className={`group transition-colors ${
                    onRowClick ? "hover:bg-[#0071E3]/[0.04]" : "hover:bg-black/[0.02]"
                  } ${extraClass}`}
                >
                  {columns.map((col, colIdx) => (
                    <td
                      key={col.key}
                      className={`px-4 py-3 text-[#1D1D1F] ${
                        col.align === "right"
                          ? "text-right"
                          : col.align === "center"
                          ? "text-center"
                          : "text-left"
                      } ${col.className ?? ""}`}
                    >
                      {onRowClick && colIdx === 0 ? (
                        <SpringPressable
                          onClick={() => onRowClick(row)}
                          className="w-full text-left font-medium text-[#1D1D1F] hover:text-[#0071E3] transition-colors"
                        >
                          {col.render(row)}
                        </SpringPressable>
                      ) : (
                        col.render(row)
                      )}
                    </td>
                  ))}
                </motion.tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
