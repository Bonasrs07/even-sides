/**
 * The whole draw lives in the address, after the #. Browsers never send that part to a server,
 * so sharing a draw does not hand the names to anyone but the person who opens the link.
 */
export interface Shared {
  word: string;
  list: string;
}

export const toHash = ({ word, list }: Shared): string => `#${new URLSearchParams({ word, list })}`;

export function fromHash(hash: string): Shared | null {
  const parts = new URLSearchParams(hash.replace(/^#/, ''));
  const word = parts.get('word');
  const list = parts.get('list');
  return word === null || list === null ? null : { word, list };
}
