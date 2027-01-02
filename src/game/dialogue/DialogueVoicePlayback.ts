interface DialogueVoiceAudio {
  stopVoice(): void;
  playVoice(path: string): boolean;
  playNpcReaction(speakerId: string, reaction: string): void;
}

/** Voice metadata may arrive lazily. The caption never waits for it, and old
 * requests cannot play once another line starts or the dialogue closes. */
export class DialogueVoicePlayback {
  private revision = 0;

  public constructor(private readonly audio: DialogueVoiceAudio) {}

  public show(speakerId: string, source: string | null | Promise<string | null>): void {
    this.cancel();
    const revision = this.revision;
    const play = (path: string | null) => {
      if (revision !== this.revision) return;
      if (!path || !this.audio.playVoice(path)) this.audio.playNpcReaction(speakerId, 'talk');
    };
    if (source === null || typeof source === 'string') {
      play(source);
      return;
    }
    void source.then(play, () => play(null));
  }

  public cancel(): void {
    this.revision += 1;
    this.audio.stopVoice();
  }
}
