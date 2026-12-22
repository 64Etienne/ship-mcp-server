#!/usr/bin/env node
// Checks the public, unauthenticated surface of a remote MCP server.
// Usage: node check-mcp.mjs https://mcp.example.com/mcp [--json]
// Needs Node 18 or later. No dependencies.
//
// It sends only: GET requests, and POST "initialize" without a token.
// It never registers a client, never starts a sign-in and never calls a tool.
// It prints statuses and metadata values, never response bodies or cookies.
import dns from 'node:dns/promises';
import { BlockList, isIP } from 'node:net';
import http from 'node:http';
import https from 'node:https';

const TIMEOUT = 10_000; // Claude allows 10 s for discovery, registration and token requests.
const MAX_BODY = 256 * 1024;
const args = process.argv.slice(2);
const asJson = args.includes('--json');
const target = args.find((a) => !a.startsWith('--'));

const results = [];
const add = (level, name, detail = '', fix = '') => results.push({ level, name, detail: clean(detail), fix });
const pass = (n, d) => add('PASS', n, d);
const warn = (n, d, f) => add('WARN', n, d, f);
const fail = (n, d, f) => add('FAIL', n, d, f);
const info = (n, d) => add('INFO', n, d);

// Text from the server is untrusted: drop control characters (terminal escapes) and cap the length.
function clean(value) {
  return String(value ?? '').replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2066-\u2069]/g, '').slice(0, 300);
}

// The server chooses some of the addresses that we read next (metadata, issuer, icon). It must not be able to point this
// script at the machine or the private network it runs on. So private and reserved addresses are refused at connection time,
// on the address actually used, which also covers DNS rebinding. They are allowed only when the target itself is local.
const PRIVATE = new BlockList();
for (const [net, bits] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.0.2.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['198.51.100.0', 24], ['203.0.113.0', 24], ['224.0.0.0', 3]]) PRIVATE.addSubnet(net, bits, 'ipv4');
const PUBLIC_V6 = new BlockList(), RESERVED_V6 = new BlockList();
PUBLIC_V6.addSubnet('2000::', 3, 'ipv6'); // global unicast; everything else is refused
for (const [net, bits] of [['2001::', 23], ['2001:db8::', 32], ['2002::', 16], ['3fff::', 20]]) RESERVED_V6.addSubnet(net, bits, 'ipv6');
const isPrivate = (ip) => (isIP(ip) === 4 ? PRIVATE.check(ip, 'ipv4') : !PUBLIC_V6.check(ip, 'ipv6') || RESERVED_V6.check(ip, 'ipv6'));
const bareHost = (h) => h.replace(/^\[|\]$/g, '');
const targetIsLocal = () => { const t = url(target); return !!t && isLocal(t.hostname); };

function guardedLookup(hostname, options, done) {
  dns.lookup(hostname, { all: true, family: options.family || 0 }).then((found) => {
    if (!found.length || found.some((x) => isPrivate(x.address))) return done(new Error('refused: private or reserved address'));
    return options.all ? done(null, found) : done(null, found[0].address, found[0].family);
  }, done);
}

function request(address, { method = 'GET', headers = {}, body } = {}) {
  const started = Date.now();
  const none = (error) => ({ ok: false, status: 0, headers: new Headers(), type: '', text: '', ms: Date.now() - started, error });
  const u = url(address), open = targetIsLocal();
  if (!u || !['https:', 'http:'].includes(u.protocol)) return Promise.resolve(none('refused: not a web address'));
  if (!open && u.protocol !== 'https:' && u.origin !== url(target)?.origin) return Promise.resolve(none('refused: not https'));
  if (!open && isIP(bareHost(u.hostname)) && isPrivate(bareHost(u.hostname))) return Promise.resolve(none('refused: private or reserved address'));
  return new Promise((resolve) => {
    const req = (u.protocol === 'https:' ? https : http).request(u, {
      method, headers: { 'user-agent': 'check-mcp/0.1', ...headers, ...(body ? { 'content-length': Buffer.byteLength(body) } : {}) },
      signal: AbortSignal.timeout(TIMEOUT), ...(open ? {} : { lookup: guardedLookup }),
    }, (res) => {
      const h = new Headers();
      for (let i = 0; i < res.rawHeaders.length; i += 2) { try { h.append(res.rawHeaders[i], res.rawHeaders[i + 1]); } catch { /* invalid header: ignored */ } }
      const type = (h.get('content-type') || '').toLowerCase(), chunks = [];
      let size = 0, sent = false;
      const end = () => { if (sent) return; sent = true; resolve({ ok: true, status: res.statusCode, headers: h, type, text: Buffer.concat(chunks).toString('utf8'), ms: Date.now() - started }); res.destroy(); };
      if (type.includes('event-stream')) return end();
      res.on('data', (c) => { chunks.push(c); size += c.length; if (size > MAX_BODY) end(); });
      res.on('end', end);
      res.on('error', (e) => { if (!sent) { sent = true; resolve(none(e.code || e.message)); } });
    });
    req.on('error', (e) => resolve(none(e.name === 'TimeoutError' || e.name === 'AbortError' ? `no answer within ${TIMEOUT / 1000} s` : e.code || e.message)));
    req.end(body);
  });
}

