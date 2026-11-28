import { Component, type ComponentChildren } from 'preact';

interface Props {
  onHome: () => void;
  children: ComponentChildren;
}

/**
 * Catches a crash while drawing a screen (a rules or board bug) and offers a way home
 * instead of a blank page. A game that crashes can be deleted from the Resume list.
 */
export class ErrorBoundary extends Component<Props, { error: unknown }> {
  state = { error: null as unknown };

  componentDidCatch(error: unknown) {
    console.error(error);
    this.setState({ error });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div class="screen">
        <h1>Oops, something went wrong</h1>
        <p class="hint">{String((this.state.error as Error)?.message ?? this.state.error)}</p>
        <button class="btn btn--primary btn--lg" onClick={this.props.onHome}>Back to home</button>
      </div>
    );
  }
}
