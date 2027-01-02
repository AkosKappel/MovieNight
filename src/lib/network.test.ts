import { expect, test } from 'vitest'

import { networkOf } from './network'

test('counts IPv4 by address and IPv6 by network', () => {
  expect(networkOf('203.0.113.7')).toBe('203.0.113.7')
  expect(networkOf('::ffff:203.0.113.7')).toBe('::ffff:203.0.113.7')
  expect(networkOf('2001:db8:1:2:a:b:c:d')).toBe('2001:db8:1:2')
  expect(networkOf('2001:db8:1:2::9')).toBe('2001:db8:1:2')
  expect(networkOf('2001:db8::1')).toBe('2001:db8:0:0')
  expect(networkOf('local')).toBe('local')
})
