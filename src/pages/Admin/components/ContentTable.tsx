import type { ReactNode } from "react";
import { Link } from "react-router-dom";

export type ContentColumn<Row> = {
  key: string;
  label: string;
  render: (row: Row) => ReactNode;
};

export default function ContentTable<Row extends { id: number | string }>({
  columns,
  rows,
  loading,
  error,
  emptyMessage,
  editHref,
  renderActions,
}: {
  columns: ContentColumn<Row>[];
  rows: Row[];
  loading: boolean;
  error: string | null;
  emptyMessage: string;
  editHref: (row: Row) => string;
  renderActions?: (row: Row) => ReactNode;
}) {
  if (error) {
    return <div className="admin-alert admin-alert--error">{error}</div>;
  }

  if (loading) {
    return (
      <div className="admin-table-wrap">
        <div className="admin-skeleton-rows">
          {[0, 1, 2, 3, 4].map((i) => (
            <div key={i} className="admin-skeleton-row" />
          ))}
        </div>
      </div>
    );
  }

  if (rows.length === 0) {
    return <div className="admin-empty">{emptyMessage}</div>;
  }

  return (
    <div className="admin-table-wrap">
      <table className="admin-table admin-table--content">
        <thead>
          <tr>
            {columns.map((col) => (
              <th key={col.key}>{col.label}</th>
            ))}
            {renderActions && <th aria-label="Actions" />}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.id}>
              {columns.map((col, i) => (
                <td key={col.key}>
                  {i === 0 ? (
                    <Link to={editHref(row)} className="admin-table__row-link">
                      {col.render(row)}
                    </Link>
                  ) : (
                    col.render(row)
                  )}
                </td>
              ))}
              {renderActions && <td className="admin-table__actions">{renderActions(row)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
