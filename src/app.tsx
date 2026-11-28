import { useEffect, useRef, useState } from 'preact/hooks';
import type { AnyGame } from './core/types';
import { newSave, type SavedGame } from './core/storage';
import { enterFullscreen } from './core/device';
import { saveOptions } from './core/replay';
import { getGame } from './games';
import { ErrorBoundary } from './shell/ErrorBoundary';
import { Home } from './shell/Home';
import { Setup } from './shell/Setup';
import { Profiles } from './shell/Profiles';
import { BACK_EVENT, GameHost } from './shell/GameHost';

type Route =
  | { screen: 'home' }
  | { screen: 'profiles' }
  | { screen: 'setup'; game: AnyGame }
  | { screen: 'play'; game: AnyGame; save: SavedGame; showTutorial?: boolean };

export function App() {
  const [route, setRoute] = useState<Route>({ screen: 'home' });
  const routeRef = useRef(route);
  routeRef.current = route;
  const nav = useBackGuard(routeRef, () => setRoute({ screen: 'home' }));

  const home = () => nav.leave(() => setRoute({ screen: 'home' }));

  // Keyed by screen (and save) so a crash on one screen is forgotten after navigating away.
  const key = route.screen === 'play' ? route.save.id : route.screen;
  return (
    <ErrorBoundary key={key} onHome={home}>
      <Screen route={route} setRoute={setRoute} home={home} />
    </ErrorBoundary>
  );
}

function Screen({ route, setRoute, home }: { route: Route; setRoute: (r: Route) => void; home: () => void }) {
  switch (route.screen) {
    case 'home':
      return (
        <Home
          onPick={(game) => setRoute({ screen: 'setup', game })}
          onProfiles={() => setRoute({ screen: 'profiles' })}
          onResume={(save) => {
            const game = getGame(save.gameId);
            if (!game) return;
            enterFullscreen();
            setRoute({ screen: 'play', game, save });
          }}
        />
      );
    case 'profiles':
      return <Profiles onBack={home} />;
    case 'setup':
      return (
        <Setup
          game={route.game}
          onBack={home}
          onStart={(players, options, showTutorial) => {
            enterFullscreen();
            setRoute({ screen: 'play', game: route.game, save: newSave(route.game, options, players), showTutorial });
          }}
        />
      );
    case 'play': {
      const { game, save } = route;
      // Rematch: same players and options; rotate order so a different player starts.
      const rematch = () => {
        const players = [...save.players.slice(1), save.players[0]];
        const base = saveOptions(game, save);
        const options = game.prepareOptions ? game.prepareOptions(base) : base;
        setRoute({ screen: 'play', game, save: newSave(game, options, players) });
      };
      return (
        <GameHost key={save.id} game={game} save={save} showTutorial={route.showTutorial} onHome={home} onRematch={rematch} />
      );
    }
  }
}

/**
 * Android back button / edge-swipe handling. Off the home screen we keep one extra
 * history entry so "back" doesn't close the app:
 *  - in setup, back returns home;
 *  - in a game, back never leaves (a stray edge swipe at the table shouldn't end the game);
 *    it opens/closes the in-game menu instead (GameHost listens for BACK_EVENT).
 */
function useBackGuard(routeRef: { current: Route }, goHome: () => void) {
  const guarded = useRef(false);
  const ignoreNextPop = useRef(false);
  const screen = routeRef.current.screen;

  useEffect(() => {
    if (screen !== 'home' && !guarded.current) {
      history.pushState({ guard: true }, '');
      guarded.current = true;
    }
  }, [screen]);

  useEffect(() => {
    const onPop = () => {
      guarded.current = false;
      if (ignoreNextPop.current) {
        ignoreNextPop.current = false;
        return;
      }
      if (routeRef.current.screen === 'play') {
        history.pushState({ guard: true }, '');
        guarded.current = true;
        dispatchEvent(new Event(BACK_EVENT));
      } else {
        goHome();
      }
    };
    addEventListener('popstate', onPop);
    return () => removeEventListener('popstate', onPop);
  }, []);

  return {
    /** Navigate home from the UI, consuming the guard entry so history stays balanced. */
    leave(go: () => void) {
      if (guarded.current) {
        ignoreNextPop.current = true;
        history.back();
      }
      go();
    },
  };
}
