import { Component, type ReactNode } from 'react';
import { i18n } from '../i18n';

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  override state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      <main role="alert" className="mx-auto max-w-xl px-6 py-24">
        <h1 className="text-2xl font-semibold">{i18n.t('errors.unexpectedTitle')}</h1>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 rounded-md bg-aviation-600 px-4 py-2 text-white hover:bg-aviation-700"
        >
          {i18n.t('errors.reload')}
        </button>
      </main>
    );
  }
}
