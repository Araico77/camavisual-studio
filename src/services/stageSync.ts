import type { StageSyncMessage } from '../types/visuals';

const STAGE_CHANNEL = 'camavisual-stage';
const STAGE_RTC_CHANNEL = 'camavisual-stage-rtc';

export class StageSyncBus {
  private channel: BroadcastChannel | null = null;
  private rtcChannel: BroadcastChannel | null = null;

  constructor(
    onMessage?: (msg: StageSyncMessage) => void,
    onRtcMessage?: (msg: unknown) => void,
  ) {
    if (typeof BroadcastChannel === 'undefined') return;
    this.channel = new BroadcastChannel(STAGE_CHANNEL);
    this.rtcChannel = new BroadcastChannel(STAGE_RTC_CHANNEL);

    if (onMessage) {
      this.channel.onmessage = (ev: MessageEvent<StageSyncMessage>) => {
        if (ev.data) onMessage(ev.data);
      };
    }
    if (onRtcMessage) {
      this.rtcChannel.onmessage = (ev: MessageEvent<unknown>) => {
        onRtcMessage(ev.data);
      };
    }
  }

  public post(msg: StageSyncMessage): void {
    try {
      this.channel?.postMessage(msg);
    } catch {
      // Channel closed
    }
  }

  public postRtc(payload: unknown): void {
    try {
      this.rtcChannel?.postMessage(payload);
    } catch {
      // Ignore
    }
  }

  public dispose(): void {
    this.channel?.close();
    this.rtcChannel?.close();
    this.channel = null;
    this.rtcChannel = null;
  }
}
