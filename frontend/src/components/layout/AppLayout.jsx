import { useState } from 'react';
import { Outlet, NavLink, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import { Navbar, Nav, Badge, Button, Offcanvas } from 'react-bootstrap';
import { selectCurrentUser, clearCredentials } from '../../features/auth/authSlice';
import { useLogoutMutation } from '../../features/auth/authApi';
import ToastHub from '../common/ToastHub';
import NotificationDropdown from '../common/NotificationDropdown';

const NAV_LINKS = [
  { label: 'Tableau de bord',  to: '/dashboard',   icon: '🏠', roles: ['admin', 'manager', 'employee'] },
  { label: 'Saisie des heures',to: '/time-entries', icon: '⏱', roles: ['employee', 'manager', 'admin'] },
  { label: 'Mes projets',      to: '/projects',     icon: '📁', roles: ['employee', 'manager', 'admin'] },
  { label: 'Approbations',     to: '/approvals',    icon: '✅', roles: ['manager', 'admin'] },
  { label: 'Rapports',         to: '/reports',      icon: '📊', roles: ['manager', 'admin'] },
  { label: 'Administration',   to: '/admin',        icon: '⚙️', roles: ['admin'] },
  // Note: "Utilisateurs" removed — it is a tab inside Administration
  // Paramètres is accessible via the gear icon in the navbar header
];

const ROLE_LABEL   = { admin: 'Administrateur', manager: 'Responsable', employee: 'Employé' };
const ROLE_VARIANT = { admin: 'danger', manager: 'warning', employee: 'primary' };

const AppLayout = () => {
  const dispatch  = useDispatch();
  const navigate  = useNavigate();
  const user      = useSelector(selectCurrentUser);
  const [logout]  = useLogoutMutation();
  const [showSidebar, setShowSidebar] = useState(false);

  const handleLogout = async () => {
    const refreshToken = localStorage.getItem('refreshToken');
    try {
      if (refreshToken) await logout({ refreshToken }).unwrap();
    } catch { /* always proceed */ } finally {
      dispatch(clearCredentials());
      navigate('/login', { replace: true });
    }
  };

  const filteredLinks = NAV_LINKS.filter((l) => l.roles.includes(user?.role));

  const SidebarContent = () => (
    <Nav className="flex-column gap-1 p-2">
      {filteredLinks.map((link) => (
        <NavLink
          key={link.to}
          to={link.to}
          onClick={() => setShowSidebar(false)}
          className={({ isActive }) =>
            `nav-link d-flex align-items-center gap-2 px-3 py-2 rounded ${
              isActive ? 'active fw-semibold' : 'text-dark'
            }`
          }
          style={({ isActive }) => ({
            background: isActive ? '#005EB815' : 'transparent',
            color:      isActive ? '#005EB8'   : undefined,
            fontSize: '0.875rem',
          })}
        >
          <span style={{ width: 20, textAlign: 'center' }}>{link.icon}</span>
          {link.label}
        </NavLink>
      ))}
    </Nav>
  );

  return (
    <div className="d-flex flex-column min-vh-100" style={{ background: '#f5f6fa' }}>
      {/* ── Top Navbar ────────────────────────────────────────────── */}
      <Navbar expand={false} className="border-bottom px-3"
        style={{ background: '#fff', height: 60, flexShrink: 0 }}>

        <Button variant="link" className="p-1 me-2 text-dark d-lg-none"
          onClick={() => setShowSidebar(true)} aria-label="Ouvrir la navigation">
          ☰
        </Button>

        <Navbar.Brand className="fw-bold d-flex align-items-center gap-2 me-auto">
          <span style={{ fontSize: 20 }}>⏱</span>
          <span style={{ color: '#005EB8', fontSize: '1.05rem' }}>WorkTrack</span>
        </Navbar.Brand>

        <div className="d-flex align-items-center gap-2">
          <NotificationDropdown />

          <div className="d-none d-sm-flex flex-column align-items-end" style={{ lineHeight: 1.2 }}>
            <span className="fw-semibold" style={{ fontSize: '0.875rem', color: '#1a1a2e' }}>
              {user?.name}
            </span>
            <Badge bg={ROLE_VARIANT[user?.role] || 'secondary'} style={{ fontSize: '0.65rem' }}>
              {ROLE_LABEL[user?.role] || user?.role}
            </Badge>
          </div>

          {/* Settings gear icon — navigates via React Router, not full reload */}
          <NavLink to="/settings" title="Paramètres"
            style={{ fontSize: '1.1rem', color: '#6c757d', textDecoration: 'none', padding: '2px 4px' }}>
            ⚙️
          </NavLink>

          <Button variant="outline-secondary" size="sm" onClick={handleLogout}
            style={{ borderRadius: 8, fontSize: '0.8rem' }}>
            Déconnexion
          </Button>
        </div>
      </Navbar>

      <div className="d-flex flex-grow-1" style={{ overflow: 'hidden' }}>
        {/* Fixed sidebar (lg+) */}
        <aside className="d-none d-lg-block border-end"
          style={{ width: 220, background: '#fff', overflowY: 'auto', flexShrink: 0 }}>
          <div className="py-3"><SidebarContent /></div>
        </aside>

        {/* Mobile offcanvas */}
        <Offcanvas show={showSidebar} onHide={() => setShowSidebar(false)}
          placement="start" style={{ width: 240 }}>
          <Offcanvas.Header closeButton>
            <Offcanvas.Title className="fw-bold" style={{ color: '#005EB8' }}>
              ⏱ WorkTrack
            </Offcanvas.Title>
          </Offcanvas.Header>
          <Offcanvas.Body className="p-0"><SidebarContent /></Offcanvas.Body>
        </Offcanvas>

        {/* Main content area */}
        <main className="flex-grow-1" style={{ overflowY: 'auto' }}>
          <Outlet />
        </main>
      </div>

      <ToastHub />
    </div>
  );
};

export default AppLayout;
