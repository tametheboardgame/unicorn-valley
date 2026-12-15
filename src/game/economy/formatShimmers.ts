/** The wallet uses Shimmers. Arcade tickets and trail collectibles are separate. */
export function formatShimmers(amount: number, qualifier: '' | 'more' = ''): string {
  return `${amount}${qualifier ? ' more' : ''} ${amount === 1 ? 'Shimmer' : 'Shimmers'}`;
}
