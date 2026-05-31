import { Badge } from 'react-bootstrap';

const STATUS_MAP = {
  pending:     { bg: 'warning',   text: 'dark',  label: 'Pending' },
  approved:    { bg: 'success',   text: undefined, label: 'Approved' },
  rejected:    { bg: 'danger',    text: undefined, label: 'Rejected' },
  active:      { bg: 'primary',   text: undefined, label: 'Active' },
  archived:    { bg: 'secondary', text: undefined, label: 'Archived' },
  open:        { bg: 'info',      text: 'dark',  label: 'Open' },
  in_progress: { bg: 'warning',   text: 'dark',  label: 'In Progress' },
  completed:   { bg: 'success',   text: undefined, label: 'Completed' },
  // User active states
  true:        { bg: 'success',   text: undefined, label: 'Active' },
  false:       { bg: 'secondary', text: undefined, label: 'Deactivated' },
};

/**
 * Renders a Bootstrap badge coloured by status string.
 * @param {string} status  - one of the keys above
 * @param {string} [label] - override displayed text
 */
const StatusBadge = ({ status, label }) => {
  const key = String(status).toLowerCase();
  const cfg = STATUS_MAP[key] || { bg: 'secondary', label: status };
  return (
    <Badge bg={cfg.bg} text={cfg.text} className="text-capitalize" style={{ fontSize: '0.75rem' }}>
      {label ?? cfg.label}
    </Badge>
  );
};

export default StatusBadge;
