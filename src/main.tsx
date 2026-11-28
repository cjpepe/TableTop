import { render } from 'preact';
import { registerSW } from 'virtual:pwa-register';
import './theme'; // applies theme.json before the first render
import './styles.css'; // shared styles first, so each game's board.css can build on them
import { App } from './app';

registerSW({ immediate: true });

render(<App />, document.getElementById('app')!);

// Style editor: dev server only, never shipped in the build.
if (import.meta.env.DEV) {
  import('./theme/ThemeEditor').then((m) => m.mountThemeEditor());
}
