import { Table, Pagination, Spinner } from 'react-bootstrap';
import { useState } from 'react';

/**
 * Reusable Bootstrap 5 data table.
 *
 * Props:
 *  - columns     {Array<{ key, label, render?, sortable? }>}
 *  - data        {Array}
 *  - pagination  {{ page, pageSize, total, totalPages }}
 *  - onPageChange(page: number)
 *  - onSort(key: string, direction: 'asc'|'desc')
 *  - loading     {boolean}
 *  - emptyMessage {string}
 *  - selectableRows {boolean}          — enables checkbox column
 *  - selectedIds    {Set<number>}
 *  - onSelectRow    (id, checked) => void
 *  - onSelectAll    (checked) => void
 */
const SKELETON_ROWS = 5;

const DataTable = ({
  columns = [],
  data = [],
  pagination,
  onPageChange,
  onSort,
  onPageSizeChange,
  loading = false,
  emptyMessage = 'No data found.',
  selectableRows = false,
  selectedIds = new Set(),
  onSelectRow,
  onSelectAll,
}) => {
  const [sortKey, setSortKey] = useState(null);
  const [sortDir, setSortDir] = useState('asc');

  const handleSort = (key) => {
    const newDir = sortKey === key && sortDir === 'asc' ? 'desc' : 'asc';
    setSortKey(key);
    setSortDir(newDir);
    onSort?.(key, newDir);
  };

  const allSelected =
    data.length > 0 && data.every((row) => selectedIds.has(row.id));

  const renderSortIcon = (col) => {
    if (!col.sortable) return null;
    if (sortKey !== col.key) return <span className="ms-1 text-muted opacity-50">↕</span>;
    return (
      <span className="ms-1" style={{ color: '#005EB8' }}>
        {sortDir === 'asc' ? '↑' : '↓'}
      </span>
    );
  };

  const buildPages = () => {
    if (!pagination) return [];
    const { page, totalPages } = pagination;
    const pages = [];
    const delta = 2;
    for (let i = Math.max(1, page - delta); i <= Math.min(totalPages, page + delta); i++) {
      pages.push(i);
    }
    return pages;
  };

  return (
    <div className="w-100">
      <div className="table-responsive">
        <Table hover className="mb-0 align-middle" style={{ fontSize: '0.875rem' }}>
          <thead className="table-light">
            <tr>
              {selectableRows && (
                <th style={{ width: 40 }}>
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={(e) => onSelectAll?.(e.target.checked)}
                    disabled={loading || data.length === 0}
                  />
                </th>
              )}
              {columns.map((col) => (
                <th
                  key={col.key}
                  onClick={col.sortable ? () => handleSort(col.key) : undefined}
                  style={{
                    cursor: col.sortable ? 'pointer' : 'default',
                    userSelect: 'none',
                    whiteSpace: 'nowrap',
                    fontWeight: 600,
                    color: '#1a1a2e',
                  }}
                >
                  {col.label}
                  {renderSortIcon(col)}
                </th>
              ))}
            </tr>
          </thead>

          <tbody>
            {loading ? (
              Array.from({ length: SKELETON_ROWS }).map((_, i) => (
                <tr key={`skel-${i}`}>
                  {selectableRows && (
                    <td>
                      <div className="skeleton-cell" />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td key={col.key}>
                      <div
                        className="rounded"
                        style={{
                          height: 14,
                          background: '#e9ecef',
                          width: `${50 + Math.random() * 40}%`,
                          animation: 'pulse 1.4s ease-in-out infinite',
                        }}
                      />
                    </td>
                  ))}
                </tr>
              ))
            ) : data.length === 0 ? (
              <tr>
                <td
                  colSpan={columns.length + (selectableRows ? 1 : 0)}
                  className="text-center text-muted py-5"
                >
                  {emptyMessage}
                </td>
              </tr>
            ) : (
              data.map((row, idx) => (
                <tr
                  key={row.id ?? idx}
                  style={{ background: idx % 2 === 0 ? '#fff' : '#fafbfc' }}
                >
                  {selectableRows && (
                    <td>
                      <input
                        type="checkbox"
                        checked={selectedIds.has(row.id)}
                        onChange={(e) => onSelectRow?.(row.id, e.target.checked)}
                      />
                    </td>
                  )}
                  {columns.map((col) => (
                    <td key={col.key}>
                      {col.render ? col.render(row[col.key], row) : row[col.key] ?? '—'}
                    </td>
                  ))}
                </tr>
              ))
            )}
          </tbody>
        </Table>
      </div>

      {/* Pagination bar */}
      {pagination && (
        <div className="d-flex align-items-center justify-content-between flex-wrap gap-2 px-1 pt-3 pb-1">
          <div className="d-flex align-items-center gap-2">
            <small className="text-muted">
              {pagination.total} total · page {pagination.page} of {pagination.totalPages || 1}
            </small>
            {onPageSizeChange && (
              <select
                className="form-select form-select-sm"
                style={{ width: 80, fontSize: '0.8rem' }}
                value={pagination.pageSize}
                onChange={(e) => { onPageSizeChange(Number(e.target.value)); onPageChange?.(1); }}
              >
                {[10, 20, 50].map((s) => (
                  <option key={s} value={s}>{s} / page</option>
                ))}
              </select>
            )}
          </div>
          {pagination.totalPages > 1 && (
            <Pagination className="mb-0" size="sm">
              <Pagination.Prev
                disabled={pagination.page <= 1}
                onClick={() => onPageChange?.(pagination.page - 1)}
              />
              {buildPages().map((p) => (
                <Pagination.Item
                  key={p}
                  active={p === pagination.page}
                  onClick={() => onPageChange?.(p)}
                >
                  {p}
                </Pagination.Item>
              ))}
              <Pagination.Next
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => onPageChange?.(pagination.page + 1)}
              />
            </Pagination>
          )}
        </div>
      )}

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
      `}</style>
    </div>
  );
};

export default DataTable;
