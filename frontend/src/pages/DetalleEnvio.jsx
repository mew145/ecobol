import { useState, useEffect } from 'react';
import { useParams, Link } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { Printer } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

const PASOS = [
  { id: 1, label: 'Registrado' },
  { id: 2, label: 'En tránsito' },
  { id: 3, label: 'En sucursal destino' },
  { id: 4, label: 'Entregado' },
];

function Stepper({ estadoActual }) {
  const idx = PASOS.findIndex(p => p.id === Number(estadoActual));
  return (
    <div style={{ display: 'flex', alignItems: 'center', padding: '8px 0 20px' }}>
      {PASOS.map((paso, i) => {
        const hecho = i <= idx;
        const esActual = i === idx;
        return (
          <div key={paso.id} style={{ display: 'flex', alignItems: 'center', flex: i < PASOS.length - 1 ? 1 : 'none' }}>
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
              <div style={{
                width: 32, height: 32, borderRadius: '50%',
                background: hecho ? '#4B2D8E' : '#e5e7eb',
                border: esActual ? '3px solid #F0C020' : '3px solid transparent',
                display: 'flex', alignItems: 'center', justifyContent: 'center',
                color: hecho ? '#fff' : '#9ca3af',
                fontWeight: 700, fontSize: '0.85rem',
                transition: 'background 0.3s',
                boxSizing: 'border-box',
              }}>
                {hecho && !esActual ? '✓' : i + 1}
              </div>
              <span style={{
                fontSize: '0.7rem',
                fontWeight: esActual ? 700 : 500,
                color: hecho ? '#4B2D8E' : '#9ca3af',
                whiteSpace: 'nowrap',
                textAlign: 'center',
                maxWidth: 80,
              }}>
                {paso.label}
              </span>
            </div>
            {i < PASOS.length - 1 && (
              <div style={{
                flex: 1,
                height: 3,
                background: i < idx ? '#4B2D8E' : '#e5e7eb',
                margin: '0 4px',
                marginBottom: 24,
                borderRadius: 2,
                transition: 'background 0.3s',
              }} />
            )}
          </div>
        );
      })}
    </div>
  );
}

function diasLabel(fechaEst, idEstado) {
  if (Number(idEstado) === 4) return null;
  if (!fechaEst) return null;
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const est = new Date(fechaEst); est.setHours(0, 0, 0, 0);
  const diff = Math.round((est - hoy) / (1000 * 60 * 60 * 24));
  if (diff < 0) return { text: `${Math.abs(diff)} días de retraso`, color: '#e02424', bg: '#fee2e2' };
  if (diff === 0) return { text: 'Vence hoy', color: '#c27803', bg: '#fef3c7' };
  return { text: `${diff} día(s) restante(s)`, color: '#065f46', bg: '#d1fae5' };
}

