import {describe, expect, it, vi} from 'vitest';
import {readFileSync} from 'node:fs';
import {transpileModule, ModuleKind, ScriptTarget} from 'typescript';
import {z} from 'zod';

function emailHandler() {
  let handler: (request: Request) => Promise<Response>;
  const insert = vi.fn().mockResolvedValue({error: null});
  const send = vi.fn().mockResolvedValue(new Response('{"id":"test-email"}', {status: 200}));
  const source = readFileSync('supabase/functions/send-lead-email/index.ts', 'utf8').replace(/^import .*;\n/gm, '');
  const code = transpileModule(source, {compilerOptions: {module: ModuleKind.None, target: ScriptTarget.ES2022}}).outputText;
  new Function('z', 'corsHeaders', 'createClient', 'Deno', 'fetch', code)(z, {}, () => ({from: () => ({insert})}), {env: {get: () => 'test-only'}, serve: (fn: typeof handler) => {handler = fn;}}, send);
  return {handler: handler!, insert, send};
}
const booking = {type: 'booking_request', name: 'Alex Example', email: 'alex@example.com', phone: '+306901234567', service: 'Airport to Athens', vehicle: 'Vito VIP', totalPrice: '€85', pickup: 'Athens Airport', dropoff: 'Example Hotel', travelDate: '2099-12-12', travelTime: '12:00', passengers: '2', pageUrl: 'https://example.com/', language: 'en', notes: 'Keep existing notes'};
const request = (body: unknown) => new Request('https://example.com/', {method: 'POST', headers: {'Content-Type': 'application/json'}, body: JSON.stringify(body)});

describe('Iris child-seat email delivery mapping', () => {
  it('keeps each type and count in storage, HTML and plain-text email, including zero', async () => {
    const {handler, insert, send} = emailHandler();
    const result = await handler(request({...booking, childSeatChild: 2, childSeatBack: 1, childSeatBooster: 0}));
    expect(await result.json()).toMatchObject({saved: true, emailSent: true});
    const stored = insert.mock.calls[0][0];
    const outgoing = JSON.parse(send.mock.calls[0][1].body);
    for (const line of ['Child seat (1–4 years): 2', 'Booster with back (4–12 years): 1', 'Booster seat (6–12 years): 0']) {
      expect(stored.notes).toContain(line); expect(outgoing.text).toContain(line);
      const [label, count] = line.split(': ');
      expect(outgoing.html).toContain(`${label}</td><td style="padding:6px 12px">${count}</td>`);
    }
    expect(stored.notes).toContain(booking.notes);
    expect(outgoing.reply_to).toBe(booking.email);
    expect(outgoing.text).toContain('Total Price: €85');
  });
  it.each([-1, 5, 1.5, '2'])('rejects an invalid per-type count %s before storing or emailing', async count => {
    const {handler, insert, send} = emailHandler();
    expect((await handler(request({...booking, childSeatChild: count}))).status).toBe(400);
    expect(insert).not.toHaveBeenCalled(); expect(send).not.toHaveBeenCalled();
  });
  it('continues to accept an older booking without seat fields', async () => {
    const {handler, send} = emailHandler();
    expect((await handler(request(booking))).status).toBe(200);
    expect(JSON.parse(send.mock.calls[0][1].body).text).not.toContain('Child seat (');
  });
});