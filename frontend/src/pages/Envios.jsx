import { useState, useEffect, useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpDown, ArrowUp, ArrowDown, ChevronLeft, ChevronRight } from 'lucide-react';
import api from '../services/api';
import StatusBadge from '../components/StatusBadge';

const PAGE_SIZE = 12;

function diasRestantes(fechaEst, idEstado) {
  if (Number(idEstado) === 4) return null;
  if (!fechaEst) return null;
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0);
  const est = new Date(fechaEst); est.setHours(0, 0, 0, 0);
  return Math.round((est - hoy) / (1000 * 60 * 60 * 24));
}

function BadgeDias({ fechaEst, idEstado }) {
  const dias = diasRestantes(fechaEst, idEstado);
  if (Number(idEstado) === 4)
    return <span style={{ color: '#0e9f6e', fontSize: '0.78rem', fontWeight: 600 }}>Entregado</span>;
  if (dias === null) return <span style={{ color: '#d1d5db' }}>—</span>;
  if (dias < 0)
    return <span className="badge badge-retrasado">{Math.abs(dias)}d retrasado</span>;
  if (dias === 0)
    return <span style={{ color: '#c27803', fontSize: '0.78rem', fontWeight: 700 }}>Vence hoy</span>;
  return <span style={{ fontSize: '0.78rem', color: '#9ca3af' }}>{dias}d</span>;
}

function sortData(data, col, dir) {
  return [...data].sort((a, b) => {
    let va = a[col], vb = b[col];
    if (col === 'fecha_registro' || col === 'fecha_estimada_entrega') {
      va = va ? new Date(va).getTime() : 0;
      vb = vb ? new Date(vb).getTime() : 0;
    } else if (typeof va === 'string') {
      va = va?.toLowerCase() ?? '';
      vb = vb?.toLowerCase() ?? '';
    }
    if (va < vb) return dir === 'asc' ? -1 : 1;
    if (va > vb) return dir === 'asc' ? 1 : -1;
    return 0;
  });
}

function SortIcon({ col, sort }) {
  if (sort.col !== col) return <ArrowUpDown size={13} color="#d1d5db" />;
  return sort.dir === 'asc'
    ? <ArrowUp size={13} color="#4B2D8E" />
    : <ArrowDown size={13} color="#4B2D8E" />;
}

