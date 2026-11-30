import type { ReactNode } from "react";

export type QueueColumn<Row> = {
  key: string;
  label: string;
  render: (row: Row) => ReactNode;
};

export default function QueueTable<Row extends { id: number | string }>({
  title,
  description,
  columns,
  rows,
  loading,
  error,
  emptyMessage,
  renderActions,
}: {
  title: string;
  description?: string;
  columns: QueueColumn<Row>[];
  rows: Row[];
  loading: boolean;
  error: string | null;
  emptyMessage: string;
  renderActions: (row: Row) => ReactNode;
}) {
  return (
    <div className="admin-queue">
      <header className="admin-queue__header">
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </header>

      {error && <div className="admin-alert admin-alert--error">{error}</div>}

      {loading ? (
        <div className="admin-loading">Loading…</div>
      ) : rows.length === 0 ? (
        <div className="admin-empty">{emptyMessage}</div>
      ) : (
        <div className="admin-table-wrap">
          <table className="admin-table">
            <thead>
              <tr>
                {columns.map((col) => (
                  <th key={col.key}>{col.label}</th>
                ))}
                <th aria-label="Actions" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id}>
                  {columns.map((col) => (
                    <td key={col.key}>{col.render(row)}</td>
                  ))}
                  <td className="admin-table__actions">{renderActions(row)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
