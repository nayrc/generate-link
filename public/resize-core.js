/* Video resize: pure geometry (no DOM). */
(function (root) {
  'use strict';
  const SIZES = { '4:5': [1080, 1350], '3:4': [1080, 1440], '1:1': [1080, 1080], '9:16': [1080, 1920] };
  // where to draw a sw x sh picture on a W x H frame.
  // 'cover' fills the frame and cuts the excess; 'contain' shows everything. pos (0..1) picks which part stays.
  function place(sw, sh, W, H, mode, pos = 0.5) {
    const scale = (mode === 'cover' ? Math.max : Math.min)(W / sw, H / sh);
    const w = sw * scale, h = sh * scale;
    const at = (size, frame) => (size > frame ? (frame - size) * pos : (frame - size) / 2) + 0;   // + 0 turns -0 into 0
    return { x: at(w, W), y: at(h, H), w, h };
  }
  const api = { SIZES, place };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  root.ResizeCore = api;
})(typeof window !== 'undefined' ? window : globalThis);
