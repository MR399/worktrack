import { useState } from 'react';
import { Container, Row, Col, Form, Button, Modal, Alert } from 'react-bootstrap';
import { useDispatch } from 'react-redux';
import { addToast } from '../features/ui/uiSlice';
import {
  useGetTimeEntriesQuery,
  useUpdateTimeEntryMutation,
  useDeleteTimeEntryMutation,
} from '../features/timeEntries/timeEntriesApi';
import DataTable from '../components/common/DataTable';
import StatusBadge from '../components/common/StatusBadge';
import ConfirmModal from '../components/common/ConfirmModal';

const today = () => new Date().toISOString().split('T')[0];

const MyEntriesPage = () => {
  const dispatch = useDispatch();

  const [page, setPage]             = useState(1);
  const [startDate, setStartDate]   = useState('');
  const [endDate, setEndDate]       = useState('');
  const [statusFilter, setStatus]   = useState('');

  const [editTarget, setEditTarget]     = useState(null);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [editForm, setEditForm]         = useState({});
  const [editError, setEditError]       = useState('');

  const { data, isLoading, isFetching } = useGetTimeEntriesQuery({
    page,
    pageSize: 20,
    ...(startDate && { startDate }),
    ...(endDate   && { endDate }),
    ...(statusFilter && { status: statusFilter }),
  });

  const [updateEntry, { isLoading: updating }] = useUpdateTimeEntryMutation();
  const [deleteEntry, { isLoading: deleting }] = useDeleteTimeEntryMutation();

  const entries    = data?.data?.entries || [];
  const pagination = data?.data?.pagination;

  const openEdit = (entry) => {
    setEditForm({
      date: entry.date,
      hours: entry.hours,
      description: entry.description || '',
    });
    setEditError('');
    setEditTarget(entry);
  };

  const handleUpdate = async () => {
    setEditError('');
    const h = parseFloat(editForm.hours);
    if (isNaN(h) || h < 0.5 || h > 24) return setEditError('Hours must be between 0.5 and 24.');
    if ((h * 2) % 1 !== 0) return setEditError('Hours must be in 0.5 increments.');
    try {
      await updateEntry({ id: editTarget.id, ...editForm, hours: h }).unwrap();
      dispatch(addToast({ message: 'Entry updated', variant: 'success' }));
      setEditTarget(null);
    } catch (e) {
      setEditError(e?.data?.message || 'Update failed.');
    }
  };

  const handleDelete = async () => {
    try {
      await deleteEntry(deleteTarget.id).unwrap();
      dispatch(addToast({ message: 'Entry deleted', variant: 'warning' }));
      setDeleteTarget(null);
    } catch (e) {
      dispatch(addToast({ message: e?.data?.message || 'Delete failed', variant: 'danger' }));
      setDeleteTarget(null);
    }
  };

  const columns = [
    { key: 'date',        label: 'Date', sortable: true, render: (v) => v?.split('T')[0] || v },
    { key: 'project',     label: 'Project', render: (_, r) => r.project?.name || '—' },
    { key: 'task',        label: 'Task',    render: (_, r) => r.task?.title || '—' },
    { key: 'hours',       label: 'Hours',   render: (v) => `${v}h` },
    { key: 'status',      label: 'Status',  render: (v) => <StatusBadge status={v} /> },
    { key: 'description', label: 'Description', render: (v) => v || '—' },
    {
      key: '_actions',
      label: 'Actions',
      render: (_, row) =>
        row.status === 'pending' ? (
          <div className="d-flex gap-1">
            <Button size="sm" variant="outline-secondary" onClick={() => openEdit(row)} title="Edit">
              ✏️
            </Button>
            <Button
              size="sm"
              variant="outline-danger"
              onClick={() => setDeleteTarget(row)}
              title="Delete"
            >
              🗑
            </Button>
          </div>
        ) : (
          <span className="text-muted" style={{ fontSize: '0.75rem' }}>—</span>
        ),
    },
  ];

  return (
    <Container fluid className="p-4">
      <div className="d-flex align-items-center justify-content-between mb-3">
        <div>
          <h4 className="fw-bold mb-0" style={{ color: '#1a1a2e' }}>My Time Entries</h4>
          <small className="text-muted">View and manage your submitted hours</small>
        </div>
        <Button variant="primary" href="/time-entries/new" style={{ borderRadius: 8 }}>
          + Log Hours
        </Button>
      </div>

      {/* ── Filters ────────────────────────────────────────────────── */}
      <Row className="mb-3 g-2">
        <Col xs={12} sm={4} md={3}>
          <Form.Control
            type="date"
            value={startDate}
            max={endDate || today()}
            onChange={(e) => { setStartDate(e.target.value); setPage(1); }}
            placeholder="Start date"
          />
        </Col>
        <Col xs={12} sm={4} md={3}>
          <Form.Control
            type="date"
            value={endDate}
            min={startDate}
            max={today()}
            onChange={(e) => { setEndDate(e.target.value); setPage(1); }}
            placeholder="End date"
          />
        </Col>
        <Col xs="auto">
          <Form.Select
            value={statusFilter}
            onChange={(e) => { setStatus(e.target.value); setPage(1); }}
            style={{ minWidth: 150 }}
          >
            <option value="">All Statuses</option>
            <option value="pending">Pending</option>
            <option value="approved">Approved</option>
            <option value="rejected">Rejected</option>
          </Form.Select>
        </Col>
        {(startDate || endDate || statusFilter) && (
          <Col xs="auto">
            <Button
              variant="link"
              className="text-muted p-0"
              onClick={() => { setStartDate(''); setEndDate(''); setStatus(''); setPage(1); }}
            >
              Clear filters
            </Button>
          </Col>
        )}
      </Row>

      {/* ── Table ──────────────────────────────────────────────────── */}
      <div className="bg-white rounded-3 shadow-sm p-3">
        <DataTable
          columns={columns}
          data={entries}
          pagination={pagination}
          onPageChange={setPage}
          loading={isLoading || isFetching}
          emptyMessage="No time entries found. Log your first entry!"
        />
      </div>

      {/* ── Edit Modal ─────────────────────────────────────────────── */}
      <Modal show={!!editTarget} onHide={() => setEditTarget(null)} centered>
        <Modal.Header closeButton>
          <Modal.Title style={{ fontSize: '1rem', fontWeight: 600 }}>Edit Time Entry</Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {editError && <Alert variant="danger" className="py-2">{editError}</Alert>}
          <Form.Group className="mb-3">
            <Form.Label>Date</Form.Label>
            <Form.Control
              type="date"
              value={editForm.date}
              max={today()}
              onChange={(e) => setEditForm({ ...editForm, date: e.target.value })}
            />
          </Form.Group>
          <Form.Group className="mb-3">
            <Form.Label>Hours</Form.Label>
            <Form.Control
              type="number"
              min={0.5}
              max={24}
              step={0.5}
              value={editForm.hours}
              onChange={(e) => setEditForm({ ...editForm, hours: e.target.value })}
            />
          </Form.Group>
          <Form.Group>
            <Form.Label>Description</Form.Label>
            <Form.Control
              as="textarea"
              rows={2}
              maxLength={500}
              value={editForm.description}
              onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
            />
          </Form.Group>
        </Modal.Body>
        <Modal.Footer>
          <Button variant="secondary" onClick={() => setEditTarget(null)}>Cancel</Button>
          <Button variant="primary" onClick={handleUpdate} disabled={updating}>
            {updating ? 'Saving…' : 'Save Changes'}
          </Button>
        </Modal.Footer>
      </Modal>

      {/* ── Delete Confirm ─────────────────────────────────────────── */}
      <ConfirmModal
        isOpen={!!deleteTarget}
        title="Delete Time Entry"
        message={`Delete your ${deleteTarget?.hours}h entry for ${deleteTarget?.date}? This cannot be undone.`}
        confirmLabel="Delete"
        confirmVariant="danger"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Container>
  );
};

export default MyEntriesPage;
