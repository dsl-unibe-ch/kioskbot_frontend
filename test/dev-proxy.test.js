import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { test } from 'node:test';
import { loadConfigFromFile } from 'vite';

process.env.PUBLIC_API = 'http://backend.example.test/api';
const config = await loadConfigFromFile({ command: 'serve', mode: 'development' });
const rule = config.config.server.proxy['^/__backend(?:/|$)'];

test('the development proxy removes only the local same-origin header', () => {
	const proxy = new EventEmitter();
	rule.configure(proxy, rule);

	for (const [origin, expected] of [
		['http://localhost:5173', true],
		['https://localhost:5173', true],
		['http://localhost:9999', false],
		['https://example.test', false],
		[undefined, false]
	]) {
		let removed = false;
		proxy.emit(
			'proxyReq',
			{
				removeHeader(name) {
					assert.equal(name, 'origin');
					removed = true;
				}
			},
			{ headers: { origin, host: 'localhost:5173' } }
		);
		assert.equal(removed, expected, `Unexpected origin handling: ${String(origin)}`);
	}
});
