import { useState } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { useAuth } from '../components/AuthContext';
import styles from './Login.module.css';

export default function Login() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm();

  const onSubmit = async (data) => {
    setCargando(true);
    setError('');
    try {
      await login(data.email, data.password);
      navigate('/dashboard');
    } catch (e) {
      setError(e.response?.data?.error || 'Credenciales incorrectas');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className={styles.container}>
      {/* Panel izquierdo — marca */}
      <div className={styles.brandPanel}>
        <div className={styles.brandContent}>
          <img src="/logo_ecobol.png" alt="ECOBOL" className={styles.brandLogo} />
          <h1 className={styles.brandTitle}>ECOBOL</h1>
          <p className={styles.brandTagline}>Sistema de Gestión de Envíos Postales</p>
          <div className={styles.brandDivider} />
          <p className={styles.brandDesc}>
            Administra envíos, rastrea paquetes y gestiona sucursales desde una sola plataforma.
          </p>
        </div>
        <div className={styles.brandFooter}>
          Empresa de Correos de Bolivia · 2026
        </div>
        <div className={styles.deco1} />
        <div className={styles.deco2} />
        <div className={styles.deco3} />
      </div>

      {/* Panel derecho — formulario */}
      <div className={styles.formPanel}>
        <div className={styles.formContent}>
          <div className={styles.formHeader}>
            <h2>Bienvenido</h2>
            <p>Ingrese sus credenciales para continuar</p>
          </div>

          {error && <div className="alert alert-error">{error}</div>}

          <form onSubmit={handleSubmit(onSubmit)} className={styles.form}>
            <div className="form-group">
              <label>Correo electrónico</label>
              <input
                type="email"
                placeholder="usuario@ecobol.bo"
                className={styles.input}
                {...register('email', { required: 'El email es requerido' })}
              />
              {errors.email && <span className="form-error">{errors.email.message}</span>}
            </div>
            <div className="form-group">
              <label>Contraseña</label>
              <input
                type="password"
                placeholder="••••••••"
                className={styles.input}
                {...register('password', { required: 'La contraseña es requerida' })}
              />
              {errors.password && <span className="form-error">{errors.password.message}</span>}
            </div>
            <button type="submit" className={styles.submitBtn} disabled={cargando}>
              {cargando ? 'Verificando...' : 'Ingresar al Sistema'}
            </button>
          </form>

          <div className={styles.formFooter}>
            <Link to="/rastrear">Rastrear un paquete sin cuenta</Link>
          </div>
        </div>
      </div>
    </div>
  );
}
