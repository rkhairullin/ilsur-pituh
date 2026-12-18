// Observe real decoding and playback, including overlapping sources.
export function observeEffects() {
  const files = new WeakMap<ArrayBuffer, string>();
  const buffers = new WeakMap<AudioBuffer, string>();
  const read = Response.prototype.arrayBuffer;
  Response.prototype.arrayBuffer = async function () {
    const data = await read.call(this);
    const name = this.url.match(
      /\/(catch|miss|rooster_crowing)-[^/]+\.mp3$/,
    )?.[1];
    if (name) files.set(data, name);
    return data;
  };
  const decode = AudioContext.prototype.decodeAudioData;
  AudioContext.prototype.decodeAudioData = async function (
    data,
    success,
    failure,
  ) {
    const name = files.get(data);
    const buffer = await decode.call(this, data, success, failure);
    if (name) {
      buffers.set(buffer, name);
      const probe = document.createElement("span");
      probe.hidden = true;
      probe.id = name + "-probe";
      document.body.append(probe);
    }
    return buffer;
  };
  const start = AudioBufferSourceNode.prototype.start;
  const stop = AudioBufferSourceNode.prototype.stop;
  AudioBufferSourceNode.prototype.start = function (...args) {
    start.apply(this, args);
    const name = this.buffer && buffers.get(this.buffer);
    if (name)
      document.getElementById(name + "-probe")!.dataset.playing = "true";
  };
  AudioBufferSourceNode.prototype.stop = function (...args) {
    stop.apply(this, args);
    const name = this.buffer && buffers.get(this.buffer);
    if (name)
      document.getElementById(name + "-probe")!.dataset.playing = "false";
  };
}
