export type MidiLearnCallback = (cc: number) => void;

export class MidiEngine {
  private access: MIDIAccess | null = null;
  private ccValues: Record<number, number> = {};
  private learnCallback: MidiLearnCallback | null = null;
  private onDeviceCountChange?: (count: number) => void;
  private onCCChange?: (values: Record<number, number>) => void;

  public async init(
    onDeviceCountChange: (count: number) => void,
    onCCChange?: (values: Record<number, number>) => void,
  ): Promise<number> {
    this.onDeviceCountChange = onDeviceCountChange;
    this.onCCChange = onCCChange;

    if (!('requestMIDIAccess' in navigator)) {
      onDeviceCountChange(0);
      return 0;
    }

    try {
      this.access = await navigator.requestMIDIAccess();
      this.bindInputs();
      this.access.onstatechange = () => this.bindInputs();
      return this.access.inputs.size;
    } catch {
      onDeviceCountChange(0);
      return 0;
    }
  }

  private bindInputs(): void {
    if (!this.access) return;
    let count = 0;
    this.access.inputs.forEach((input) => {
      count += 1;
      input.onmidimessage = (event: MIDIMessageEvent) => {
        const data = event.data;
        if (!data || data.length < 3) return;
        const status = data[0] ?? 0;
        const cc = data[1] ?? 0;
        const val = data[2] ?? 0;
        // Control Change (0xB0 - 0xBF)
        if ((status & 0xf0) === 0xb0) {
          this.ccValues[cc] = val / 127;
          if (this.learnCallback) {
            const cb = this.learnCallback;
            this.learnCallback = null;
            cb(cc);
          }
          this.onCCChange?.({ ...this.ccValues });
        }
      };
    });
    this.onDeviceCountChange?.(count);
  }

  public startLearn(cb: MidiLearnCallback): void {
    this.learnCallback = cb;
  }

  public cancelLearn(): void {
    this.learnCallback = null;
  }

  public getCCValues(): Record<number, number> {
    return this.ccValues;
  }

  public dispose(): void {
    if (this.access) {
      this.access.inputs.forEach((input) => {
        input.onmidimessage = null;
      });
      this.access.onstatechange = null;
    }
    this.learnCallback = null;
  }
}
