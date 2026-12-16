// Pass one shared simulation time in seconds and stable world positions, never camera positions.
function bloom(seconds, across, id) {
  const noise = (Math.imul((id + 1) | 0, 0x9e3779b1) >>> 0) / 4294967296;
  const delay = 32 * (Math.min(1, Math.max(0, across)) - 0.5) + 3 * (noise - 0.5);
  const t = (((seconds - delay) % 90) + 90) % 90;
  const phase = Math.floor(t / 30);
  const u = Math.max(0, ((t % 30) - 24) / 6);
  return { from: 'ABC'[phase], to: 'BCA'[phase], blend: u * u * (3 - 2 * u), delay };
}
if (typeof module !== 'undefined') module.exports = bloom;
