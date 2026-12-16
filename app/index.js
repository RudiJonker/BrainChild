// Players screen (home). Placeholder for now: built properly in step 2.

import Placeholder from '../src/components/Placeholder';

export default function PlayersScreen() {
  return (
    <Placeholder
      label="BRAIN CHILD"
      title="Who's playing?"
      links={[
        { href: '/game', text: 'Start game' },
        { href: '/leaderboard', text: 'Leaderboard' },
        { href: '/settings', text: 'Settings' },
      ]}
    />
  );
}
