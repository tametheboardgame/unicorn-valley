import type { SaveGame } from '../save/saveSchema';

export function formatArcadeTicketBalance(save: SaveGame | null): string {
  const tickets = save?.activities.starlightArcade?.tickets ?? 0;
  return `${tickets.toLocaleString('en-GB')} arcade ${tickets === 1 ? 'ticket' : 'tickets'}`;
}
