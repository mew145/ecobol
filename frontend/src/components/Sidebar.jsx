import { useEffect, useState } from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import { LayoutDashboard, Package, Building2, Users, Plus, LogOut } from 'lucide-react';
import { useAuth } from './AuthContext';
import api from '../services/api';
import styles from './Sidebar.module.css';

function avatarIniciales(nombre) {
  if (!nombre) return 'U';
  return nombre.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
}

export default function Sidebar() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();
  const [retrasados, setRetrasados] = useState(0);

  useEffect(() => {
    api.get('/dashboard')
      .then(r => setRetrasados(r.data.retrasados || 0))
      .catch(() => {});
  }, []);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navLinks = [
    { to: '/dashboard', icon: LayoutDashboard, label: 'Dashboard' },
    { to: '/envios', icon: Package, label: 'Envíos', badge: retrasados > 0 ? retrasados : null },
    ...(usuario?.rol === 'admin' ? [
      { to: '/sucursales', icon: Building2, label: 'Sucursales' },
      { to: '/usuarios', icon: Users, label: 'Usuarios' },
    ] : []),
  ];

  return (
    <aside className={styles.sidebar}>
      <div className={styles.brand}>
        <img src="/logo_ecobol.png" alt="ECOBOL" className={styles.brandLogo} />
        <div>
          <div className={styles.brandName}>ECOBOL</div>
          <div className={styles.brandSub}>Correos de Bolivia</div>
        </div>
      </div>

      <div className={styles.quickAction}>
        <NavLink to="/envios/nuevo" className={styles.newBtn}>
          <Plus size={15} strokeWidth={2.5} />
          Nuevo Envío
        </NavLink>
      </div>

      <nav className={styles.nav}>
        {navLinks.map(({ to, icon: Icon, label, badge }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) => `${styles.link} ${isActive ? styles.linkActive : ''}`}
          >
            <Icon size={17} strokeWidth={1.8} />
            <span>{label}</span>
            {badge !== null && badge !== undefined && (
              <span className={styles.badge}>{badge}</span>
            )}
          </NavLink>
        ))}
      </nav>

      <div className={styles.spacer} />

      <div className={styles.userCard}>
        <div className={styles.avatar}>{avatarIniciales(usuario?.nombre)}</div>
        <div className={styles.userInfo}>
          <div className={styles.userName}>{usuario?.nombre}</div>
          <div className={styles.userRole}>{usuario?.rol}</div>
        </div>
        <button className={styles.logoutBtn} onClick={handleLogout} title="Cerrar sesión">
          <LogOut size={15} strokeWidth={2} />
        </button>
      </div>
    </aside>
  );
}
