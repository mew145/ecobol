import { useState, useEffect, useMemo } from 'react';
import { BarChart, Bar, XAxis, YAxis, Tooltip, PieChart, Pie, Cell, ResponsiveContainer } from 'recharts';
import { AlertCircle, CheckCircle, Package } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

const COLORES = ['#4B2D8E', '#F0C020', '#0e9f6e', '#6B4DB0', '#e02424'];
const PERIODOS = [
  { label: 'Todo', value: 'todo' },
  { label: 'Hoy', value: 'hoy' },
  { label: 'Esta semana', value: 'semana' },
  { label: 'Este mes', value: 'mes' },
];

function tiempoRelativo(fecha) {
  const diff = Date.now() - new Date(fecha).getTime();
  const min = Math.floor(diff / 60000);
  if (min < 1) return 'ahora mismo';
  if (min < 60) return `hace ${min} min`;
  const h = Math.floor(min / 60);
  if (h < 24) return `hace ${h}h`;
  const d = Math.floor(h / 24);
  return `hace ${d}d`;
}

function filtrarPorPeriodo(envios, periodo) {
  if (periodo === 'todo') return envios;
  const inicio = new Date();
  if (periodo === 'hoy') inicio.setHours(0, 0, 0, 0);
  else if (periodo === 'semana') inicio.setDate(inicio.getDate() - 7);
  else if (periodo === 'mes') inicio.setDate(inicio.getDate() - 30);
  return envios.filter(e => new Date(e.fecha_registro) >= inicio);
}

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [envios, setEnvios] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [periodo, setPeriodo] = useState('todo');

  useEffect(() => {
    Promise.all([api.get('/dashboard'), api.get('/envios')])
      .then(([s, e]) => { setStats(s.data); setEnvios(e.data); })
      .finally(() => setCargando(false));
  }, []);

  const enviosFiltrados = useMemo(() => filtrarPorPeriodo(envios, periodo), [envios, periodo]);

  const kpis = useMemo(() => {
    if (periodo === 'todo' && stats) {
      return { total: stats.total_envios, retrasados: stats.retrasados, a_tiempo: stats.a_tiempo };
    }
    const total = enviosFiltrados.length;
    const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
    const retrasados = enviosFiltrados.filter(e =>
      Number(e.id_estado) !== 4 && e.fecha_estimada_entrega && new Date(e.fecha_estimada_entrega) < hoy
    ).length;
    return { total, retrasados, a_tiempo: total - retrasados };
  }, [enviosFiltrados, periodo, stats]);

  if (cargando) return <div className="spinner" />;

  const actividadReciente = [...envios]
    .sort((a, b) => new Date(b.fecha_registro) - new Date(a.fecha_registro))
    .slice(0, 5);

  const comparacion = [
    { label: 'A tiempo', cantidad: kpis.a_tiempo },
    { label: 'Retrasados', cantidad: kpis.retrasados },
  ];

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Dashboard Gerencial</h1>
          <p className="page-header-sub">Resumen operativo — ECOBOL</p>
        </div>
        <div style={{ display: 'flex', gap: 3, background: '#ede9fa', borderRadius: 9, padding: 4 }}>
          {PERIODOS.map(p => (
            <button
              key={p.value}
              onClick={() => setPeriodo(p.value)}
              style={{
                padding: '6px 14px', borderRadius: 7,
                fontSize: '0.78rem', fontWeight: 600,
                background: periodo === p.value ? 'white' : 'transparent',
                color: periodo === p.value ? '#4B2D8E' : '#9ca3af',
                border: 'none', cursor: 'pointer',
                boxShadow: periodo === p.value ? '0 1px 4px rgba(75,45,142,0.15)' : 'none',
                transition: 'all 0.15s',
                fontFamily: 'inherit',
              }}
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {kpis.retrasados > 0 && (
        <div style={{
          background: '#fef2f2', border: '1px solid #fca5a5',
          borderLeft: '4px solid #e02424', borderRadius: 10,
          padding: '12px 20px', marginBottom: 24,
          display: 'flex', alignItems: 'center', gap: 12,
        }}>
          <AlertCircle size={17} color="#e02424" />
          <div>
            <strong style={{ color: '#b91c1c' }}>
              {kpis.retrasados} {kpis.retrasados === 1 ? 'envío retrasado' : 'envíos retrasados'}
            </strong>
            <span style={{ color: '#6b7280', marginLeft: 8, fontSize: '0.85rem' }}>
              superaron su fecha estimada de entrega sin ser entregados
            </span>
          </div>
        </div>
      )}

      {/* KPI cards */}
      <div className="grid-3" style={{ marginBottom: 20 }}>
        {[
          { label: 'Total Envíos', valor: kpis.total, sub: periodo === 'todo' ? 'en el sistema' : 'período seleccionado', color: '#4B2D8E', bg: '#f3f0fa', Icon: Package },
          { label: 'A tiempo', valor: kpis.a_tiempo, sub: kpis.total > 0 ? `${((kpis.a_tiempo / kpis.total) * 100).toFixed(0)}% de cumplimiento` : 'sin envíos', color: '#0e9f6e', bg: '#f0fdf4', Icon: CheckCircle },
          { label: 'Retrasados', valor: kpis.retrasados, sub: kpis.retrasados > 0 ? 'requieren atención' : 'sin atrasos', color: kpis.retrasados > 0 ? '#e02424' : '#9ca3af', bg: kpis.retrasados > 0 ? '#fef2f2' : '#f9fafb', Icon: AlertCircle, alert: kpis.retrasados > 0 },
        ].map(({ label, valor, sub, color, bg, Icon, alert }) => (
          <div key={label} className="card" style={{
            borderLeft: `4px solid ${color}`,
            display: 'flex', alignItems: 'center', gap: 16, padding: '22px 24px',
            outline: alert ? '2px solid #fca5a5' : 'none', outlineOffset: 2,
          }}>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: '2.6rem', fontWeight: 800, color, lineHeight: 1, letterSpacing: '-0.04em' }}>{valor}</div>
              <div style={{ fontWeight: 600, fontSize: '0.875rem', color: '#374151', marginTop: 5 }}>{label}</div>
              <div style={{ fontSize: '0.73rem', color: '#9ca3af', marginTop: 2 }}>{sub}</div>
            </div>
            <div style={{ width: 46, height: 46, borderRadius: 12, background: bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
              <Icon size={21} color={color} strokeWidth={1.8} />
            </div>
          </div>
        ))}
      </div>

      {/* Estado cards */}
      <div className="grid-4" style={{ marginBottom: 24 }}>
        {stats.por_estado.map((e, i) => (
          <div key={e.estado} className="card" style={{ textAlign: 'center', borderTop: `3px solid ${COLORES[i]}`, padding: '16px 12px' }}>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: COLORES[i], letterSpacing: '-0.03em', lineHeight: 1 }}>{e.cantidad}</div>
            <div style={{ color: '#9ca3af', fontSize: '0.72rem', marginTop: 5, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.04em' }}>{e.estado}</div>
          </div>
        ))}
      </div>

      <div className="grid-2" style={{ marginBottom: 24 }}>
        <div className="card">
          <h3 style={{ marginBottom: 16, fontSize: '0.82rem', fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Por Estado</h3>
          <ResponsiveContainer width="100%" height={210}>
            <PieChart>
              <Pie data={stats.por_estado} dataKey="cantidad" nameKey="estado" cx="50%" cy="50%" outerRadius={80} innerRadius={30}>
                {stats.por_estado.map((_, i) => <Cell key={i} fill={COLORES[i % COLORES.length]} />)}
              </Pie>
              <Tooltip contentStyle={{ borderRadius: 8, fontSize: '0.8rem', border: '1px solid #e5e7eb' }} />
            </PieChart>
          </ResponsiveContainer>
        </div>

        <div className="card">
          <h3 style={{ marginBottom: 16, fontSize: '0.82rem', fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>A tiempo vs Retrasados</h3>
          <div style={{ display: 'flex', alignItems: 'center', gap: 20 }}>
            <ResponsiveContainer width="65%" height={210}>
              <BarChart data={comparacion} margin={{ left: -20, bottom: 0 }}>
                <XAxis dataKey="label" tick={{ fontSize: 11, fontWeight: 600, fill: '#6b7280' }} />
                <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#9ca3af' }} />
                <Tooltip contentStyle={{ borderRadius: 8, fontSize: '0.8rem', border: '1px solid #e5e7eb' }} />
                <Bar dataKey="cantidad" radius={[6, 6, 0, 0]}>
                  {comparacion.map((_, i) => <Cell key={i} fill={i === 0 ? '#0e9f6e' : '#e02424'} />)}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 14 }}>
              {[
                { label: 'A tiempo', val: kpis.a_tiempo, color: '#0e9f6e' },
                { label: 'Retrasados', val: kpis.retrasados, color: '#e02424' },
              ].map(({ label, val, color }) => (
                <div key={label} style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <div style={{ width: 10, height: 10, borderRadius: 3, background: color, flexShrink: 0 }} />
                  <div>
                    <div style={{ fontSize: '1.4rem', fontWeight: 800, color, letterSpacing: '-0.03em', lineHeight: 1 }}>{val}</div>
                    <div style={{ fontSize: '0.7rem', color: '#9ca3af', marginTop: 2 }}>{label}</div>
                  </div>
                </div>
              ))}
              {kpis.total > 0 && (
                <div style={{ fontSize: '0.75rem', color: '#6b7280', borderTop: '1px solid #f3f4f6', paddingTop: 10 }}>
                  <strong style={{ color: '#0e9f6e', fontSize: '0.95rem' }}>
                    {((kpis.a_tiempo / kpis.total) * 100).toFixed(0)}%
                  </strong> cumplimiento
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="card" style={{ marginBottom: 24 }}>
        <h3 style={{ marginBottom: 16, fontSize: '0.82rem', fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Envíos por Sucursal de Origen</h3>
        <ResponsiveContainer width="100%" height={190}>
          <BarChart data={stats.por_sucursal} margin={{ left: -20 }}>
            <XAxis dataKey="ciudad" tick={{ fontSize: 11, fill: '#9ca3af' }} />
            <YAxis allowDecimals={false} tick={{ fontSize: 10, fill: '#9ca3af' }} />
            <Tooltip contentStyle={{ borderRadius: 8, fontSize: '0.8rem', border: '1px solid #e5e7eb' }} />
            <Bar dataKey="total_envios" fill="#4B2D8E" radius={[5, 5, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </div>

      <div className="card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 }}>
          <h3 style={{ fontSize: '0.82rem', fontWeight: 700, color: '#374151', textTransform: 'uppercase', letterSpacing: '0.05em' }}>Actividad Reciente</h3>
          <span style={{ fontSize: '0.72rem', color: '#9ca3af', fontWeight: 500 }}>Últimos 5 registros</span>
        </div>
        {actividadReciente.length === 0 ? (
          <div className="empty-state">Sin actividad registrada</div>
        ) : (
          <table>
            <thead>
              <tr>
                <th>Código</th>
                <th>Remitente → Destinatario</th>
                <th>Estado</th>
                <th>Registrado</th>
              </tr>
            </thead>
            <tbody>
              {actividadReciente.map(e => (
                <tr key={e.id_envio}>
                  <td>
                    <code style={{ fontSize: '0.75rem', background: '#f3f0fa', padding: '2px 8px', borderRadius: 5, color: '#4B2D8E', fontWeight: 700 }}>
                      {e.codigo_rastreo}
                    </code>
                  </td>
                  <td style={{ fontSize: '0.85rem' }}>
                    <span style={{ fontWeight: 600 }}>{e.remitente_nombre}</span>
                    <span style={{ color: '#d1d5db', margin: '0 8px', fontWeight: 300 }}>→</span>
                    <span style={{ fontWeight: 600 }}>{e.destinatario_nombre}</span>
                  </td>
                  <td><StatusBadge estado={e.estado_nombre} /></td>
                  <td style={{ fontSize: '0.78rem', color: '#9ca3af', fontWeight: 500 }}>{tiempoRelativo(e.fecha_registro)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
