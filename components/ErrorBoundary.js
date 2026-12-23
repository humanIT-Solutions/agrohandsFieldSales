import { Component } from "react";

/**
 * Last-resort guard so a render crash shows a recoverable screen instead of a
 * blank white page on the farmer's phone.
 *
 * Copy is intentionally not translated: if the i18n provider is what threw,
 * `t()` would throw again inside the fallback.
 */
export default class ErrorBoundary extends Component {
  state = { error: null };

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidCatch(error, info) {
    // Kept as console output for now — this is the hook point for a real
    // error-reporting service when one is wired up.
    console.error("Unhandled UI error:", error, info?.componentStack);
  }

  render() {
    if (!this.state.error) return this.props.children;

    return (
      <div className="err-boundary">
        <div className="err-boundary-icon">🌱</div>
        <h1>Something went wrong</h1>
        <p>The app hit an unexpected problem. Your saved data is safe.</p>
        <div className="err-boundary-actions">
          <button type="button" onClick={() => this.setState({ error: null })}>
            Try again
          </button>
          <button
            type="button"
            className="secondary"
            onClick={() => { window.location.href = "/"; }}
          >
            Go home
          </button>
        </div>
      </div>
    );
  }
}
