import { describe, expect, it } from 'vitest';
import { StaticChessCoachCueGate, STATIC_CHESS_HINT_EVENTS } from './StaticChessCoachCueGate';

describe('static chess speech delivery', () => {
  it('speaks only deliberate new entry, each accepted stage and success once', () => {
    const gate = new StaticChessCoachCueGate();
    expect(gate.accept('lesson:rook-rays', 'intro')).toBe(false);
    gate.enter('lesson:rook-rays');
    expect(gate.accept('lesson:rook-rays', 'intro')).toBe(true);
    expect(gate.accept('lesson:rook-rays', 'intro')).toBe(false);
    for (const stage of STATIC_CHESS_HINT_EVENTS) {
      expect(gate.accept('lesson:rook-rays', stage)).toBe(true);
      expect(gate.accept('lesson:rook-rays', stage)).toBe(false);
    }
    expect(gate.accept('lesson:rook-rays', 'show')).toBe(false);
    expect(gate.accept('lesson:rook-rays', 'success')).toBe(true);
    expect(gate.accept('lesson:rook-rays', 'success')).toBe(false);
  });
  it('reset reopens requested hints/success, but does not repeat the intro; close cancels scope', () => {
    const gate = new StaticChessCoachCueGate();
    gate.enter('puzzle:free-rook');
    gate.accept('puzzle:free-rook', 'intro');
    gate.accept('puzzle:free-rook', 'notice');
    gate.accept('puzzle:free-rook', 'success');
    gate.resetAttempt();
    expect(gate.accept('puzzle:free-rook', 'intro')).toBe(false);
    expect(gate.accept('puzzle:free-rook', 'notice')).toBe(true);
    expect(gate.accept('puzzle:free-rook', 'success')).toBe(true);
    gate.close();
    expect(gate.accept('puzzle:free-rook', 'success')).toBe(false);
    gate.enter('puzzle:free-rook');
    expect(gate.accept('puzzle:free-rook', 'intro')).toBe(true);
    expect(gate.accept('lesson:rook-rays', 'intro')).toBe(false);
  });
});
