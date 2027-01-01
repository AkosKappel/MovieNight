/**
 * Whom a rate limit counts: the address, or for IPv6 its /64 network, because a visitor usually
 * has all addresses of one.
 */
export function networkOf(address: string) {
  if (!address.includes(':') || address.includes('.')) return address
  const [start = [], end] = address
    .split('::')
    .map((part) => (part ? part.split(':') : []))
  const zeros = end
    ? Array<string>(8 - start.length - end.length).fill('0')
    : []
  return [...start, ...zeros, ...(end ?? [])].slice(0, 4).join(':')
}
