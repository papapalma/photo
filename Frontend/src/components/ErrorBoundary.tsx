import React from 'react';

type Props = {
  children: React.ReactNode;
};

type State = {
  hasError: boolean;
  error?: Error | null;
  info?: string | null;
};

export default class ErrorBoundary extends React.Component<Props, State> {
  constructor(props: Props) {
    super(props);
    this.state = { hasError: false, error: null, info: null };
  }

  static getDerivedStateFromError(error: Error) {
    return { hasError: true, error };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo) {
    // Log to console (or send to remote monitoring)
    // Keep info small to avoid large payloads
    console.error('ErrorBoundary caught error:', error, info);
    this.setState({ info: info.componentStack });
  }

  handleRetry = () => {
    this.setState({ hasError: false, error: null, info: null });
    // optionally reload the page if desired
    // window.location.reload();
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="p-6">
          <div className="max-w-2xl mx-auto bg-white border rounded-lg p-6 shadow">
            <h3 className="text-lg font-semibold mb-2 text-red-700">Something went wrong</h3>
            <p className="text-sm text-gray-700 mb-4">An unexpected error occurred while rendering this page.</p>
            {this.state.error && (
              <pre className="text-xs text-gray-600 bg-gray-50 p-3 rounded overflow-auto mb-4">
                {String(this.state.error?.message)}
                {this.state.info ? '\n\n' + String(this.state.info) : ''}
              </pre>
            )}
            <div className="flex gap-3 justify-end">
              <button onClick={this.handleRetry} className="px-3 py-2 rounded bg-blue-600 text-white">Try again</button>
              <button onClick={() => window.location.reload()} className="px-3 py-2 rounded bg-gray-100">Reload page</button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children as any;
  }
}
