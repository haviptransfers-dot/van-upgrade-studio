import {describe, expect, it} from 'vitest';
import {readChatSeats} from '@/lib/childSeatChat';
import {SYSTEM_PROMPT} from '../../supabase/functions/chat/concierge-prompt';

describe('Iris child-seat requests', () => {
  it('carries type and count from the completed reply into reviewable booking fields', () => {
    expect(readChatSeats('Two child seats and one booster with back, free on request.\n[CHILD_SEATS:{"child":2,"back":1,"booster":0}]')).toEqual({text: 'Two child seats and one booster with back, free on request.', seats: ['child', 'child', 'back']});
  });
  it('does not invent counts from a question or incomplete streamed marker', () => {
    expect(readChatSeats('Which type and how many?')).toEqual({text: 'Which type and how many?'});
    expect(readChatSeats('Seats are free.\n[CHILD_SEATS:{"child":')).toEqual({text: 'Seats are free.'});
  });
  it.each(['{"child":5,"back":0,"booster":0}', '{"child":-1,"back":0,"booster":0}', '{"child":1.5,"back":0,"booster":0}', '{"child":"1","back":0,"booster":0}', '{"child":1}', 'invalid'])('rejects invalid counts %s', counts => {
    expect(readChatSeats(`Reply\n[CHILD_SEATS:${counts}]`).seats).toBeUndefined();
  });
  it('allows an explicit reset to zero for all three types', () => {
    expect(readChatSeats('[CHILD_SEATS:{"child":0,"back":0,"booster":0}]').seats).toEqual([]);
  });
  it('offers only the three requested types and asks type and count', () => {
    expect(SYSTEM_PROMPT).toContain('Child / Baby seat (1–4 years)');
    expect(SYSTEM_PROMPT).toContain('Booster with back (4–12 years)');
    expect(SYSTEM_PROMPT).toContain('Booster seat without back (6–12 years)');
    expect(SYSTEM_PROMPT).toContain('No newborn egg seat is offered');
    expect(SYSTEM_PROMPT).toContain('ask which type and how many of each');
    expect(SYSTEM_PROMPT).toContain('Never invent a count');
  });
});