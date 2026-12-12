import { describe, expect, test } from 'vitest'

import { URI_Tailscale } from './tailscale'

describe('tailscale uri', () => {
  test('keeps the auth key out of the display name', () => {
    // A node URI carries a credential in the query, and the name is what the GUI
    // shows and writes into the profile, so the key must not leak into it.
    const proxy = URI_Tailscale(
      'tailscale://home-lan?auth-key=tskey-auth-secret#Home',
    )

    expect(proxy).toEqual({
      type: 'tailscale',
      name: 'Home',
      hostname: 'home-lan',
      'auth-key': 'tskey-auth-secret',
    })
  })

  test('reads the node options the Core understands', () => {
    const proxy = URI_Tailscale(
      'ts://node?exit_node=100.64.0.1&ephemeral=1&accept_routes=false&udp=true',
    )

    expect(proxy['exit-node']).toBe('100.64.0.1')
    expect(proxy.ephemeral).toBe(true)
    expect(proxy['accept-routes']).toBe(false)
    expect(proxy.udp).toBe(true)
  })

  test('falls back to the hostname when no fragment names the node', () => {
    const proxy = URI_Tailscale('tailscale://home-lan')

    expect(proxy.name).toBe('home-lan')
  })

  test('rejects a uri with no scheme', () => {
    expect(() => URI_Tailscale('home-lan')).toThrow('Invalid tailscale uri')
  })
})