export default function DetalleEnvio() {
  const { id } = useParams();
  const [envio, setEnvio] = useState(null);
  const [historial, setHistorial] = useState([]);
  const [estados, setEstados] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [actualizando, setActualizando] = useState(false);
  const [error, setError] = useState('');
  const [copiado, setCopiado] = useState(false);
  const { register, handleSubmit, reset, formState: { errors } } = useForm();

  const cargar = () => {
    Promise.all([
      api.get(`/envios/${id}`),
      api.get(`/envios/${id}/historial`),
      api.get('/estados'),
    ]).then(([e, h, est]) => {
      setEnvio(e.data);
      setHistorial(h.data);
      setEstados(est.data);
    }).finally(() => setCargando(false));
  };

  useEffect(() => { cargar(); }, [id]);

  const actualizarEstado = async (data) => {
    setActualizando(true);
    setError('');
    try {
      await api.put(`/envios/${id}/estado`, data);
      reset();
      cargar();
    } catch (e) {
      setError(e.response?.data?.error || 'Error al actualizar');
    } finally {
      setActualizando(false);
    }
  };

  const copiarCodigo = () => {
    navigator.clipboard.writeText(envio.codigo_rastreo);
    setCopiado(true);
    setTimeout(() => setCopiado(false), 2000);
  };

  if (cargando) return <div className="spinner" />;
  if (!envio) return <div>Envío no encontrado</div>;

  const estadoActual = envio.id_estado;
  const estadosSiguientes = estados.filter(e => e.orden > estadoActual || e.id_estado === estadoActual);
  const labelDias = diasLabel(envio.fecha_estimada_entrega, estadoActual);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Detalle del Envío</h1>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 4 }}>
            <code style={{
              fontSize: '0.95rem', color: '#4B2D8E', fontWeight: 700,
              background: '#f3f0fa', padding: '3px 10px', borderRadius: 6,
            }}>
              {envio.codigo_rastreo}
            </code>
            <button
              className="btn btn-sm btn-outline"
              onClick={copiarCodigo}
              style={{ minWidth: 80 }}
            >
              {copiado ? 'Copiado!' : 'Copiar'}
            </button>
            {labelDias && (
              <span style={{
                fontSize: '0.8rem', fontWeight: 600, padding: '3px 10px',
                borderRadius: 9999, background: labelDias.bg, color: labelDias.color,
              }}>
                {labelDias.text}
              </span>
            )}
          </div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-outline btn-sm no-print" onClick={() => window.print()} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <Printer size={14} /> Imprimir
          </button>
          <Link to="/envios" className="btn btn-outline btn-sm">← Volver</Link>
        </div>
      </div>

      {/* Progress stepper */}
      <div className="card" style={{ marginBottom: 24 }}>
        <Stepper estadoActual={estadoActual} />
      </div>

      <div className="grid-2" style={{ gap: 24, marginBottom: 24 }}>
        <div className="card">
          <h3 style={{ marginBottom: 14, fontSize: '0.8rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
            Información del Envío
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {[
              { label: 'Estado actual', value: <StatusBadge estado={envio.estado_nombre} /> },
              { label: 'Tipo de servicio', value: <span style={{ textTransform: 'capitalize', fontWeight: 500 }}>{envio.tipo_servicio}</span> },
              { label: 'Peso', value: `${envio.peso} kg` },
              { label: 'Descripción', value: envio.descripcion || '—' },
              { label: 'Origen', value: `${envio.sucursal_origen} (${envio.ciudad_origen})` },
              { label: 'Destino', value: `${envio.sucursal_destino} (${envio.ciudad_destino})` },
              { label: 'Fecha estimada', value: envio.fecha_estimada_entrega ? new Date(envio.fecha_estimada_entrega).toLocaleDateString('es-BO') : '—' },
              ...(envio.fecha_entrega_real ? [{ label: 'Entregado el', value: new Date(envio.fecha_entrega_real).toLocaleDateString('es-BO') }] : []),
            ].map(({ label, value }) => (
              <div key={label} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', borderBottom: '1px solid #f3f4f6', paddingBottom: 8 }}>
                <span style={{ color: '#6b7280', fontSize: '0.85rem' }}>{label}</span>
                <span style={{ fontSize: '0.875rem' }}>{value}</span>
              </div>
            ))}
          </div>

          <div style={{ marginTop: 16, display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12, paddingTop: 12, borderTop: '1px solid #e5e7eb' }}>
            {[
              { title: 'Remitente', nombre: envio.remitente_nombre, tel: envio.remitente_telefono, dir: envio.remitente_direccion },
              { title: 'Destinatario', nombre: envio.destinatario_nombre, tel: envio.destinatario_telefono, dir: envio.destinatario_direccion },
            ].map(({ title, nombre, tel, dir }) => (
              <div key={title} style={{ background: '#f9fafb', borderRadius: 6, padding: 10 }}>
                <div style={{ fontSize: '0.7rem', color: '#6b7280', fontWeight: 700, textTransform: 'uppercase', marginBottom: 4 }}>{title}</div>
                <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{nombre}</div>
                {tel && <div style={{ color: '#6b7280', fontSize: '0.8rem' }}>{tel}</div>}
                {dir && <div style={{ color: '#6b7280', fontSize: '0.8rem' }}>{dir}</div>}
              </div>
            ))}
          </div>
        </div>

        {estadoActual !== 4 && (
          <div className="card">
            <h3 style={{ marginBottom: 14, fontSize: '0.8rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
              Actualizar Estado
            </h3>
            {error && <div className="alert alert-error">{error}</div>}
            <form onSubmit={handleSubmit(actualizarEstado)}>
              <div className="form-group">
                <label>Nuevo Estado *</label>
                <select {...register('id_estado', { required: 'Seleccione un estado' })}>
                  <option value="">Seleccionar...</option>
                  {estadosSiguientes.filter(e => e.id_estado !== estadoActual).map(e => (
                    <option key={e.id_estado} value={e.id_estado}>{e.nombre}</option>
                  ))}
                </select>
                {errors.id_estado && <span className="form-error">{errors.id_estado.message}</span>}
              </div>
              <div className="form-group">
                <label>Observación</label>
                <textarea
                  rows={3}
                  {...register('observacion')}
                  placeholder="Ej: Paquete recibido en bodega central..."
                  style={{ resize: 'vertical' }}
                />
              </div>
              <button type="submit" className="btn btn-success" disabled={actualizando} style={{ width: '100%' }}>
                {actualizando ? 'Actualizando...' : 'Confirmar Cambio de Estado'}
              </button>
            </form>

            {estadoActual === 4 && (
              <div className="alert alert-success" style={{ marginTop: 12 }}>
                Este envío ya fue entregado.
              </div>
            )}
          </div>
        )}

        {estadoActual === 4 && (
          <div className="card" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: 12, minHeight: 160 }}>
            <div style={{ width: 56, height: 56, borderRadius: '50%', background: '#d1fae5', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
              <span style={{ fontSize: '1.5rem', color: '#065f46' }}>✓</span>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ fontWeight: 700, color: '#065f46' }}>Envío entregado</div>
              {envio.fecha_entrega_real && (
                <div style={{ fontSize: '0.85rem', color: '#6b7280', marginTop: 4 }}>
                  {new Date(envio.fecha_entrega_real).toLocaleString('es-BO')}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Historial */}
      <div className="card">
        <h3 style={{ marginBottom: 16, fontSize: '0.8rem', color: '#6b7280', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
          Historial de Estados ({historial.length})
        </h3>
        {historial.length === 0 ? (
          <div className="empty-state">Sin historial aún</div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
            {historial.map((h, i) => (
              <div key={h.id_historial} style={{
                display: 'flex', gap: 16,
                paddingBottom: i < historial.length - 1 ? 16 : 0,
                marginBottom: i < historial.length - 1 ? 16 : 0,
                borderBottom: i < historial.length - 1 ? '1px solid #f3f4f6' : 'none',
              }}>
                <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 0 }}>
                  <div style={{
                    width: 10, height: 10, borderRadius: '50%',
                    background: i === 0 ? '#4B2D8E' : '#d1d5db',
                    flexShrink: 0, marginTop: 4,
                  }} />
                  {i < historial.length - 1 && <div style={{ width: 2, flex: 1, background: '#e5e7eb', minHeight: 20 }} />}
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <StatusBadge estado={h.estado_nombre} />
                    <span style={{ fontSize: '0.8rem', color: '#6b7280' }}>
                      {new Date(h.fecha_hora).toLocaleString('es-BO')}
                    </span>
                    {h.usuario_nombre && (
                      <span style={{ fontSize: '0.78rem', color: '#9ca3af' }}>por {h.usuario_nombre}</span>
                    )}
                  </div>
                  {h.observacion && (
                    <p style={{ margin: '4px 0 0', fontSize: '0.85rem', color: '#4b5563' }}>{h.observacion}</p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
