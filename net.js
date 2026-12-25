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
    const p = this.peer;
    p.on('disconnected', () => { setTimeout(() => { try { if (p === this.peer && !p.destroyed && p.disconnected) p.reconnect(); } catch (e) {} }, 1500); });
  },

  // każde nowe łączenie unieważnia poprzednie (stare zdarzenia "close" nie mogą już nic popsuć)
  join(code, h) {
    const old = this.peer; this.host = null;
    const peer = this.peer = new Peer(), cur = () => this.peer === peer;
    if (old) old.destroy();
    peer.on('open', () => {
      if (!cur() || this.host) return;
      const c = peer.connect(PEER_PREFIX + code, { reliable: true });
      this.host = c;
      c.on('open', () => cur() && h.onOpen());
      c.on('data', m => cur() && h.onMsg(m));
      c.on('close', () => cur() && h.onClose());
      c.on('error', () => {});
    });
    peer.on('error', e => cur() && h.onError(e));
  },
  // gospodarz odcina stare / martwe połączenie
  drop(pid) { const c = this.conns[pid]; delete this.conns[pid]; if (c) try { c.close(); } catch (e) {} },

  send(m) { if (this.host && this.host.open) this.host.send(m); },
  sendTo(pid, m) { const c = this.conns[pid]; if (c && c.open) c.send(m); },
  broadcast(m) { for (const c of Object.values(this.conns)) if (c.open) c.send(m); }
};
