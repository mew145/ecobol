import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from './AuthContext';
import styles from './Navbar.module.css';

export default function Navbar() {
  const { usuario, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <nav className={styles.nav}>
      <div className={styles.brand}>
        <img src="/logo_ecobol.png" alt="ECOBOL" className={styles.brandLogo} />
        <div className={styles.brandText}>
          <span className={styles.brandName}>ECOBOL</span>
          <span className={styles.brandSub}>Correos de Bolivia</span>
        </div>
      </div>

      <div className={styles.links}>
        <NavLink to="/dashboard" className={({ isActive }) => isActive ? styles.active : ''}>Dashboard</NavLink>
        <NavLink to="/envios" className={({ isActive }) => isActive ? styles.active : ''}>Envíos</NavLink>
        {usuario?.rol === 'admin' && (
          <>
            <NavLink to="/sucursales" className={({ isActive }) => isActive ? styles.active : ''}>Sucursales</NavLink>
            <NavLink to="/usuarios" className={({ isActive }) => isActive ? styles.active : ''}>Usuarios</NavLink>
          </>
        )}
      </div>

      <div className={styles.user}>
        <span className={styles.userInfo}>
          <strong>{usuario?.nombre}</strong>
          <small>{usuario?.rol}</small>
        </span>
        <button className={styles.logoutBtn} onClick={handleLogout}>Salir</button>
      </div>
    </nav>
  );
}