function parseObject(r) {
  if (r.status !== 200) return null;
  try {
    const v = JSON.parse(r.text);
    return v && typeof v === 'object' && !Array.isArray(v) ? v : null;
  } catch { return null; }
}

const list = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === 'string') : []);
const answer = (r) => (r.ok ? `HTTP ${r.status}` : r.error);
const url = (v) => { try { return new URL(v); } catch { return null; } };
const isLocal = (host) => ['localhost', '127.0.0.1', '[::1]'].includes(host);

function initialize(endpoint, extra = {}) {
  return request(endpoint, {
    method: 'POST',
    headers: { 'content-type': 'application/json', accept: 'application/json, text/event-stream', ...extra },
    body: JSON.stringify({
      jsonrpc: '2.0', id: 1, method: 'initialize',
      params: { protocolVersion: '2025-11-25', capabilities: {}, clientInfo: { name: 'check-mcp', version: '0.1.0' } },
    }),
  });
}

// Reads one auth-param of a Bearer challenge, quoted or not.
function challengeParam(header, name) {
  const m = new RegExp(`(?:^|[\\s,])${name}\\s*=\\s*(?:"([^"]*)"|([^\\s,]+))`, 'i').exec(header);
  return m ? m[1] ?? m[2] : null;
}

async function checkAddress(u) {
  if (u.protocol === 'https:') pass('HTTPS URL');
  else fail('HTTPS URL', u.protocol, 'Serve the endpoint over https with a valid certificate.');
  if (isLocal(u.hostname)) { info('Public address', 'local server, network checks skipped'); return; }
  if (u.port) warn('Port', `the URL uses port ${u.port}`, 'Claude reaches connectors on port 443. Put the server behind a proxy on 443.');
  if (isIP(u.hostname.replace(/^\[|\]$/g, ''))) { warn('Hostname', 'the URL uses a bare IP address', 'Use a hostname on a domain you own. Directories need one to prove ownership.'); return; }
  try {
    const v4 = await dns.resolve4(u.hostname);
    const bad = v4.filter(isPrivate);
    if (bad.length) fail('Public IPv4 address', `${bad.length} of ${v4.length} A records are private or reserved`, 'Every A record must point to a public address.');
    else pass('Public IPv4 address', `${v4.length} A record(s)`);
  } catch (e) {
    fail('Public IPv4 address', e.code || e.message, 'Add an A record. Claude connects to connectors over IPv4.');
  }
}

async function checkEndpoint(u) {
  const r = await initialize(u.href);
  if (!r.ok) { fail('Endpoint answers', r.error, 'Check DNS, the certificate, the firewall and the proxy. Try curl -i from another network.'); return null; }
  if (r.status >= 300 && r.status < 400) {
    fail('Endpoint answers', `HTTP ${r.status} redirect to ${url(new URL(r.headers.get('location') || '/', u))?.origin}`, 'Publish the final URL. A redirect to another host drops the Authorization header.');
    return null;
  }
  if (r.status === 401) pass('Unauthenticated request gets 401', `${r.ms} ms`);
  else if (r.status === 200) {
    info('No sign-in asked at connection', 'the server accepted "initialize" without a token');
    if (r.headers.get('www-authenticate')) warn('WWW-Authenticate on a 200', 'clients ignore it there', 'Send the header with status 401.');
  } else if (r.status === 403) fail('Unauthenticated request gets 401', 'HTTP 403', 'Return 401 with WWW-Authenticate. If a firewall answered, let the client address ranges through.');
  else if (r.status === 400) warn('Unauthenticated request gets 401', 'HTTP 400', 'Check the token before you validate the protocol message. If the server only speaks 2026-07-28, clients of earlier versions cannot connect.');
  else fail('Unauthenticated request gets 401', `HTTP ${r.status}`, 'POST to this path must reach the MCP handler, and answer 401 when there is no valid token.');
  return r;
}

async function checkOrigin(u) {
  const r = await initialize(u.href, { origin: 'https://origin-check.invalid' });
  if (r.status === 403) pass('Foreign Origin header refused', 'HTTP 403');
  else warn('Foreign Origin header refused', answer(r), 'The spec asks servers to validate Origin and answer 403 when it is present and not allowed. Check it before the token.');
}