export default function Envios() {
  const [envios, setEnvios] = useState([]);
  const [sucursales, setSucursales] = useState([]);
  const [estados, setEstados] = useState([]);
  const [cargando, setCargando] = useState(true);
  const [busqueda, setBusqueda] = useState('');
  const [filtros, setFiltros] = useState({ sucursal: '', estado: '', desde: '', hasta: '' });
  const [sort, setSort] = useState({ col: 'fecha_registro', dir: 'desc' });
  const [pagina, setPagina] = useState(1);

  const cargar = () => {
    setCargando(true);
    const params = new URLSearchParams();
    if (filtros.sucursal) params.append('sucursal', filtros.sucursal);
    if (filtros.estado) params.append('estado', filtros.estado);
    if (filtros.desde) params.append('desde', filtros.desde);
    if (filtros.hasta) params.append('hasta', filtros.hasta);
    api.get(`/envios?${params}`).then(r => setEnvios(r.data)).finally(() => setCargando(false));
  };

  useEffect(() => {
    Promise.all([api.get('/sucursales'), api.get('/estados')])
      .then(([s, e]) => { setSucursales(s.data); setEstados(e.data); });
  }, []);

  useEffect(() => { cargar(); }, [filtros]);
  useEffect(() => { setPagina(1); }, [busqueda, filtros, sort]);

  const exportarCSV = () => {
    const params = new URLSearchParams(Object.fromEntries(Object.entries(filtros).filter(([, v]) => v)));
    window.open(`/api/reportes?${params}`, '_blank');
  };

  const limpiarFiltros = () => {
    setFiltros({ sucursal: '', estado: '', desde: '', hasta: '' });
    setBusqueda('');
  };

  const hayFiltros = busqueda || filtros.sucursal || filtros.estado || filtros.desde || filtros.hasta;

  const toggleSort = (col) => {
    setSort(s => s.col === col ? { col, dir: s.dir === 'asc' ? 'desc' : 'asc' } : { col, dir: 'asc' });
  };

  const enviosFiltrados = useMemo(() => {
    let lista = busqueda
      ? envios.filter(e => {
          const q = busqueda.toLowerCase();
          return e.remitente_nombre?.toLowerCase().includes(q)
            || e.destinatario_nombre?.toLowerCase().includes(q)
            || e.codigo_rastreo?.toLowerCase().includes(q);
        })
      : envios;
    return sortData(lista, sort.col, sort.dir);
  }, [envios, busqueda, sort]);

  const retrasados = useMemo(() =>
    enviosFiltrados.filter(e => {
      const d = diasRestantes(e.fecha_estimada_entrega, e.id_estado);
      return d !== null && d < 0;
    }).length
  , [enviosFiltrados]);

  const totalPaginas = Math.max(1, Math.ceil(enviosFiltrados.length / PAGE_SIZE));
  const paginados = enviosFiltrados.slice((pagina - 1) * PAGE_SIZE, pagina * PAGE_SIZE);

  const thStyle = (col) => ({
    cursor: 'pointer',
    userSelect: 'none',
    whiteSpace: 'nowrap',
  });

  const ThSort = ({ col, children }) => (
    <th style={thStyle(col)} onClick={() => toggleSort(col)}>
      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5 }}>
        {children} <SortIcon col={col} sort={sort} />
      </span>
    </th>
  );

  return (
    <div>
      <div className="page-header">
        <div>
          <h1>Gestión de Envíos</h1>
          <p className="page-header-sub">{enviosFiltrados.length} envíos encontrados</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <button className="btn btn-outline btn-sm no-print" onClick={exportarCSV}>Exportar CSV</button>
          <Link to="/envios/nuevo" className="btn btn-primary btn-sm">+ Nuevo Envío</Link>
        </div>
      </div>

      {/* Filtros */}
      <div className="card" style={{ marginBottom: 20, padding: '16px 20px' }}>
        <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr 1fr 1fr 1fr', gap: 12, alignItems: 'end' }}>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Buscar</label>
            <input
              type="text"
              placeholder="Remitente, destinatario o código ECO-..."
              value={busqueda}
              onChange={e => setBusqueda(e.target.value)}
            />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Sucursal</label>
            <select value={filtros.sucursal} onChange={e => setFiltros(f => ({ ...f, sucursal: e.target.value }))}>
              <option value="">Todas</option>
              {sucursales.map(s => <option key={s.id_sucursal} value={s.id_sucursal}>{s.ciudad}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Estado</label>
            <select value={filtros.estado} onChange={e => setFiltros(f => ({ ...f, estado: e.target.value }))}>
              <option value="">Todos</option>
              {estados.map(e => <option key={e.id_estado} value={e.id_estado}>{e.nombre}</option>)}
            </select>
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Desde</label>
            <input type="date" value={filtros.desde} onChange={e => setFiltros(f => ({ ...f, desde: e.target.value }))} />
          </div>
          <div className="form-group" style={{ marginBottom: 0 }}>
            <label>Hasta</label>
            <input type="date" value={filtros.hasta} onChange={e => setFiltros(f => ({ ...f, hasta: e.target.value }))} />
          </div>
        </div>
        {hayFiltros && (
          <div style={{ marginTop: 12 }}>
            <button className="btn btn-ghost btn-sm" onClick={limpiarFiltros}>Limpiar filtros</button>
          </div>
        )}
      </div>

      {retrasados > 0 && (
        <div style={{
          background: '#fef2f2', border: '1px solid #fca5a5',
          borderLeft: '4px solid #e02424', borderRadius: 8,
          padding: '10px 16px', marginBottom: 16,
          fontSize: '0.85rem', color: '#b91c1c', fontWeight: 500,
        }}>
          {retrasados} {retrasados === 1 ? 'envío retrasado' : 'envíos retrasados'} en la lista actual
        </div>
      )}

      <div className="card">
        {cargando ? <div className="spinner" /> : (
          <>
            {paginados.length === 0 ? (
              <div className="empty-state">No hay envíos con los filtros seleccionados</div>
            ) : (
              <table>
                <thead>
                  <tr>
                    <ThSort col="codigo_rastreo">Código</ThSort>
                    <ThSort col="remitente_nombre">Remitente</ThSort>
                    <ThSort col="destinatario_nombre">Destinatario</ThSort>
                    <th>Ruta</th>
                    <th>Servicio</th>
                    <th>Estado</th>
                    <ThSort col="fecha_estimada_entrega">Entrega est.</ThSort>
                    <th>Plazo</th>
                    <th></th>
                  </tr>
                </thead>
                <tbody>
                  {paginados.map(e => (
                    <tr key={e.id_envio}>
                      <td>
                        <code style={{
                          fontSize: '0.75rem', background: '#f3f0fa',
                          padding: '3px 8px', borderRadius: 5,
                          color: '#4B2D8E', fontWeight: 700,
                        }}>
                          {e.codigo_rastreo}
                        </code>
                      </td>
                      <td style={{ fontWeight: 500, fontSize: '0.855rem' }}>{e.remitente_nombre}</td>
                      <td style={{ fontWeight: 500, fontSize: '0.855rem' }}>{e.destinatario_nombre}</td>
                      <td style={{ fontSize: '0.78rem', color: '#9ca3af' }}>
                        {e.ciudad_origen} → {e.ciudad_destino}
                      </td>
                      <td>
                        <span style={{
                          fontSize: '0.72rem', fontWeight: 600, padding: '3px 8px',
                          borderRadius: 5, textTransform: 'capitalize',
                          background: e.tipo_servicio === 'express' ? '#fef3c7' : e.tipo_servicio === 'certificado' ? '#e0f2fe' : '#f3f4f6',
                          color: e.tipo_servicio === 'express' ? '#92400e' : e.tipo_servicio === 'certificado' ? '#075985' : '#374151',
                        }}>
                          {e.tipo_servicio}
                        </span>
                      </td>
                      <td><StatusBadge estado={e.estado_nombre} /></td>
                      <td style={{ fontSize: '0.78rem', color: '#9ca3af' }}>
                        {e.fecha_estimada_entrega ? new Date(e.fecha_estimada_entrega).toLocaleDateString('es-BO') : '—'}
                      </td>
                      <td><BadgeDias fechaEst={e.fecha_estimada_entrega} idEstado={e.id_estado} /></td>
                      <td>
                        <Link to={`/envios/${e.id_envio}`} className="btn btn-outline btn-sm">Ver</Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}

            {/* Paginación */}
            {totalPaginas > 1 && (
              <div style={{
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                marginTop: 16, paddingTop: 16, borderTop: '1px solid #f3f4f6',
              }}>
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => setPagina(p => Math.max(1, p - 1))}
                  disabled={pagina === 1}
                  style={{ display: 'flex', alignItems: 'center', gap: 4 }}
                >
                  <ChevronLeft size={14} /> Anterior
                </button>
                <span style={{ fontSize: '0.82rem', color: '#6b7280', fontWeight: 500 }}>
                  Página {pagina} de {totalPaginas}
                  <span style={{ color: '#d1d5db', margin: '0 6px' }}>·</span>
                  {enviosFiltrados.length} total
                </span>
                <button
                  className="btn btn-outline btn-sm"
                  onClick={() => setPagina(p => Math.min(totalPaginas, p + 1))}
                  disabled={pagina === totalPaginas}
                  style={{ display: 'flex', alignItems: 'center', gap: 4 }}
                >
                  Siguiente <ChevronRight size={14} />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
