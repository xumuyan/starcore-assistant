export class LocalASR {
  model = null;
  session = null;
  path = null;
  tail = Promise.resolve();
  exclusive(operation) {
    const next = this.tail.then(operation); this.tail = next.catch(() => {}); return next;
  }
  load(path) { return this.exclusive(async () => {
    if (this.path === path && this.session) return this.model.backend;
    this.#disposeNow();
    const { TranscribeModel } = await import('transcribe-cpp');
    // Publish only a fully initialized model/session pair. Failed initialization
    // owns these locals, not the cached ready state; preserve its primary error.
    let model, session;
    try {
      model = await TranscribeModel.load(path, { backend: 'auto' });
      session = model.createSession({ nThreads: 4 });
      const backend = model.backend;
      this.model = model; this.session = session; this.path = path;
      return backend;
    } catch (error) {
      try { session?.dispose(); } catch { /* still attempt model cleanup */ }
      try { model?.dispose(); } catch { /* initialization error takes priority */ }
      throw error;
    }
  }); }
  transcribe(base64, wakeWord) { return this.exclusive(async () => {
    const bytes = Buffer.from(base64, 'base64');
    if (bytes.length % 4 || bytes.length < 3200 || bytes.length > 16000 * 4 * 24) throw new Error('音频片段格式或长度无效');
    // Copy into aligned memory; native code borrows the array until it finishes.
    const pcm = new Float32Array(bytes.length / 4);
    for (let i = 0; i < pcm.length; i++) pcm[i] = bytes.readFloatLE(i * 4);
    if (pcm.some(x => !Number.isFinite(x) || Math.abs(x) > 2)) throw new Error('音频采样无效');
    const result = await this.session.run(pcm, { timestamps: 'none', vocabulary: [wakeWord, 'Codex'] });
    return String(result.text ?? '').trim();
  }); }
  // Native run() borrows PCM and session state until its promise settles.
  // Queue external disposal; load already owns this queue and uses the helper.
  dispose() { return this.exclusive(() => this.#disposeNow()); }
  #disposeNow() {
    const session = this.session, model = this.model;
    // Retire the published pair even if native cleanup throws. Never advertise
    // a partially disposed cache or retry uncertain cleanup automatically.
    this.session = this.model = this.path = null;
    let failed = false, failure;
    try { session?.dispose(); } catch (error) { failed = true; failure = error; }
    try { model?.dispose(); } catch (error) { if (!failed) { failed = true; failure = error; } }
    if (failed) throw failure;
  }
}
