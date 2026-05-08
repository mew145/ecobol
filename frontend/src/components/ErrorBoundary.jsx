import { Component } from 'react';

export default class ErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, info) {
    console.error('[ErrorBoundary]', error.message, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#f5f3fa',
          flexDirection: 'column',
          gap: 20,
          padding: 32,
          textAlign: 'center',
        }}>
          <div style={{
            width: 64, height: 64, borderRadius: '50%',
            background: '#fee2e2', display: 'flex',
            alignItems: 'center', justifyContent: 'center',
            fontSize: '1.8rem',
          }}>!</div>
          <h2 style={{ color: '#4B2D8E', margin: 0, fontSize: '1.4rem' }}>
            Ocurrió un error inesperado
          </h2>
          <p style={{ color: '#6b7280', maxWidth: 440, margin: 0, fontSize: '0.9rem' }}>
            {this.state.error?.message || 'La aplicación encontró un problema. Intenta recargar la página.'}
          </p>
          <div style={{ display: 'flex', gap: 12 }}>
            <button
              className="btn btn-outline"
              onClick={() => this.setState({ hasError: false, error: null })}
            >
              Reintentar
            </button>
            <button
              className="btn btn-primary"
              onClick={() => { this.setState({ hasError: false, error: null }); window.location.href = '/dashboard'; }}
            >
              Volver al Dashboard
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