async function checkResourceMetadata(u, first) {
  const header = first.headers.get('www-authenticate') || '';
  const needsAuth = first.status === 401;
  const pointed = challengeParam(header, 'resource_metadata');
  if (needsAuth) {
    if (!header) warn('WWW-Authenticate header', 'missing', 'Add: WWW-Authenticate: Bearer resource_metadata="https://host/.well-known/oauth-protected-resource/path"');
    else if (!/^\s*bearer\b/i.test(header)) warn('WWW-Authenticate header', 'not a Bearer challenge', 'Use the Bearer scheme.');
    else if (!pointed) warn('WWW-Authenticate header', 'Bearer, without resource_metadata', 'Add resource_metadata with the full URL of the metadata document.');
    else pass('WWW-Authenticate header', `Bearer, resource_metadata=${pointed}`);
    if (header && !challengeParam(header, 'scope')) info('Scope in the challenge', 'absent: clients will ask for every scope in scopes_supported');
  }
  const path = u.pathname === '/' ? '' : u.pathname.replace(/\/$/, '');
  const wellKnown = [`${u.origin}/.well-known/oauth-protected-resource${path}`];
  if (path) wellKnown.push(`${u.origin}/.well-known/oauth-protected-resource`);
  const candidates = [...new Set([url(pointed)?.href, ...wellKnown].filter(Boolean))];
  let doc = null, from = '';
  for (const c of candidates) {
    const r = await request(c, { headers: { accept: 'application/json' } });
    const parsed = parseObject(r);
    if (parsed && !doc) { doc = parsed; from = c; }
    if (!parsed && c === url(pointed)?.href) fail('Metadata named by the 401', answer(r), 'The URL in resource_metadata must return the JSON document with status 200.');
    if (!parsed && c === wellKnown[0] && c !== url(pointed)?.href && needsAuth) warn('Metadata at the path-based well-known URL', answer(r), `Also serve it at ${wellKnown[0]}`);
  }
  if (!doc) {
    if (needsAuth) fail('Protected resource metadata', 'not found', `Serve RFC 9728 metadata at ${wellKnown[0]}`);
    else info('Protected resource metadata', 'not found, which is fine for a server without accounts');
    return null;
  }
  pass('Protected resource metadata', from);
  if (doc.resource === target) pass('resource matches the server URL', doc.resource);
  else fail('resource matches the server URL', `resource is ${doc.resource}`, `Set resource to exactly ${target}, the URL people paste.`);
  const servers = list(doc.authorization_servers);
  if (!servers.length) { fail('authorization_servers', 'empty or missing', 'List at least one issuer URL.'); return null; }
  if (servers.length > 1) warn('authorization_servers', `${servers.length} entries`, 'Claude uses only the first entry. Put the right one first.');
  else pass('authorization_servers', servers[0]);
  if (list(doc.scopes_supported).includes('offline_access')) warn('offline_access in resource metadata', 'listed', 'List it in the authorization server metadata only.');
  return servers[0];
}

function authorizationMetadataUrls(issuer) {
  const i = new URL(issuer);
  const path = i.pathname === '/' ? '' : i.pathname.replace(/\/$/, '');
  return path
    ? [`${i.origin}/.well-known/oauth-authorization-server${path}`, `${i.origin}/.well-known/openid-configuration${path}`, `${i.origin}${path}/.well-known/openid-configuration`]
    : [`${i.origin}/.well-known/oauth-authorization-server`, `${i.origin}/.well-known/openid-configuration`];
}

