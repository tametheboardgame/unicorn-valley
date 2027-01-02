import { describe, expect, it, vi } from 'vitest';
import { DialogueVoicePlayback } from './DialogueVoicePlayback';

function deferred() {
  let resolve!: (value: string | null) => void;
  let reject!: (reason: Error) => void;
  const promise = new Promise<string | null>((yes, no) => {
    resolve = yes;
    reject = no;
  });
  return { promise, resolve, reject };
}
function fixture() {
  const audio = {
    stopVoice: vi.fn(),
    playVoice: vi.fn(() => true),
    playNpcReaction: vi.fn(),
  };
  return { audio, playback: new DialogueVoicePlayback(audio) };
}
describe('lazy dialogue voice playback', () => {
  it('plays a resolved current line exactly once without a competing reaction', async () => {
    const { audio, playback } = fixture();
    const request = deferred();
    playback.show('willow', request.promise);
    expect(audio.stopVoice).toHaveBeenCalledOnce();
    expect(audio.playVoice).not.toHaveBeenCalled();
    request.resolve('/audio/voice/willow/example.mp3');
    await request.promise;
    expect(audio.playVoice).toHaveBeenCalledExactlyOnceWith('/audio/voice/willow/example.mp3');
    expect(audio.playNpcReaction).not.toHaveBeenCalled();
  });
  it('does not play a late previous line when the player advances', async () => {
    const { audio, playback } = fixture();
    const previous = deferred(),
      next = deferred();
    playback.show('willow', previous.promise);
    playback.show('nova', next.promise);
    next.resolve('/audio/voice/nova/current.mp3');
    await next.promise;
    previous.resolve('/audio/voice/willow/old.mp3');
    await previous.promise;
    expect(audio.playVoice).toHaveBeenCalledExactlyOnceWith('/audio/voice/nova/current.mp3');
    expect(audio.playNpcReaction).not.toHaveBeenCalled();
  });
  it('ignores late failed or successful loads after dialogue close', async () => {
    const { audio, playback } = fixture();
    const request = deferred();
    playback.show('pip', request.promise);
    playback.cancel();
    request.reject(new Error('missing chunk'));
    await request.promise.catch(() => undefined);
    expect(audio.playVoice).not.toHaveBeenCalled();
    expect(audio.playNpcReaction).not.toHaveBeenCalled();
  });
  it('retains immediate generic reactions, including missing or disabled voices', async () => {
    const { audio, playback } = fixture();
    playback.show('generic', null);
    expect(audio.playNpcReaction).toHaveBeenCalledExactlyOnceWith('generic', 'talk');
    const request = deferred();
    audio.playVoice.mockReturnValue(false);
    playback.show('ripple', request.promise);
    request.resolve('/audio/voice/ripple/current.mp3');
    await request.promise;
    expect(audio.playNpcReaction).toHaveBeenLastCalledWith('ripple', 'talk');
    const missing = deferred();
    playback.show('willow', missing.promise);
    missing.reject(new Error('missing chunk'));
    await missing.promise.catch(() => undefined);
    expect(audio.playNpcReaction).toHaveBeenLastCalledWith('willow', 'talk');
  });
});
