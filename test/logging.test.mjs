import assert from 'node:assert/strict';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { test } from 'node:test';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { StdioClientTransport } from '@modelcontextprotocol/sdk/client/stdio.js';

test('CLI logs events without logging configuration, payloads, or upstream errors', { timeout: 15000 }, async () => {
  const folder = await mkdtemp(join(tmpdir(), 'typesense-logging-test-'));
  const key = 'synthetic-api-key-marker';
  const query = 'synthetic-query-marker';
  const healthMarker = 'synthetic-health-marker';
  const errorMarker = 'synthetic-upstream-error-marker';
  let receivedKey;
  let receivedQuery;
  let receivedCollectionRequest = false;
  const upstream = createServer((req, res) => {
    const url = new URL(req.url, 'http://localhost');
    res.setHeader('content-type', 'application/json');
    if (url.pathname === '/health') {
      receivedKey = req.headers['x-typesense-api-key'];
      res.end(JSON.stringify({ ok: true, detail: healthMarker }));
    } else if (url.pathname === '/collections/demo/documents/search') {
      receivedQuery = url.searchParams.get('q');
      res.end(JSON.stringify({ hits: [] }));
    } else if (url.pathname === '/collections') {
      receivedCollectionRequest = true;
      res.statusCode = 400;
      res.end(JSON.stringify({ message: errorMarker }));
    } else {
      res.statusCode = 404;
      res.end('{}');
    }
  });
  const client = new Client({ name: 'logging-test', version: '1.0.0' });
  try {
    await new Promise((resolve, reject) => {
      upstream.once('error', reject);
      upstream.listen(0, '127.0.0.1', resolve);
    });
    const transport = new StdioClientTransport({
      command: process.execPath,
      args: [
        fileURLToPath(new URL('../bin.js', import.meta.url)),
        '--host', '127.0.0.1',
        '--port', String(upstream.address().port),
        '--api-key', key
      ],
      env: {
        PATH: process.env.PATH,
        TMPDIR: folder,
        TEMP: folder,
        TMP: folder,
        NO_PROXY: '127.0.0.1',
        no_proxy: '127.0.0.1'
      }
    });
    await client.connect(transport);
    const result = await client.callTool({
      name: 'typesense_query',
      arguments: { collection: 'demo', query_by: 'title', query }
    });
    assert.equal(result.isError ?? false, false);
    assert.equal(receivedKey, key);
    assert.equal(receivedQuery, query);
    await assert.rejects(client.listResources());
    assert.equal(receivedCollectionRequest, true);
    const log = await readFile(join(folder, 'typesense-mcp.log'), 'utf8');
    assert.match(log, /Typesense configuration loaded/);
    assert.match(log, /Typesense connection test successful/);
    assert.match(log, /Received call tool request/);
    assert.match(log, /Error fetching collections from Typesense/);
    for (const value of [key, query, healthMarker, errorMarker]) {
      assert.equal(log.includes(value), false, 'A synthetic sensitive marker appeared in the log');
    }
  } finally {
    await client.close();
    upstream.closeAllConnections?.();
    if (upstream.listening) await new Promise(resolve => upstream.close(resolve));
    await rm(folder, { recursive: true, force: true });
  }
});
