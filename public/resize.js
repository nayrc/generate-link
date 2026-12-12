/* Video resize page: reads the video frame by frame, redraws it at the new ratio and encodes an MP4 (with sound). */
(function () {
  'use strict';
  const C = window.ResizeCore;
  const $ = id => document.getElementById(id);
  const FPS = 30;
  const video = document.createElement('video');
  video.muted = true; video.playsInline = true; video.preload = 'auto';
  let file = null, busy = false;

  const once = (target, event) => new Promise((resolve, reject) => {
    const done = () => { cleanup(); resolve(); };
    const fail = () => { cleanup(); reject(new Error('Video tidak bisa dibaca di browser ini.')); };
    const cleanup = () => { target.removeEventListener(event, done); target.removeEventListener('error', fail); };
    target.addEventListener(event, done); target.addEventListener('error', fail);
  });
  async function seek(time) {
    const ready = once(video, 'seeked');
    video.currentTime = time;
    await ready;
  }

  function draw(ctx, W, H) {
    const mode = $('mode').value, sw = video.videoWidth, sh = video.videoHeight;
    ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    if (mode === 'contain') {                       // blurred, darkened copy behind the full picture
      const bg = C.place(sw, sh, W, H, 'cover');
      ctx.filter = 'blur(30px) brightness(0.6)';
      ctx.drawImage(video, bg.x - 40, bg.y - 40, bg.w + 80, bg.h + 80);
      ctx.filter = 'none';
    }
    const p = C.place(sw, sh, W, H, mode, $('pos').value / 100);
    ctx.drawImage(video, p.x, p.y, p.w, p.h);
  }
  function preview() {
    $('posWrap').hidden = $('mode').value !== 'cover';
    if (!file || !video.videoWidth) return;
    const [W, H] = C.SIZES[$('ratio').value], canvas = $('preview');
    canvas.width = W; canvas.height = H; canvas.hidden = false;
    draw(canvas.getContext('2d'), W, H);
  }

  async function load(next) {
    file = null; $('go').disabled = true; $('result').hidden = true; $('preview').hidden = true;
    URL.revokeObjectURL(video.src);
    const ready = once(video, 'loadeddata');
    video.src = URL.createObjectURL(next);
    await ready;
    if (!video.videoWidth) throw new Error('Video tidak bisa dibaca di browser ini.');
    await seek(Math.min(0.1, video.duration / 2));
    file = next; preview(); $('go').disabled = false;
    $('status').textContent = `${video.videoWidth} × ${video.videoHeight} · ${video.duration.toFixed(1)} detik`;
  }

  // sound of the source file as AAC chunks in the muxer; false when the video has none
  async function decodeAudio() {
    try { return await new OfflineAudioContext(2, 1, 48000).decodeAudioData(await file.arrayBuffer()); }
    catch { return null; }
  }
  async function encodeAudio(muxer, sound, channels, seconds) {
    let error = null;
    const encoder = new AudioEncoder({ output: (chunk, meta) => muxer.addAudioChunk(chunk, meta), error: e => { error = e; } });
    encoder.configure({ codec: 'mp4a.40.2', sampleRate: sound.sampleRate, numberOfChannels: channels, bitrate: 128000 });
    const total = Math.min(sound.length, Math.round(seconds * sound.sampleRate));
    for (let at = 0; at < total; at += 4096) {
      const n = Math.min(4096, total - at), data = new Float32Array(n * channels);
      for (let c = 0; c < channels; c++) data.set(sound.getChannelData(c).subarray(at, at + n), c * n);
      const block = new AudioData({ format: 'f32-planar', sampleRate: sound.sampleRate, numberOfFrames: n, numberOfChannels: channels, timestamp: Math.round(at / sound.sampleRate * 1e6), data });
      encoder.encode(block); block.close();
    }
    await encoder.flush(); encoder.close();
    if (error) throw error;
  }

  async function videoConfig(width, height) {
    for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.420028']) {
      const config = { codec, width, height, bitrate: 10_000_000, framerate: FPS, avc: { format: 'avc' } };
      try { if ((await VideoEncoder.isConfigSupported(config)).supported) return config; } catch { /* try the next */ }
    }
    throw new Error('Encoder MP4 tidak tersedia. Pakai Chrome atau Edge versi terbaru.');
  }

  async function convert() {
    if (!window.VideoEncoder || !window.Mp4Muxer) throw new Error('Browser ini belum mendukung. Pakai Chrome atau Edge versi terbaru.');
    const [W, H] = C.SIZES[$('ratio').value], duration = video.duration;
    const config = await videoConfig(W, H);
    const sound = await decodeAudio();
    const channels = sound ? Math.min(2, sound.numberOfChannels) : 0;
    const audioOk = !!(sound && window.AudioEncoder && (await AudioEncoder.isConfigSupported({ codec: 'mp4a.40.2', sampleRate: sound.sampleRate, numberOfChannels: channels, bitrate: 128000 })).supported);
    const muxer = new Mp4Muxer.Muxer({
      target: new Mp4Muxer.ArrayBufferTarget(), fastStart: 'in-memory',
      video: { codec: 'avc', width: W, height: H, frameRate: FPS },
      ...(audioOk ? { audio: { codec: 'aac', sampleRate: sound.sampleRate, numberOfChannels: channels } } : {})
    });
    let error = null;
    const encoder = new VideoEncoder({ output: (chunk, meta) => muxer.addVideoChunk(chunk, meta), error: e => { error = e; } });
    encoder.configure(config);
    const canvas = document.createElement('canvas'); canvas.width = W; canvas.height = H;
    const ctx = canvas.getContext('2d');
    const frames = Math.max(1, Math.floor(duration * FPS));
    try {
      for (let i = 0; i < frames; i++) {
        await seek((i + 0.5) / FPS);
        draw(ctx, W, H);
        const frame = new VideoFrame(canvas, { timestamp: Math.round(i * 1e6 / FPS), duration: Math.round(1e6 / FPS) });
        encoder.encode(frame, { keyFrame: i % (FPS * 2) === 0 }); frame.close();
        while (encoder.encodeQueueSize > 8) await new Promise(r => setTimeout(r, 5));
        if (error) throw error;
        if (i % 10 === 0) $('status').textContent = `Memproses… ${Math.round(i / frames * 100)}% (biarkan tab ini terbuka)`;
      }
      await encoder.flush();
      if (audioOk) await encodeAudio(muxer, sound, channels, frames / FPS);
      muxer.finalize();
    } finally { if (encoder.state !== 'closed') encoder.close(); }
    return { blob: new Blob([muxer.target.buffer], { type: 'video/mp4' }), width: W, height: H, audio: audioOk, hadSound: !!sound };
  }

  function show({ blob, width, height, audio, hadSound }) {
    const name = file.name.replace(/\.[^.]+$/, '') + `-${width}x${height}.mp4`;
    const player = document.createElement('video'); player.controls = true; player.playsInline = true;
    player.src = URL.createObjectURL(blob);
    const link = document.createElement('a'); link.className = 'btn'; link.textContent = '⬇ Download';
    link.href = player.src; link.download = name;
    $('result').replaceChildren(player, link); $('result').hidden = false;
    $('status').textContent = `Selesai: ${width} × ${height}, ${(blob.size / 1e6).toFixed(1)} MB.` +
      (audio ? '' : hadSound ? ' ⚠ Suara tidak bisa disimpan di browser ini.' : ' Video ini tidak punya suara yang terbaca.');
  }

  async function run() {
    if (busy || !file) return;
    busy = true;
    for (const id of ['go', 'file', 'ratio', 'mode', 'pos']) $(id).disabled = true;
    $('result').hidden = true;
    try { show(await convert()); }
    catch (e) { $('status').textContent = 'Gagal: ' + (e.message || e); }
    finally {
      busy = false;
      for (const id of ['go', 'file', 'ratio', 'mode', 'pos']) $(id).disabled = false;
    }
  }

  async function pick(next) {
    try { $('status').textContent = 'Membaca video…'; await load(next); }
    catch (e) { $('status').textContent = e.message; }
  }
  $('file').onchange = e => { if (e.target.files[0]) pick(e.target.files[0]); };
  for (const id of ['ratio', 'mode', 'pos']) $(id).oninput = preview;
  $('go').onclick = run;
  window.Resize = { pick, convert };
})();
