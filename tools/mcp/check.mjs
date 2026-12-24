/**
 * Startet jeden Server aus .mcp.json, liest seine Werkzeuge und ruft eines davon auf.
 *
 *   npm run mcp:check
 *
 * CHROME_PATH setzen, wenn Chrome nicht am üblichen Ort installiert ist.
 */
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { createInterface } from 'node:readline';

const ROOT = path.resolve(import.meta.dirname, '../..');
const { mcpServers } = JSON.parse(fs.readFileSync(path.join(ROOT, '.mcp.json'), 'utf8'));
/** Je Server ein echter, folgenloser Aufruf. `call` liefert die Antwort als Text. */
const PROBES = {
  'chrome-devtools': async (call) => {
    const opened = await call('new_page', { url: 'data:text/html,<h1>MCP-Probe</h1>' });
    const pageId = Number(opened.match(/(\d+): data:text\/html/)?.[1]);
    return /MCP-Probe/.test(await call('take_snapshot', { pageId }));
  },
  'shopify-dev': async (call) => {
    const intro = await call('learn_shopify_api', { api: 'liquid' });
    const conversationId = intro.match(/[0-9a-f]{8}-[0-9a-f-]{27}/)?.[0];
    return /shopify\.dev/.test(await call('search_docs_chunks', { conversationId, prompt: 'Liquid render tag' }));
  },
};

async function check(name, server) {
  const args = [...server.args];
  if (name === 'chrome-devtools' && process.env.CHROME_PATH)
    args.push(`--executablePath=${process.env.CHROME_PATH}`, '--chromeArg=--no-sandbox');
  const child = spawn(server.command, args, {
    cwd: ROOT,
    env: { ...process.env, ...server.env },
    stdio: ['pipe', 'pipe', 'pipe'],
    detached: true,
  });
  let log = '';
  child.stderr.on('data', (d) => (log += d));
  const pending = new Map();
  createInterface({ input: child.stdout }).on('line', (line) => {
    const message = JSON.parse(line);
    pending.get(message.id)?.(message);
  });
  let id = 0;
  const send = (body) => child.stdin.write(JSON.stringify({ jsonrpc: '2.0', ...body }) + '\n');
  const request = (method, params) =>
    new Promise((resolve, reject) => {
      const own = ++id;
      const timer = setTimeout(() => reject(new Error(`${method}: keine Antwort\n${log.slice(-600)}`)), 45_000);
      pending.set(own, (m) => {
        clearTimeout(timer);
        if (m.error || m.result?.isError)
          reject(new Error(`${method}: ${JSON.stringify(m.error ?? m.result.content)}`));
        else resolve(m.result);
      });
      send({ id: own, method, params });
    });
  try {
    const { serverInfo } = await request('initialize', {
      protocolVersion: '2025-06-18',
      capabilities: {},
      clientInfo: { name: 'mcp-check', version: '1.0.0' },
    });
    send({ method: 'notifications/initialized' });
    const { tools } = await request('tools/list', {});
    const call = async (tool, input) =>
      (await request('tools/call', { name: tool, arguments: input })).content.map((c) => c.text ?? '').join('\n');
    if (PROBES[name] && !(await PROBES[name](call))) throw new Error('Probeaufruf liefert eine unerwartete Antwort');
    console.log(`OK     ${name}: ${serverInfo.name} ${serverInfo.version}, ${tools.length} Werkzeuge`);
    if (process.env.VERBOSE) for (const tool of tools) console.log(`       ${tool.name}`);
  } catch (error) {
    console.error(`FEHLER ${name}: ${error.message}`);
    process.exitCode = 1;
  } finally {
    process.kill(-child.pid, 'SIGTERM');
  }
}

await Promise.all(Object.entries(mcpServers).map(([name, server]) => check(name, server)));
