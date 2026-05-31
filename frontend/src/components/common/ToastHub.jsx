import { useEffect } from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { ToastContainer, Toast } from 'react-bootstrap';
import { selectToasts, removeToast } from '../../features/ui/uiSlice';

const AUTO_DISMISS_MS = 4000;

const ToastHub = () => {
  const toasts = useSelector(selectToasts);
  const dispatch = useDispatch();

  return (
    <ToastContainer position="bottom-end" className="p-3" style={{ zIndex: 9999 }}>
      {toasts.map((toast) => (
        <AutoDismissToast
          key={toast.id}
          toast={toast}
          onClose={() => dispatch(removeToast(toast.id))}
        />
      ))}
    </ToastContainer>
  );
};

const AutoDismissToast = ({ toast, onClose }) => {
  useEffect(() => {
    if (!toast.autoDismiss) return;
    const timer = setTimeout(onClose, AUTO_DISMISS_MS);
    return () => clearTimeout(timer);
  }, [toast, onClose]);

  return (
    <Toast
      bg={toast.variant || 'dark'}
      onClose={onClose}
      show
      className="mb-2"
    >
      <Toast.Header>
        <strong className="me-auto text-capitalize">{toast.variant || 'Info'}</strong>
      </Toast.Header>
      <Toast.Body className={toast.variant === 'dark' ? 'text-white' : ''}>
        {toast.message}
      </Toast.Body>
    </Toast>
  );
};

export default ToastHub;
