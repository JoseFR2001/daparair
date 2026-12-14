import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
  ALLOWED_WEBVIEW_ORIGIN,
  DEFAULT_BASE_URL,
  MAX_QUERY_LENGTH,
  WEBVIEW_BRIDGE_SCRIPT,
  buildTargetWebUrl,
  classifyNavigationUrl,
  resolveExplicitTargetWebUrl,
} from './geoParser.ts';

describe('buildTargetWebUrl', () => {
  it('handles geo:0,0?q=lat,lng(Label) by extracting coordinates from q', () => {
    assert.equal(
      buildTargetWebUrl('geo:0,0?q=-26.1849,-58.1731(Formosa)'),
      `${DEFAULT_BASE_URL}/?lat=-26.1849&lng=-58.1731`
    );
  });

  it('handles geo:lat,lng?z=16 directly', () => {
    assert.equal(
      buildTargetWebUrl('geo:-26.1849,-58.1731?z=16'),
      `${DEFAULT_BASE_URL}/?lat=-26.1849&lng=-58.1731`
    );
  });

  it('handles geo:lat,lng?q=lat,lng(EncodedLabel)', () => {
    assert.equal(
      buildTargetWebUrl('geo:-26.1849,-58.1731?q=-26.1849,-58.1731(Ubicaci%C3%B3n)'),
      `${DEFAULT_BASE_URL}/?lat=-26.1849&lng=-58.1731`
    );
  });

  it('handles geo:0,0?q=Formosa+Centro as a text query', () => {
    assert.equal(
      buildTargetWebUrl('geo:0,0?q=Formosa+Centro'),
      `${DEFAULT_BASE_URL}/?q=Formosa%20Centro`
    );
  });

  it('handles RFC 5870 uncertainty parameters and 3-coordinate altitude in geo URIs', () => {
    assert.equal(
      buildTargetWebUrl('geo:-34.6037,-58.3816;u=35?z=15'),
      `${DEFAULT_BASE_URL}/?lat=-34.6037&lng=-58.3816`
    );
    assert.equal(
      buildTargetWebUrl('geo:-26.1849,-58.1731,57;u=35'),
      `${DEFAULT_BASE_URL}/?lat=-26.1849&lng=-58.1731`
    );
  });

  it('handles daparair:// custom scheme with coordinates or query', () => {
    assert.equal(
      buildTargetWebUrl('daparair://open?lat=-26.1849&lng=-58.1731'),
      `${DEFAULT_BASE_URL}/?lat=-26.1849&lng=-58.1731`
    );
    assert.equal(
      buildTargetWebUrl('daparair://open?q=Costanera+Formosa'),
      `${DEFAULT_BASE_URL}/?q=Costanera%20Formosa`
    );
  });

  it('handles scheme-stripped relative paths from Expo Router', () => {
    assert.equal(
      buildTargetWebUrl('/open?lat=-26.1849&lng=-58.1731'),
      `${DEFAULT_BASE_URL}/?lat=-26.1849&lng=-58.1731`
    );
    assert.equal(
      buildTargetWebUrl('/?lat=-26.1849&lng=-58.1731'),
      `${DEFAULT_BASE_URL}/?lat=-26.1849&lng=-58.1731`
    );
    assert.equal(
      buildTargetWebUrl('/?q=Formosa+Centro'),
      `${DEFAULT_BASE_URL}/?q=Formosa%20Centro`
    );
  });

  it('handles allowed https:// URLs on daparair.amplify.app', () => {
    assert.equal(
      buildTargetWebUrl('https://daparair.amplify.app/?lat=-26.1849&lng=-58.1731'),
      `${DEFAULT_BASE_URL}/?lat=-26.1849&lng=-58.1731`
    );
    assert.equal(
      buildTargetWebUrl('https://daparair.amplify.app/terminos'),
      `${DEFAULT_BASE_URL}/terminos`
    );
  });

  it('rejects whitespace-only coordinate params, out-of-range coordinates, 0,0 placeholders, and untrusted hosts', () => {
    assert.equal(
      buildTargetWebUrl('daparair://open?lat=%20&lng=-58.1731'),
      `${DEFAULT_BASE_URL}/`
    );
    assert.equal(buildTargetWebUrl('geo:0,0'), `${DEFAULT_BASE_URL}/`);
    assert.equal(buildTargetWebUrl('geo:91.5,-58.1731'), `${DEFAULT_BASE_URL}/`);
    assert.equal(buildTargetWebUrl('geo:-26.1849,181.2'), `${DEFAULT_BASE_URL}/`);
    assert.equal(
      buildTargetWebUrl('https://evil.example.com/?lat=-26.18&lng=-58.17'),
      `${DEFAULT_BASE_URL}/`
    );
    assert.equal(buildTargetWebUrl('javascript:alert(1)'), `${DEFAULT_BASE_URL}/`);
  });

  it('caps qParam length at 256 characters', () => {
    const longQuery = 'a'.repeat(300);
    const result = buildTargetWebUrl(`geo:0,0?q=${longQuery}`);
    const parsed = new URL(result);
    assert.equal(parsed.searchParams.get('q')?.length, MAX_QUERY_LENGTH);
    assert.equal(parsed.searchParams.get('q'), 'a'.repeat(256));
  });

  it('falls back safely on null, undefined, or empty input', () => {
    assert.equal(buildTargetWebUrl(null), `${DEFAULT_BASE_URL}/`);
    assert.equal(buildTargetWebUrl(undefined), `${DEFAULT_BASE_URL}/`);
    assert.equal(buildTargetWebUrl('   '), `${DEFAULT_BASE_URL}/`);
  });
});

