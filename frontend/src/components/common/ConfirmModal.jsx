import { Modal, Button, Spinner } from 'react-bootstrap';

/**
 * Generic confirmation modal.
 *
 * Props:
 *  - isOpen        {boolean}
 *  - title         {string}
 *  - message       {string|ReactNode}
 *  - onConfirm     {() => void | Promise<void>}
 *  - onCancel      {() => void}
 *  - confirmVariant {'danger'|'primary'|'warning'} default 'danger'
 *  - confirmLabel  {string}  default 'Confirm'
 *  - loading       {boolean} shows spinner on confirm button
 */
const ConfirmModal = ({
  isOpen,
  title = 'Confirm Action',
  message = 'Are you sure?',
  onConfirm,
  onCancel,
  confirmVariant = 'danger',
  confirmLabel = 'Confirm',
  loading = false,
}) => (
  <Modal show={isOpen} onHide={onCancel} centered backdrop="static">
    <Modal.Header closeButton>
      <Modal.Title style={{ fontSize: '1rem', fontWeight: 600 }}>{title}</Modal.Title>
    </Modal.Header>
    <Modal.Body>{message}</Modal.Body>
    <Modal.Footer>
      <Button variant="secondary" onClick={onCancel} disabled={loading}>
        Cancel
      </Button>
      <Button variant={confirmVariant} onClick={onConfirm} disabled={loading}>
        {loading ? (
          <>
            <Spinner size="sm" className="me-2" animation="border" />
            Processing…
          </>
        ) : (
          confirmLabel
        )}
      </Button>
    </Modal.Footer>
  </Modal>
);

export default ConfirmModal;