async function checkAuthorizationServer(issuer) {
  if (!url(issuer)) { fail('Authorization server metadata', `${issuer} is not a URL`, 'Use the issuer URL.'); return; }
  let doc = null, from = '', ms = 0;
  for (const c of authorizationMetadataUrls(issuer)) {
    const r = await request(c, { headers: { accept: 'application/json' } });
    doc = parseObject(r);
    if (doc) { from = c; ms = r.ms; break; }
  }
  if (!doc) { fail('Authorization server metadata', 'not found', `Serve RFC 8414 metadata at ${authorizationMetadataUrls(issuer)[0]}`); return; }
  pass('Authorization server metadata', `${from} (${ms} ms)`);

  if (doc.issuer === issuer) pass('issuer matches', doc.issuer);
  else fail('issuer matches', `metadata says ${doc.issuer}, resource metadata says ${issuer}`, 'The two strings must be identical, including any trailing slash.');

  for (const key of ['authorization_endpoint', 'token_endpoint']) {
    const e = url(doc[key]);
    if (e && (e.protocol === 'https:' || isLocal(e.hostname))) pass(key, doc[key]);
    else fail(key, doc[key] ? `${doc[key]} is not https` : 'missing', `Publish an https ${key}.`);
  }
  if (list(doc.code_challenge_methods_supported).includes('S256')) pass('PKCE S256');
  else fail('PKCE S256', 'code_challenge_methods_supported does not list S256', 'Support PKCE with S256 and advertise it. Clients refuse to continue without it.');

  const methods = list(doc.token_endpoint_auth_methods_supported);
  const cimd = doc.client_id_metadata_document_supported === true;
  if (cimd && !methods.includes('none')) warn('Client ID metadata documents', 'advertised, but "none" is not an accepted token auth method', 'Add "none" to token_endpoint_auth_methods_supported, or Claude falls back to dynamic registration.');
  else if (cimd) pass('Client ID metadata documents', 'advertised');
  else warn('Client ID metadata documents', 'not advertised', 'The 2026-07-28 spec prefers them to dynamic registration, which it deprecates. Dynamic registration still works in current clients.');
  if (doc.registration_endpoint) pass('Dynamic client registration', 'advertised (not called)');
  else if (cimd) info('Dynamic client registration', 'not advertised: clients without metadata document support cannot sign in');
  else warn('Dynamic client registration', 'not advertised either', 'Without either method, each user must type a client ID by hand.');

  const grants = list(doc.grant_types_supported);
  if (grants.includes('refresh_token')) pass('Refresh tokens', 'grant advertised');
  else warn('Refresh tokens', 'grant not advertised', 'Without refresh tokens people must sign in again when the access token expires.');
  if (list(doc.scopes_supported).includes('offline_access')) pass('offline_access scope', 'advertised');
  else info('offline_access scope', 'not advertised: some clients ask for a refresh token through it');
  if (doc.authorization_response_iss_parameter_supported === true) pass('iss in the authorization response', 'advertised');
  else warn('iss in the authorization response', 'not advertised', 'Return iss (RFC 9207) and advertise authorization_response_iss_parameter_supported: true.');
}

async function checkIcon(u) {
  const home = await request(`${u.origin}/`, { headers: { accept: 'text/html' } });
  const candidates = [];
  if (home.status === 200 && home.type.includes('html')) {
    for (const [tag] of home.text.matchAll(/<link\b[^>]*>/gi)) {
      if (!/\brel\s*=\s*["']?[^"'>]*\bicon\b/i.test(tag)) continue;
      const href = /\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(tag);
      const v = href && (href[1] ?? href[2] ?? href[3]);
      if (v?.startsWith('data:')) info('Icon in the home page', 'inline data: directories cannot fetch it by URL');
      else if (v) candidates.push(new URL(v, u.origin).href);
    }
  }
  candidates.push(`${u.origin}/favicon.ico`);
  for (const c of [...new Set(candidates)].slice(0, 6)) {
    const r = await request(c);
    if (r.status === 200 && (r.type.startsWith('image/') || (r.type.includes('octet-stream') && c.endsWith('.ico')))) {
      pass('Site icon', `${c} (check by eye that it is your real logo)`);
      return;
    }
  }
  warn('Site icon', 'none found on this host', 'Serve your real logo as favicon here and on the main domain. Directories may read it for the listing.');
}

function print() {
  if (asJson) { console.log(JSON.stringify({ target, results }, null, 2)); return; }
  console.log(`\nMCP public checks for ${target}\n`);
  for (const r of results) {
    console.log(`${r.level.padEnd(4)}  ${r.name}${r.detail ? `: ${r.detail}` : ''}`);
    if (r.fix) console.log(`      Fix: ${clean(r.fix)}`);
  }
  const n = (l) => results.filter((r) => r.level === l).length;
  console.log(`\n${n('PASS')} passed, ${n('WARN')} to review, ${n('FAIL')} failed.`);
  console.log('Not covered: sign-in, token audience, tenant isolation, tool annotations. Test those with a real client.\n');
}

const u = url(target);
if (!u || !['https:', 'http:'].includes(u.protocol) || u.username || u.password) {
  console.error('Usage: node check-mcp.mjs https://mcp.example.com/mcp [--json]\nThe URL must be http(s) and must not contain credentials.');
  process.exit(2);
}
await checkAddress(u);
const first = await checkEndpoint(u);
if (first) {
  await checkOrigin(u);
  const issuer = await checkResourceMetadata(u, first);
  if (issuer) await checkAuthorizationServer(issuer);
  await checkIcon(u);
}
print();
process.exitCode = results.some((r) => r.level === 'FAIL') ? 1 : 0;
