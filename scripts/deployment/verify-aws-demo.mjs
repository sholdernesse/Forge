// Run after deploying the exercise-only demo: node scripts/deployment/verify-aws-demo.mjs https://<branch>.<app>.amplifyapp.com
import { pathToFileURL } from 'node:url';

export async function verifyDemo(input, fetchPage = fetch) {
  const url = new URL(input);
  if (url.protocol !== 'https:' || !url.hostname.endsWith('.amplifyapp.com') ||
      url.username || url.password || url.port || url.pathname !== '/' || url.search || url.hash) {
    throw new Error('Provide the generated Amplify HTTPS origin, without a path or query.');
  }

  async function read(target) {
    const response = await fetchPage(target, { redirect: 'error', signal: AbortSignal.timeout(10_000) });
    if (!response.ok) throw new Error('HTTP ' + response.status + ' for ' + target.pathname);
    return response;
  }

  const page = await read(url);
  const headers = page.headers;
  const csp = (headers.get('content-security-policy') ?? '').split(';').map(part => part.trim());
  for (const directive of ["default-src 'self'", "connect-src 'none'", "object-src 'none'",
    "base-uri 'none'", "form-action 'none'", "frame-ancestors 'none'"]) {
    if (!csp.includes(directive)) throw new Error('Missing CSP directive: ' + directive);
  }
  for (const [name, expected] of Object.entries({
    'x-content-type-options': 'nosniff',
    'referrer-policy': 'no-referrer',
    'x-frame-options': 'deny',
  })) {
    if (headers.get(name)?.toLowerCase() !== expected) throw new Error('Missing or unexpected ' + name);
  }
  if (!headers.get('content-type')?.startsWith('text/html')) throw new Error('Expected an HTML entry page.');
  const html = await page.text();
  if (!html.includes('<title>Forge Preview</title>')) throw new Error('Expected the Forge preview page.');

  const assets = [...html.matchAll(/<(?:script|link)\b[^>]*\b(?:src|href)="([^"]+)"/gi)]
    .map(match => new URL(match[1], url));
  if (!assets.some(asset => asset.pathname.endsWith('.js')) ||
      !assets.some(asset => asset.pathname.endsWith('.css'))) throw new Error('Expected JS and CSS bundles.');

  for (const asset of assets) {
    if (asset.origin !== url.origin) throw new Error('Unexpected external entry asset.');
    const response = await read(asset);
    try {
      const type = response.headers.get('content-type')?.split(';')[0].trim() ?? '';
      if ((asset.pathname.endsWith('.js') && !/^(?:text|application)\/(?:javascript|ecmascript)$/.test(type)) ||
          (asset.pathname.endsWith('.css') && type !== 'text/css')) {
        throw new Error('Unexpected content type for ' + asset.pathname + ': ' + type);
      }
    } finally {
      await response.body?.cancel();
    }
  }
  return { origin: url.origin, entryAssets: assets.length };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const result = await verifyDemo(process.argv[2]);
    console.log('Verified Forge demo headers and ' + result.entryAssets + ' entry assets at ' + result.origin);
  } catch (error) {
    console.error('Forge demo check failed: ' + error.message);
    process.exitCode = 1;
  }
}
