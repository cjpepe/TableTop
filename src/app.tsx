import { useState } from 'preact/hooks';
import type { AnyGame } from './core/types';
import { newSave, type SavedGame } from './core/storage';
import { getGame } from './games';
import { Home } from './shell/Home';
import { Setup } from './shell/Setup';
import { GameHost } from './shell/GameHost';

type Route =
  | { screen: 'home' }
  | { screen: 'setup'; game: AnyGame }
  | { screen: 'play'; game: AnyGame; save: SavedGame };

export function App() {
  const [route, setRoute] = useState<Route>({ screen: 'home' });
  const home = () => setRoute({ screen: 'home' });

  switch (route.screen) {
    case 'home':
      return (
        <Home
          onPick={(game) => setRoute({ screen: 'setup', game })}
          onResume={(save) => {
            const game = getGame(save.gameId);
            if (game) setRoute({ screen: 'play', game, save });
          }}
        />
      );
    case 'setup':
      return (
        <Setup
          game={route.game}
          onBack={home}
          onStart={(players, options) =>
            setRoute({ screen: 'play', game: route.game, save: newSave(route.game.id, options, players) })
          }
        />
      );
    case 'play': {
      const { game, save } = route;
      // Rematch: same players and options; rotate order so a different player starts.
      const rematch = () => {
        const players = [...save.players.slice(1), save.players[0]];
        setRoute({ screen: 'play', game, save: newSave(game.id, save.options, players) });
      };
      return <GameHost key={save.id} game={game} save={save} onHome={home} onRematch={rematch} />;
    }
  }
}
