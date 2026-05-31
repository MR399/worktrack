import { useState } from 'react';
import { Container, Button, Modal, Form, Alert, Badge } from 'react-bootstrap';
import { useDispatch } from 'react-redux';
import { addToast } from '../features/ui/uiSlice';
import {
  useGetPendingApprovalsQuery,
  useApproveEntryMutation,
  useRejectEntryMutation,
  useBulkApproveMutation,
} from '../features/approvals/approvalsApi';
import DataTable from '../components/common/DataTable';
import ConfirmModal from '../components/common/ConfirmModal';

const ApprovalQueuePage = () => {
  const dispatch = useDispatch();
  const [page, setPage] = useState(1);

  // Selection state
  const [selectedIds, setSelectedIds] = useState(new Set());

  // Single approve confirm
  const [approveTarget, setApproveTarget] = useState(null);

  // Reject modal
  const [rejectTarget, setRejectTarget]   = useState(null);
  const [rejectReason, setRejectReason]   = useState('');
  const [rejectError, setRejectError]     = useState('');

  // Bulk approve confirm
  const [showBulkConfirm, setShowBulkConfirm] = useState(false);

  const { data, isLoading, isFetching } = useGetPendingApprovalsQuery({ page, pageSize: 20 });

  const [approveEntry, { isLoading: approving }]       = useApproveEntryMutation();
  const [rejectEntry, { isLoading: rejecting }]         = useRejectEntryMutation();
  const [bulkApprove, { isLoading: bulkApproving }]     = useBulkApproveMutation();

  const entries    = data?.data?.entries || [];
  const pagination = data?.data?.pagination;

  // ── Selection helpers ─────────────────────────────────────────────────────
  const toggleRow = (id, checked) => {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      checked ? next.add(id) : next.delete(id);
      return next;
    });
  };

  const toggleAll = (checked) => {
    setSelectedIds(checked ? new Set(entries.map((e) => e.id)) : new Set());
  };

  // ── Single approve ────────────────────────────────────────────────────────
  const handleApprove = async () => {
    try {
      await approveEntry(approveTarget.id).unwrap();
      dispatch(addToast({ message: 'Time entry approved', variant: 'success' }));
      setApproveTarget(null);
      setSelectedIds((prev) => { const n = new Set(prev); n.delete(approveTarget.id); return n; });
    } catch (e) {
      dispatch(addToast({ message: e?.data?.message || 'Approval failed', variant: 'danger' }));
      setApproveTarget(null);
    }
  };

  // ── Reject ────────────────────────────────────────────────────────────────
  const handleReject = async () => {
    if (!rejectReason || rejectReason.trim().length < 10)
      return setRejectError('Reason must be at least 10 characters.');
    setRejectError('');
    try {
      await rejectEntry({ id: rejectTarget.id, reason: rejectReason }).unwrap();
      dispatch(addToast({ message: 'Entry rejected', variant: 'warning' }));
      setRejectTarget(null);
      setRejectReason('');
    } catch (e) {
      setRejectError(e?.data?.message || 'Rejection failed.');
    }
  };

  // ── Bulk approve ──────────────────────────────────────────────────────────
  const handleBulkApprove = async () => {
    try {
      const result = await bulkApprove([...selectedIds]).unwrap();
      const approved = result?.data?.approved?.length ?? 0;
      const failed   = result?.data?.failed?.length ?? 0;
      dispatch(addToast({
        message: `Approved ${approved} entries${failed > 0 ? `, ${failed} failed` : ''}`,
        variant: failed > 0 ? 'warning' : 'success',
      }));
      setSelectedIds(new Set());
      setShowBulkConfirm(false);
    } catch (e) {
      dispatch(addToast({ message: e?.data?.message || 'Bulk approve failed', variant: 'danger' }));
      setShowBulkConfirm(false);
    }
  };

  const columns = [
    { key: 'user',        label: 'Employee',    render: (_, r) => r.user?.name || '—' },
    { key: 'project',     label: 'Project',     render: (_, r) => r.project?.name || '—' },
    { key: 'task',        label: 'Task',        render: (_, r) => r.task?.title || '—' },
    { key: 'date',        label: 'Date',        sortable: true, render: (v) => v?.split('T')[0] || v },
    { key: 'hours',       label: 'Hours',       render: (v) => `${v}h` },
    { key: 'description', label: 'Description', render: (v) => v || '—' },
    {
      key: 'submittedAt',
      label: 'Submitted',
      render: (_, r) => {
        const dt = r.approvalRequest?.submitted_at || r.submittedAt;
        return dt ? new Date(dt).toLocaleDateString() : '—';
      },
    },
    {
      key: '_actions',
      label: 'Actions',
      render: (_, row) => (
        <div className="d-flex gap-1">
          <Button
            size="sm"
            variant="success"
            onClick={() => setApproveTarget(row)}
          >
            Approve
          </Button>
          <Button
            size="sm"
            variant="outline-danger"
            onClick={() => { setRejectTarget(row); setRejectReason(''); setRejectError(''); }}
          >
            Reject
          </Button>
        </div>
      ),
    },
  ];

  return (
    <Container fluid className="p-4">
      {/* ── Header ─────────────────────────────────────────────────── */}
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div>
          <h4 className="fw-bold mb-0" style={{ color: '#1a1a2e' }}>Approval Queue</h4>
          <small className="text-muted">Review and approve pending time entries</small>
        </div>

        {selectedIds.size > 0 && (
          <Button
            variant="success"
            onClick={() => setShowBulkConfirm(true)}
            style={{ borderRadius: 8 }}
          >
            ✓ Bulk Approve ({selectedIds.size} selected)
          </Button>
        )}
      </div>

      {entries.length > 0 && (
        <div className="mb-2">
          <small className="text-muted">
            {pagination?.total ?? 0} pending entries
            {selectedIds.size > 0 && (
              <>
                {' · '}
                <span style={{ color: '#005EB8', fontWeight: 600 }}>
                  {selectedIds.size} selected
                </span>
                <Button
                  variant="link"
                  className="p-0 ms-2 text-muted"
                  style={{ fontSize: '0.8rem' }}
                  onClick={() => setSelectedIds(new Set())}
                >
                  Clear
                </Button>
              </>
            )}
          </small>
        </div>
      )}

      {/* ── Table ──────────────────────────────────────────────────── */}
      <div className="bg-white rounded-3 shadow-sm p-3">
        <DataTable
          columns={columns}
          data={entries}
          pagination={pagination}
          onPageChange={(p) => { setPage(p); setSelectedIds(new Set()); }}
          loading={isLoading || isFetching}
          emptyMessage="🎉 No pending approvals — queue is empty!"
          selectableRows
          selectedIds={selectedIds}
          onSelectRow={toggleRow}
          onSelectAll={toggleAll}
        />
      </div>

      {/* ── Single Approve Confirm ────────────────────────────────── */}
      <ConfirmModal
        isOpen={!!approveTarget}
        title="Approve Time Entry"
        message={
          approveTarget
            ? `Approve ${approveTarget.hours}h for ${approveTarget.user?.name} on ${approveTarget.date}?`
            : ''
        }
        confirmLabel="Approve"
        confirmVariant="success"
        loading={approving}
        onConfirm={handleApprove}
        onCancel={() => setApproveTarget(null)}
      />

      {/* ── Bulk Approve Confirm ──────────────────────────────────── */}
      <ConfirmModal
        isOpen={showBulkConfirm}
        title="Bulk Approve"
        message={`Approve all ${selectedIds.size} selected entries?`}
        confirmLabel={`Approve ${selectedIds.size} entries`}
        confirmVariant="success"
        loading={bulkApproving}
        onConfirm={handleBulkApprove}
        onCancel={() => setShowBulkConfirm(false)}
      />

      {/* ── Reject Modal ──────────────────────────────────────────── */}
      <Modal
        show={!!rejectTarget}
        onHide={() => setRejectTarget(null)}
        centered
        backdrop="static"
      >
        <Modal.Header closeButton>
          <Modal.Title style={{ fontSize: '1rem', fontWeight: 600 }}>
            Reject Time Entry
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {rejectTarget && (
            <p className="text-muted mb-3" style={{ fontSize: '0.875rem' }}>
              Rejecting <strong>{rejectTarget.hours}h</strong> entry for{' '}
              <strong>{rejectTarget.user?.name}</strong> on{' '}
              <strong>{rejectTarget.date}</strong>.
            </p>
          )}
          {rejectError && <Alert variant="danger" className="py-2">{rejectError}</Alert>}
          <Form.Group>
            <Form.Label className="fw-semibold">Rejection Reason *</Form.Label>
            <Form.Control
              as="textarea"
              rows={3}
              value={rejectReason}
              onChange={(e) => setRejectReason(e.target.value)}
              placeholder="Explain why this entry is being rejected (min 10 characters)…"
            />
            <Form.Text className={rejectReason.length < 10 ? 'text-danger' : 'text-muted'}>
              {rejectReason.length}/10 min
            </Form.Text>
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setRejectTarget(null)}>
            Cancel
          </Button>
          <Button
            variant="danger"
            onClick={handleReject}
            disabled={rejecting || rejectReason.trim().length < 10}
          >
            {rejecting ? 'Rejecting…' : 'Reject Entry'}
          </Button>
        </Modal.Footer>
      </Modal>
    </Container>
  );
};

export default ApprovalQueuePage;
