import {
  decodeAndTrim,
  parseBoolOrPresence,
  parseQueryStringNormalized,
  parseUrlLike,
  stripUriScheme,
} from './helpers'

/**
 * An embedded Tailscale node has no server or port: the Core runs its own tsnet
 * stack and dials the network itself, so the URI carries node identity only.
 *
 * The auth key is a credential, so it stays in the query rather than the path and
 * is never folded into the display name.
 */
export function URI_Tailscale(line: string): IProxyTailscaleConfig {
  const afterScheme = stripUriScheme(
    line,
    ['tailscale', 'ts'],
    'Invalid tailscale uri',
  )
  if (!afterScheme) {
    throw new Error('Invalid tailscale uri')
  }
  const {
    host: hostname,
    query: addons,
    fragment: nameRaw,
  } = parseUrlLike(afterScheme, { errorMessage: 'Invalid tailscale uri' })

  const decodedName = decodeAndTrim(nameRaw)
  const name = decodedName ?? (hostname || 'Tailscale')

  const proxy: IProxyTailscaleConfig = {
    type: 'tailscale',
    name,
  }

  const params = parseQueryStringNormalized(addons)
  for (const [key, value] of Object.entries(params)) {
    switch (key) {
      case 'auth-key':
        proxy['auth-key'] = value
        break
      case 'control-url':
        proxy['control-url'] = value
        break
      case 'state-dir':
        proxy['state-dir'] = value
        break
      case 'ephemeral':
        proxy.ephemeral = parseBoolOrPresence(value)
        break
      case 'udp':
        proxy.udp = parseBoolOrPresence(value)
        break
      case 'accept-routes':
        proxy['accept-routes'] = parseBoolOrPresence(value)
        break
      case 'exit-node':
        proxy['exit-node'] = value
        break
      case 'exit-node-allow-lan-access':
        proxy['exit-node-allow-lan-access'] = parseBoolOrPresence(value)
        break
      default:
        break
    }
  }

  if (hostname) {
    proxy.hostname = hostname
  }

  return proxy
}
