import type { AudiencePeer } from '../types/visuals';

const PEER_PREFIX = import.meta.env.VITE_PEER_PREFIX || 'camavisual-';

export const MAX_AUDIENCE_CAMERAS = 4;

export type SignalingStatus = 'idle' | 'connecting' | 'ready' | 'error';

const ICE_SERVERS: RTCIceServer[] = [
  { urls: 'stun:stun.l.google.com:19302' },
  { urls: 'stun:stun1.l.google.com:19302' },
  { urls: 'stun:stun2.l.google.com:19302' },
  { urls: 'stun:stun3.l.google.com:19302' },
  { urls: 'stun:stun4.l.google.com:19302' },
  { urls: 'stun:stun.cloudflare.com:3478' },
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
  private manualAdmission = false; // Auto-admit to live by default so mobile camera appears immediately on Stage
  private peers = new Map<string, AudiencePeer>();
  private peerCalls = new Map<string, import('peerjs').MediaConnection>();
  private peerSeq = 0;
  private onChange: (peers: AudiencePeer[]) => void;
  private onSignalingChange?: (status: SignalingStatus, message?: string) => void;
  private connectTimer: number | null = null;

  constructor(
    onChange: (peers: AudiencePeer[]) => void,
    onSignalingChange?: (status: SignalingStatus, message?: string) => void,
  ) {
    this.onChange = onChange;
    this.onSignalingChange = onSignalingChange;
  }

  public getCode(): string {
    return this.code;
  }

  public setManualAdmission(manual: boolean): void {
    this.manualAdmission = manual;
  }

  /**
   * Generates the session code IMMEDIATELY so the QR code renders instantly,
   * while connecting to PeerJS signaling asynchronously in the background.
   */
  public start(existingCode?: string): string {
    this.stop(false);
    this.code = (existingCode || generateSessionCode()).toUpperCase();
    this.onSignalingChange?.('connecting', 'Conectando señalización WebRTC...');
    void this.connectPeerSignaling(this.code);
    return this.code;
  }

  public reconnectSignaling(): void {
    if (!this.code) {
      this.start();
      return;
    }
    this.destroyPeerOnly();
    this.onSignalingChange?.('connecting', 'Reconectando señalización WebRTC...');
    void this.connectPeerSignaling(this.code);
  }

  private destroyPeerOnly(): void {
    if (this.connectTimer !== null) {
      window.clearTimeout(this.connectTimer);
      this.connectTimer = null;
    }
    try {
      this.peer?.destroy();
    } catch {
      // Ignore PeerJS destroy errors
    }
    this.peer = null;
  }

  private registerRemoteStream(peerId: string, remoteStream: MediaStream): void {
    if (remoteStream.getVideoTracks().length === 0) return;
    const existing = this.peers.get(peerId);
    if (!existing && this.peers.size >= MAX_AUDIENCE_CAMERAS) {
      remoteStream.getTracks().forEach((t) => t.stop());
      try {
        this.peerCalls.get(peerId)?.close();
      } catch {
        // Ignore
      }
      return;
    }

    const label = existing?.label ?? `Móvil #${++this.peerSeq}`;
    const entry: AudiencePeer = {
      peerId,
      label,
      status: existing?.status ?? (this.manualAdmission ? 'pending' : 'live'),
      stream: remoteStream,
      connectedAt: existing?.connectedAt ?? Date.now(),
    };
    this.peers.set(peerId, entry);
    this.emit();
  }

  private async connectPeerSignaling(sessionCode: string): Promise<void> {
    try {
      const { Peer } = await import('peerjs');
      if (this.code !== sessionCode) return;

      const hostPeerId = `${PEER_PREFIX}${sessionCode}`;
      const peer = new Peer(hostPeerId, {
        config: { iceServers: ICE_SERVERS },
      });
      this.peer = peer;

      let opened = false;
      this.connectTimer = window.setTimeout(() => {
        if (!opened && this.peer === peer) {
          this.onSignalingChange?.(
            'error',
            'El servidor de señalización WebRTC tarda en responder. El QR sigue activo; pulsa «Reconectar».',
          );
        }
      }, 10000);

      peer.on('open', () => {
        opened = true;
        if (this.connectTimer !== null) {
          window.clearTimeout(this.connectTimer);
          this.connectTimer = null;
        }
        this.onSignalingChange?.(
          'ready',
          `Señalización WebRTC activa · Admite hasta ${MAX_AUDIENCE_CAMERAS} cámaras simultáneas`,
        );
      });

      // DataConnection handshake so mobile phones can verify the host is alive
      peer.on('connection', (conn) => {
        conn.on('open', () => {
          try {
            conn.send({
              type: 'HOST_ACK',
              full: this.peers.size >= MAX_AUDIENCE_CAMERAS,
              count: this.peers.size,
              max: MAX_AUDIENCE_CAMERAS,
            });
          } catch {
            // Ignore
          }
        });
      });

      peer.on('call', (call) => {
        // Enforce maximum of 4 simultaneous mobile cameras
        if (!this.peers.has(call.peer) && this.peers.size >= MAX_AUDIENCE_CAMERAS) {
          try {
            call.close();
          } catch {
            // Ignore
          }
          return;
        }

        this.peerCalls.set(call.peer, call);

        // Answer call without local stream (receive-only video from mobile)
        call.answer();

        // Standard PeerJS stream event
        call.on('stream', (remoteStream) => {
          this.registerRemoteStream(call.peer, remoteStream);
        });

        // Unified-plan RTCPeerConnection ontrack fallback (fixes iOS Safari / Chrome video-only stream drops!)
        const pc = call.peerConnection;
        if (pc) {
          const fallbackStream = new MediaStream();
          pc.addEventListener('track', (ev) => {
            if (ev.streams && ev.streams[0]) {
              this.registerRemoteStream(call.peer, ev.streams[0]);
            } else if (ev.track) {
              fallbackStream.addTrack(ev.track);
              this.registerRemoteStream(call.peer, fallbackStream);
            }
          });
          pc.addEventListener('iceconnectionstatechange', () => {
            if (pc.iceConnectionState === 'failed' || pc.iceConnectionState === 'closed') {
              const prev = this.peers.get(call.peer);
              if (prev) {
                prev.stream?.getTracks().forEach((t) => t.stop());
                this.peers.delete(call.peer);
                this.peerCalls.delete(call.peer);
                this.emit();
              }
            }
          });
        }

        call.on('close', () => {
          const prev = this.peers.get(call.peer);
          prev?.stream?.getTracks().forEach((t) => t.stop());
          this.peers.delete(call.peer);
          this.peerCalls.delete(call.peer);
          this.emit();
        });
      });

      peer.on('disconnected', () => {
        if (this.peer === peer && this.code === sessionCode) {
          this.onSignalingChange?.('connecting', 'Reconectando señalización WebRTC...');
          try {
            peer.reconnect();
          } catch {
            // Ignore
          }
        }
      });

      peer.on('error', (err) => {
        if (this.connectTimer !== null) {
          window.clearTimeout(this.connectTimer);
          this.connectTimer = null;
        }
        this.onSignalingChange?.(
          'error',
          `Señalización WebRTC: ${err.message || err.type || 'sin conexión'} (el QR se mantiene visible; puedes reintentar).`,
        );
      });
    } catch (err) {
      this.onSignalingChange?.(
        'error',
        err instanceof Error
          ? `Error cargando módulo WebRTC: ${err.message}`
          : 'Error cargando módulo WebRTC',
      );
    }
  }

  public admitPeer(peerId: string): void {
    const p = this.peers.get(peerId);
    if (!p) return;
    p.status = 'live';
    this.emit();
  }

  /**
   * Toggles a connected mobile peer in/out of Live state (supports up to 4 simultaneous live cameras).
   * Passing peerId === null clears all live states.
   */
  public toggleLivePeer(peerId: string | null): MediaStream | null {
    if (peerId === null) {
      for (const p of this.peers.values()) {
        if (p.status === 'live') p.status = 'available';
      }
      this.emit();
      return null;
    }

    const target = this.peers.get(peerId);
    if (!target) return null;

    if (target.status === 'live') {
      target.status = 'available';
    } else {
      const liveCount = Array.from(this.peers.values()).filter((p) => p.status === 'live').length;
      if (liveCount < MAX_AUDIENCE_CAMERAS) {
        target.status = 'live';
      }
    }
    this.emit();

    if (target.status === 'live' && target.stream) {
      return target.stream;
    }
    const remainingLive = Array.from(this.peers.values()).find((p) => p.status === 'live' && p.stream);
    return remainingLive?.stream ?? null;
  }

  public setLivePeer(peerId: string | null): MediaStream | null {
    return this.toggleLivePeer(peerId);
  }

  public getPeerStream(peerId: string): MediaStream | null {
    return this.peers.get(peerId)?.stream ?? null;
  }

  public rejectPeer(peerId: string): void {
    const p = this.peers.get(peerId);
    if (p?.stream) {
      p.stream.getTracks().forEach((t) => t.stop());
    }
    try {
      this.peerCalls.get(peerId)?.close();
    } catch {
      // Ignore
    }
    this.peerCalls.delete(peerId);
    this.peers.delete(peerId);
    this.emit();
  }

  private emit(): void {
    this.onChange([...this.peers.values()]);
  }

  public stop(notifyIdle = true): void {
    for (const call of this.peerCalls.values()) {
      try {
        call.close();
      } catch {
        // Ignore
      }
    }
    this.peerCalls.clear();
    for (const p of this.peers.values()) {
      p.stream?.getTracks().forEach((t) => t.stop());
    }
    this.peers.clear();
    this.peerSeq = 0;
    this.destroyPeerOnly();
    this.code = '';
    if (notifyIdle) {
      this.onSignalingChange?.('idle');
    }
    this.emit();
  }
}

