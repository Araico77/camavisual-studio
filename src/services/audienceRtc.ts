import type { AudiencePeer } from '../types/visuals';

const PEER_PREFIX = import.meta.env.VITE_PEER_PREFIX || 'camavisual-';

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun3.l.google.com:19302' },
  { urls: 'stun:stun4.l.google.com:19302' },
  {
    urls: 'turn:eu-0.turn.peerjs.com:3478',
    username: 'peerjs',
    credential: 'peerjsp',
  },
  {
    urls: 'turn:us-0.turn.peerjs.com:3478',
    username: 'peerjs',
    credential: 'peerjsp',
  },
];

export function generateSessionCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  for (let i = 0; i < 6; i++) {
    out += chars[Math.floor(Math.random() * chars.length)]!;
  }
  return out;
}

export class AudienceHostSession {
  private peer: import('peerjs').Peer | null = null;
  private code = '';
  private manualAdmission = true;
  private peers = new Map<string, AudiencePeer>();
  private onChange: (peers: AudiencePeer[]) => void;

  constructor(onChange: (peers: AudiencePeer[]) => void) {
    this.onChange = onChange;
  }

  public getCode(): string {
    return this.code;
  }

  public setManualAdmission(manual: boolean): void {
    this.manualAdmission = manual;
  }

  public async start(existingCode?: string): Promise<string> {
    this.stop();
    const { Peer } = await import('peerjs');
    this.code = existingCode || generateSessionCode();
    const hostPeerId = `${PEER_PREFIX}${this.code}`;

    return new Promise<string>((resolve, reject) => {
      const peer = new Peer(hostPeerId, {
        config: { iceServers: ICE_SERVERS },
      });
      this.peer = peer;

      peer.on('open', () => {
        resolve(this.code);
      });

      peer.on('call', (call) => {
        call.answer();
        call.on('stream', (remoteStream) => {
          const idx = this.peers.size + 1;
          const entry: AudiencePeer = {
            peerId: call.peer,
            label: `Móvil #${idx}`,
            status: this.manualAdmission ? 'pending' : 'available',
            stream: remoteStream,
            connectedAt: Date.now(),
          };
          this.peers.set(call.peer, entry);
          this.emit();
        });
        call.on('close', () => {
          this.peers.delete(call.peer);
          this.emit();
        });
      });

      peer.on('error', (err) => {
        reject(new Error(`Error de conexión WebRTC: ${err.message}`));
      });
    });
  }

  public admitPeer(peerId: string): void {
    const p = this.peers.get(peerId);
    if (!p) return;
    p.status = 'available';
    this.emit();
  }

  public setLivePeer(peerId: string | null): MediaStream | null {
    let liveStream: MediaStream | null = null;
    for (const p of this.peers.values()) {
      if (p.peerId === peerId) {
        p.status = 'live';
        liveStream = p.stream ?? null;
      } else if (p.status === 'live') {
        p.status = 'available';
      }
    }
    this.emit();
    return liveStream;
  }

  public rejectPeer(peerId: string): void {
    const p = this.peers.get(peerId);
    if (p?.stream) {
      p.stream.getTracks().forEach((t) => t.stop());
    }
    this.peers.delete(peerId);
    this.emit();
  }

  private emit(): void {
    this.onChange([...this.peers.values()]);
  }

  public stop(): void {
    for (const p of this.peers.values()) {
      p.stream?.getTracks().forEach((t) => t.stop());
    }
    this.peers.clear();
    this.peer?.destroy();
    this.peer = null;
    this.code = '';
    this.emit();
  }
}

export class AudienceMobileClient {
  private peer: import('peerjs').Peer | null = null;
  private call: import('peerjs').MediaConnection | null = null;

  public async connectAndStream(
    sessionCode: string,
    stream: MediaStream,
    onStatus: (state: 'connecting' | 'connected' | 'error', message?: string) => void,
  ): Promise<void> {
    this.disconnect();
    onStatus('connecting');
    const { Peer } = await import('peerjs');
    const peer = new Peer({
      config: { iceServers: ICE_SERVERS },
    });
    this.peer = peer;

    peer.on('open', () => {
      const targetId = `${PEER_PREFIX}${sessionCode.toUpperCase()}`;
      const call = peer.call(targetId, stream);
      this.call = call;
      if (!call) {
        onStatus('error', 'No se encontró la sesión activa del artista. Comprueba el código QR.');
        return;
      }
      onStatus('connected');
      call.on('error', () => {
        onStatus('error', 'Error al conectar con el escenario.');
      });
      call.on('close', () => {
        onStatus('error', 'La transmisión con el escenario ha finalizado.');
      });
    });

    peer.on('error', (err) => {
      if (err.type === 'peer-unavailable') {
        onStatus('error', 'No se encontró la sesión activa del artista. Comprueba el código QR.');
      } else {
        onStatus('error', 'Error de conexión WebRTC');
      }
    });
  }

  public disconnect(): void {
    this.call?.close();
    this.call = null;
    this.peer?.destroy();
    this.peer = null;
  }
}
