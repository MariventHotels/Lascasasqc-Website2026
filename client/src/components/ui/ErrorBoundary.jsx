import { Component } from 'react';

class ErrorBoundary extends Component {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return <main className="error-state"><h1>We could not load this page</h1><p>Please refresh and try again.</p></main>;
    }
    return this.props.children;
  }
}

export default ErrorBoundary;
