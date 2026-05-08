import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';
import styles from './TrackingPublico.module.css';

export default function TrackingPublico() {
  const [resultado, setResultado] = useState(null);
  const [error, setError] = useState('');
  const [cargando, setCargando] = useState(false);
  const { register, handleSubmit, formState: { errors } } = useForm();

  const buscar = async ({ codigo }) => {
    setCargando(true);
    setError('');
    setResultado(null);
    try {
      const { data } = await api.get(`/envios/rastrear/${codigo.trim().toUpperCase()}`);
      setResultado(data);
    } catch (e) {
      setError(e.response?.data?.error || 'No se encontró el envío');
    } finally {
      setCargando(false);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <img src="/logo_ecobol.png" alt="ECOBOL" className={styles.headerLogo} />
        <h1>ECOBOL</h1>
        <p>Rastreo de Envíos en Línea</p>
        <Link to="/login" className={styles.loginLink}>Acceso empleados →</Link>
      </div>

      <div className={styles.searchBox}>
        <form onSubmit={handleSubmit(buscar)} className={styles.form}>
          <input
            type="text"
            placeholder="Ej: ECO-20260501-00001"
            className={styles.input}
            {...register('codigo', { required: 'Ingrese un código de rastreo' })}
          />
          <button type="submit" className={styles.searchBtn} disabled={cargando}>
            {cargando ? 'Buscando...' : '🔍 Rastrear'}
          </button>
        </form>
        {errors.codigo && <span className="form-error" style={{ color: '#fca5a5' }}>{errors.codigo.message}</span>}
      </div>

      {error && <div className="alert alert-error" style={{ maxWidth: 620, margin: '0 auto 16px' }}>{error}</div>}

      {resultado && (
        <div className={styles.resultado}>
          <div className="card">
            <div className={styles.resultHeader}>
              <div>
                <code style={{ fontSize: '1.05rem', fontWeight: 700, color: '#4B2D8E' }}>{resultado.codigo_rastreo}</code>
                <StatusBadge estado={resultado.estado_nombre} />
              </div>
              <span className={styles.servicio}>{resultado.tipo_servicio}</span>
            </div>

            <div className="grid-2" style={{ marginBottom: 20 }}>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#6b7280', textTransform: 'uppercase', fontWeight: 600, marginBottom: 4 }}>Remitente</div>
                <div style={{ fontWeight: 600 }}>{resultado.remitente_nombre}</div>
                <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>{resultado.sucursal_origen} — {resultado.ciudad_origen}</div>
              </div>
              <div>
                <div style={{ fontSize: '0.75rem', color: '#6b7280', textTransform: 'uppercase', fontWeight: 600, marginBottom: 4 }}>Destinatario</div>
                <div style={{ fontWeight: 600 }}>{resultado.destinatario_nombre}</div>
                <div style={{ fontSize: '0.8rem', color: '#6b7280' }}>{resultado.sucursal_destino} — {resultado.ciudad_destino}</div>
              </div>
            </div>

            <div>
              <div style={{ fontSize: '0.75rem', color: '#6b7280', textTransform: 'uppercase', fontWeight: 600, marginBottom: 10 }}>Historial de estados</div>
              <div className={styles.timeline}>
                {resultado.historial.map((h, i) => (
                  <div key={h.id_historial} className={styles.timelineItem}>
                    <div className={`${styles.dot} ${i === resultado.historial.length - 1 ? styles.dotActive : ''}`} />
                    <div>
                      <StatusBadge estado={h.estado_nombre} />
                      <span className={styles.fecha}>{new Date(h.fecha_hora).toLocaleString('es-BO')}</span>
                      {h.observacion && <p className={styles.obs}>{h.observacion}</p>}
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
