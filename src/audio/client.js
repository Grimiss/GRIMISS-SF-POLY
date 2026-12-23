export class AudioClient {
  // Optional Studio endpoints must share a context and provide a Poly-only return.
  constructor(onstate, pedalboardA = null) {
    this.pedalboardA = pedalboardA;
    this.onstate = onstate;
    this.context = null;
    this.node = null;
    this.pending = new Map();
    this.nextId = 1;
    this.starting = null;
  }
  async start() {
    if (this.node) {
      if (this.context.state !== "running") await this.context.resume();
      return;
    }
    if (this.starting) return this.starting;
    this.starting = this.init();
    try {
      await this.starting;
    } finally {
      this.starting = null;
    }
  }
  async init() {
    const board = this.pedalboardA;
    this.context = board?.deskInput.context ?? new AudioContext({ latencyHint: "interactive" });
    await this.context.audioWorklet.addModule(
      new URL("./worklet.js?v=20261223-pedal", import.meta.url),
    );
    this.node = new AudioWorkletNode(this.context, "sf-poly", {
      numberOfInputs: 0,
      numberOfOutputs: board ? 4 : 1,
      outputChannelCount: board ? [2, 1, 1, 1] : [2],
      processorOptions: { externalMaster: !!board },
    });
    if (board) {
      // Mono control outputs drive stereo gains at audio rate, including automation.
      const controlledGain = (output) => {
        const gain = this.context.createGain();
        gain.gain.value = 0;
        this.node.connect(gain.gain, output);
        return gain;
      };
      const dry = controlledGain(1);
      const wet = controlledGain(2);
      const master = controlledGain(3);
      this.node.connect(board.input);
      this.node.connect(dry).connect(master);
      board.output.connect(wet).connect(master);
      master.connect(board.deskInput);
    } else {
      this.node.connect(this.context.destination);
    }
    this.node.port.onmessage = ({ data }) => {
      if (data.type === "snapshot") {
        this.pending.get(data.id)?.(data.state);
        this.pending.delete(data.id);
      } else this.onstate(data);
    };
    await this.context.resume();
  }
  send(event) {
    this.node?.port.postMessage(event);
  }
  snapshot() {
    return new Promise((resolve, reject) => {
      if (!this.node) return reject(new Error("Audio is not started"));
      const id = this.nextId++;
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error("Audio snapshot timed out"));
      }, 3000);
      this.pending.set(id, (x) => {
        clearTimeout(timer);
        resolve(x);
      });
      this.send({ type: "snapshot", id });
    });
  }
}
