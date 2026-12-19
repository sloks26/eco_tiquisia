import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error): void {
    console.error('[ErrorBoundary]', error.message);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div
          className="container"
          style={{ paddingBlock: '4rem', textAlign: 'center', maxWidth: '520px' }}
        >
          <h2 style={{ color: 'var(--verde-bosque)', marginBottom: '0.75rem' }}>
            Algo salió mal al cargar esta sección
          </h2>
          <p style={{ color: 'var(--texto-suave)', marginBottom: '1.5rem' }}>
            Intenta recargar la página para continuar navegando en Eco Tiquicia.
          </p>
          <button type="button" className="btn-primary" onClick={() => window.location.reload()}>
            Recargar página
          </button>
        </div>
      );
    }

    return this.props.children;
  }
}