describe('resolveExplicitTargetWebUrl', () => {
  it('returns null for exp://, empty, unrecognized, or invalid coordinate strings', () => {
    assert.equal(resolveExplicitTargetWebUrl('exp://192.168.1.5:8081'), null);
    assert.equal(resolveExplicitTargetWebUrl('daparair://open?lat=%20&lng=-58.1731'), null);
    assert.equal(resolveExplicitTargetWebUrl('//evil.example.com/?lat=-26.18&lng=-58.17'), null);
    assert.equal(resolveExplicitTargetWebUrl(''), null);
    assert.equal(resolveExplicitTargetWebUrl(null), null);
  });

  it('resolves explicit relative paths, geo URIs, custom scheme, and trusted https URLs', () => {
    assert.equal(
      resolveExplicitTargetWebUrl('/open?lat=-26.1849&lng=-58.1731'),
      `${DEFAULT_BASE_URL}/?lat=-26.1849&lng=-58.1731`
    );
    assert.equal(
      resolveExplicitTargetWebUrl('geo:-26.1849,-58.1731,57;u=35'),
      `${DEFAULT_BASE_URL}/?lat=-26.1849&lng=-58.1731`
    );
  });
});

describe('classifyNavigationUrl', () => {
  it('allows only daparair.amplify.app origin and about:blank in WebView', () => {
    assert.equal(classifyNavigationUrl(`${ALLOWED_WEBVIEW_ORIGIN}/`), 'allow-webview');
    assert.equal(classifyNavigationUrl(`${ALLOWED_WEBVIEW_ORIGIN}/terminos`), 'allow-webview');
    assert.equal(classifyNavigationUrl('about:blank'), 'allow-webview');
  });

  it('opens external https links, valid tel:, and mailto: outside the WebView', () => {
    assert.equal(classifyNavigationUrl('https://www.google.com/maps?q=-26.18,-58.17'), 'open-external');
    assert.equal(classifyNavigationUrl('https://maps.google.com/?q=-26.18,-58.17'), 'open-external');
    assert.equal(classifyNavigationUrl('https://maps.app.goo.gl/abc123'), 'open-external');
    assert.equal(classifyNavigationUrl('https://waze.com/ul?ll=-26.18,-58.17'), 'open-external');
    assert.equal(classifyNavigationUrl('https://m.uber.com/ul/'), 'open-external');
    assert.equal(classifyNavigationUrl('https://news.google.com/articles/123'), 'open-external');
    assert.equal(classifyNavigationUrl('https://www.lanacion.com.ar/seguridad/nota'), 'open-external');
    assert.equal(classifyNavigationUrl('tel:911'), 'open-external');
    assert.equal(classifyNavigationUrl('tel:+5493704123456'), 'open-external');
    assert.equal(classifyNavigationUrl('mailto:contacto@daparair.app'), 'open-external');
  });

  it('blocks control characters, USSD/MMI tel codes, and unsafe or non-HTTPS schemes', () => {
    assert.equal(classifyNavigationUrl('https://daparair.amplify.app/\r\nfoo'), 'block');
    assert.equal(classifyNavigationUrl('tel:911\n'), 'block');
    assert.equal(classifyNavigationUrl('tel:*#06#'), 'block');
    assert.equal(classifyNavigationUrl('tel:911,123'), 'block');
    assert.equal(classifyNavigationUrl('mailto:'), 'block');
    assert.equal(classifyNavigationUrl('javascript:alert(1)'), 'block');
    assert.equal(classifyNavigationUrl('file:///etc/passwd'), 'block');
    assert.equal(classifyNavigationUrl('data:text/html,<h1>x</h1>'), 'block');
    assert.equal(classifyNavigationUrl('content://com.android.contacts/data/1'), 'block');
    assert.equal(classifyNavigationUrl('intent://scan/#Intent;end'), 'block');
    assert.equal(classifyNavigationUrl('sms:+5493704123456'), 'block');
    assert.equal(classifyNavigationUrl('http://daparair.amplify.app/'), 'block');
    assert.equal(classifyNavigationUrl('http://example.com/news'), 'block');
    assert.equal(classifyNavigationUrl(''), 'block');
  });
});

describe('WEBVIEW_BRIDGE_SCRIPT', () => {
  it('hides /instalar CTA variants, observes data-theme, and ends with true;', () => {
    assert.match(WEBVIEW_BRIDGE_SCRIPT, /a\[href="\/instalar"\]/);
    assert.match(WEBVIEW_BRIDGE_SCRIPT, /a\[href\^="\/instalar\?"\]/);
    assert.match(WEBVIEW_BRIDGE_SCRIPT, /a\[href\^="\/instalar#"\]/);
    assert.match(WEBVIEW_BRIDGE_SCRIPT, /data-theme/);
    assert.ok(WEBVIEW_BRIDGE_SCRIPT.endsWith('true;'));
  });

  it('strips loc: prefix from geo q parameter coordinates', () => {
    assert.equal(
      buildTargetWebUrl('geo:0,0?q=loc:-26.1848,-58.1731'),
      'https://daparair.amplify.app/?lat=-26.1848&lng=-58.1731'
    );
  });
});
