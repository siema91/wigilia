// =====================================================================
//  Sieć: jeden telefon jest gospodarzem (host), reszta łączy się z nim.
//  PeerJS służy tylko do "zapoznania" telefonów, potem dane idą
//  bezpośrednio między nimi (WebRTC).
// =====================================================================
const PEER_PREFIX = 'wigilia-operacja-v1-';

const Net = {
  peer: null,
  conns: {},      // host: peerId -> połączenie
  host: null,     // gość: połączenie z gospodarzem
  offline: false, // tryb testowy bez sieci

  createHost(code, h) {
    if (this.offline) { setTimeout(h.onReady, 0); return; }
    if (this.peer) this.peer.destroy();
    let ready = false;
    this.peer = new Peer(PEER_PREFIX + code);
    this.peer.on('open', () => { ready = true; h.onReady(); });
    this.peer.on('connection', c => {
      c.on('open', () => { this.conns[c.peer] = c; });
      c.on('data', m => h.onMsg(c.peer, m));
      c.on('close', () => {
        if (this.conns[c.peer] === c) { delete this.conns[c.peer]; h.onLeave(c.peer); }
      });
      c.on('error', () => {});
    });
    this.peer.on('error', e => h.onError(e, ready));
    // utrata serwera pośredniczącego nie zrywa gry – próbujemy wrócić, żeby inni mogli dołączać
    this.peer.on('disconnected', () => { try { this.peer.reconnect(); } catch (e) {} });
  },

  join(code, h) {
    if (this.peer) this.peer.destroy();
    this.peer = new Peer();
    this.peer.on('open', () => {
      const c = this.peer.connect(PEER_PREFIX + code, { reliable: true });
      this.host = c;
      c.on('open', () => h.onOpen());
      c.on('data', m => h.onMsg(m));
      c.on('close', () => h.onClose());
      c.on('error', () => {});
    });
    this.peer.on('error', e => h.onError(e));
  },

  send(m) { if (this.host && this.host.open) this.host.send(m); },
  sendTo(pid, m) { const c = this.conns[pid]; if (c && c.open) c.send(m); },
  broadcast(m) { for (const c of Object.values(this.conns)) if (c.open) c.send(m); }
};
