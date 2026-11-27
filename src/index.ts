#!/usr/bin/env node
// Stdio bridge to the hosted ColorID MCP server. It holds no color data and does no matching:
// every JSON-RPC message read from stdin is POSTed to https://colorid.org/mcp and the answer is
// written to stdout, one message per line.
import { createInterface } from 'node:readline';

const ENDPOINT = 'https://colorid.org/mcp';
const META_VERSION = 'io.modelcontextprotocol/protocolVersion';
let negotiated: string | undefined; // set by the initialize answer (protocol 2025-11-25 and earlier)

type Msg = { id?: string | number | null; method?: string; params?: { name?: string; _meta?: Record<string, unknown> } };

const write = (value: unknown): void => { process.stdout.write(JSON.stringify(value) + '\n'); };

async function forward(line: string): Promise<void> {
  let msg: Msg;
  try {
    msg = JSON.parse(line);
  } catch {
    return write({ jsonrpc: '2.0', id: null, error: { code: -32700, message: 'Parse error.' } });
  }
  const headers: Record<string, string> = { 'Content-Type': 'application/json', Accept: 'application/json, text/event-stream' };
  const version = msg.params?._meta?.[META_VERSION];
  if (typeof version === 'string' && msg.method) {
    headers['MCP-Protocol-Version'] = version;
    headers['Mcp-Method'] = msg.method;
    if (msg.method === 'tools/call' && msg.params?.name) headers['Mcp-Name'] = msg.params.name;
  } else if (negotiated) {
    headers['MCP-Protocol-Version'] = negotiated;
  }

  const hasId = msg.id !== undefined && msg.id !== null;
  try {
    const res = await fetch(ENDPOINT, { method: 'POST', headers, body: line });
    const text = await res.text();
    if (!text || !hasId) return; // 202 for notifications and client responses: nothing to answer
    const body = JSON.parse(text);
    if (body?.jsonrpc === '2.0') {
      if (msg.method === 'initialize' && typeof body.result?.protocolVersion === 'string') negotiated = body.result.protocolVersion;
      return write(body);
    }
    // Non-JSON-RPC answer, e.g. the rate limit (429): pass the reason on as a JSON-RPC error.
    write({ jsonrpc: '2.0', id: msg.id, error: { code: -32000, message: body?.error?.message ?? `HTTP ${res.status}` } });
  } catch (err) {
    if (hasId) write({ jsonrpc: '2.0', id: msg.id, error: { code: -32603, message: `colorid.org unreachable: ${(err as Error).message}` } });
  }
}

let queue = Promise.resolve();
createInterface({ input: process.stdin }).on('line', (line) => {
  if (line.trim()) queue = queue.then(() => forward(line));
});