export class AudienceMobileClient {
  private peer: import('peerjs').Peer | null = null;
  private call: import('peerjs').MediaConnection | null = null;
  private dataConn: import('peerjs').DataConnection | null = null;
  private iceWatchTimer: number | null = null;

  public async connectAndStream(
    sessionCode: string,
    stream: MediaStream,
    onStatus: (state: 'connecting' | 'connected' | 'error', message?: string) => void,
  ): Promise<void> {
    this.disconnect();
    onStatus('connecting', 'Conectando con el servidor WebRTC...');
    const { Peer } = await import('peerjs');
    const peer = new Peer({
      config: { iceServers: ICE_SERVERS },
    });
    this.peer = peer;

    peer.on('open', () => {
      const targetId = `${PEER_PREFIX}${sessionCode.toUpperCase()}`;

      // Open lightweight data channel to verify host availability & capacity (max 4)
      const dc = peer.connect(targetId, { reliable: false });
      this.dataConn = dc;
      dc.on('data', (payload: unknown) => {
        const msg = payload as { type?: string; full?: boolean } | null;
        if (msg?.type === 'HOST_ACK' && msg.full) {
          this.disconnect();
          onStatus('error', `La sesión ya alcanzó el máximo de ${MAX_AUDIENCE_CAMERAS} cámaras activas.`);
        }
      });

      const call = peer.call(targetId, stream);
      this.call = call;
      if (!call) {
        onStatus('error', 'No se encontró la sesión activa del escenario. Comprueba el código QR.');
        return;
      }

      let confirmed = false;
      const markConnected = () => {
        if (confirmed) return;
        confirmed = true;
        if (this.iceWatchTimer !== null) {
          window.clearTimeout(this.iceWatchTimer);
          this.iceWatchTimer = null;
        }
        onStatus('connected', 'Transmitiendo en directo al escenario');
      };

      const pc = call.peerConnection;
      if (pc) {
        pc.addEventListener('iceconnectionstatechange', () => {
          const st = pc.iceConnectionState;
          if (st === 'connected' || st === 'completed') {
            markConnected();
          } else if (st === 'failed') {
            onStatus(
              'error',
              'No se pudo establecer el túnel de vídeo WebRTC (red/NAT). Pulsa «Comenzar transmisión» para reintentar.',
            );
          } else if (st === 'disconnected') {
            onStatus('connecting', 'Señal inestable, reconectando...');
          }
        });
        pc.addEventListener('connectionstatechange', () => {
          if (pc.connectionState === 'connected') {
            markConnected();
          }
        });
      }

      // Fallback timer: if ICE hasn't reported failure after 3.5s and tracks are live, mark connected;
      // if still stuck in 'new' after 12s, warn the user clearly.
      this.iceWatchTimer = window.setTimeout(() => {
        if (confirmed) return;
        const st = pc?.iceConnectionState;
        if (st === 'connected' || st === 'completed' || st === 'checking') {
          markConnected();
        } else {
          onStatus(
            'error',
            'Tiempo de espera agotado conectando con el escenario. Verifica que la consola esté abierta y vuelve a intentarlo.',
          );
        }
      }, 12000);

      call.on('error', () => {
        onStatus('error', 'Error al conectar con el escenario.');
      });
      call.on('close', () => {
        onStatus(
          'error',
          'La transmisión finalizó o se alcanzó el límite máximo de 4 cámaras simultáneas.',
        );
      });
    });

    peer.on('error', (err) => {
      if (err.type === 'peer-unavailable') {
        onStatus('error', 'No se encontró la sesión activa del escenario. Escanea el QR actualizado.');
      } else {
        onStatus('error', `Error de conexión WebRTC (${err.type || 'red'}). Reintenta.`);
      }
    });
  }

  public replaceVideoTrack(newStream: MediaStream): boolean {
    const pc = this.call?.peerConnection;
    const newTrack = newStream.getVideoTracks()[0];
    if (!pc || !newTrack) return false;
    const sender = pc.getSenders().find((s) => s.track?.kind === 'video');
    if (!sender) return false;
    void sender.replaceTrack(newTrack).catch(() => {});
    return true;
  }

  public disconnect(): void {
    if (this.iceWatchTimer !== null) {
      window.clearTimeout(this.iceWatchTimer);
      this.iceWatchTimer = null;
    }
    try {
      this.dataConn?.close();
    } catch {
      // Ignore
    }
    this.dataConn = null;
    try {
      this.call?.close();
    } catch {
      // Ignore
    }
    this.call = null;
    try {
      this.peer?.destroy();
    } catch {
      // Ignore
    }
    this.peer = null;
  }
}
