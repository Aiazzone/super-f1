"""Super F1 - LAN server.

Serves the game to the browsers of the local network and runs the multiplayer lobby
over WebSocket (/ws). Standard library only: no packages to install.

    python server/server.py            (port 8080)
    python server/server.py --port 9000
    python server/server.py --open     (also opens the game in the browser, ready to create a game)

The players open http://<this PC's address>:8080 in their browser (PC or phone on the
same Wi-Fi) and choose "Gioca in LAN".

Network model: every browser simulates its own car and sends its state about 20 times a
second; the server relays it to the others. The host (the first player in the lobby)
also simulates the AI cars. If the host leaves, the next player takes over.
"""
import argparse
import asyncio
import base64
import hashlib
import json
import logging
import mimetypes
import pathlib
import random
import socket
import threading
import webbrowser
import struct
import sys
import time

ROOT = pathlib.Path(__file__).resolve().parent.parent
WS_GUID = '258EAFA5-E914-47DA-95CA-C5AB0DC85B11'
MAX_PLAYERS = 11
NTEAMS = 11
MAX_FRAME = 256 * 1024
MAX_BUFFER = 1024 * 1024          # a client that does not read is dropped
TRACKS = ['valle', 'riva', 'dune', 'neon']
LAPS = [3, 5, 8, 10]
TYPES = {'.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8',
         '.webmanifest': 'application/manifest+json', '.json': 'application/json', '.png': 'image/png', '.md': 'text/plain; charset=utf-8'}
SERVE = {'index.html', 'sF1.html', 'sw.js', 'manifest.webmanifest'}
SERVE_DIRS = {'src', 'css', 'icons'}
SERVE_SUBDIRS = {'src/lang'}   # the texts of each language
# fun names given to players who did not choose one (the Italian list of 'net.funNames');
# a client sends the list of its own language in 'hello'/'name' ("names"), used instead of this one
FUN_NAMES = [
    'Turbo Tartaruga', 'Capitan Cordolo', 'Fulmine Lento', 'Gomma Morbida', 'Freno a Mano', 'Lady Rettilineo',
    'Barone Bandiera', 'Volante Matto', 'Scia Lunga', 'Missile Gentile', 'Nonno Sprint', 'Ruota Libera',
    'Zio Sorpasso', 'Bolide Pigro', 'Mago del Box', 'Re della Curva', 'Regina del Giro', 'Saetta Smarrita',
    'Doppia Chicane', 'Cavallo Vapore', 'Pippo Pit Stop', 'Sgommata Felice', 'Testacoda Tony', 'Piedone Pesante',
    'Marmitta Ribelle', 'Asfalto Rovente', 'Gommino Veloce', 'Fanalino di Coda', 'Tachimetro Ballerino', 'Bandierina Gialla',
    'Sterzo Ribelle', 'Cerchione d\'Oro', 'Lampo Distratto', 'Polvere di Stelle', 'Ciclone Educato', 'Dottor Derapata',
    'Prof. Pit Lane', 'Contessa Pistone', 'Molla Allegra', 'Spoiler Spiritoso', 'Alettone Audace', 'Diffusore Dispettoso',
    'Tornado Timido', 'Razzo Rilassato', 'Cometa Curiosa', 'Cronometro Pazzo', 'Scintilla Veloce', 'Pilota Pistacchio',
    'Bisonte in Scia', 'Gufo del Giro Veloce']

log = logging.getLogger('superf1')


# ------------------------------------------------------------------ WebSocket
class Client:
    def __init__(self, reader, writer, cid):
        self.r, self.w, self.id = reader, writer, cid
        self.name, self.team, self.lobby, self.alive = 'Pilota', 0, True, True
        self.names = None                  # fun names in the player's language, sent by the client

    def set_names(self, names):
        """Keeps the fun names sent by the client (its language), if they look sane."""
        if isinstance(names, list):
            ok = [n.strip()[:20].strip() for n in names[:100] if isinstance(n, str)]
            ok = [n for n in ok if n]
            if ok:
                self.names = ok

    def send_raw(self, opcode, data):
        if not self.alive:
            return
        if self.w.transport.get_write_buffer_size() > MAX_BUFFER:
            log.warning('%s stopped reading: disconnected', self.name)
            self.alive = False
            self.w.close()
            return
        n = len(data)
        if n < 126:
            head = struct.pack('!BB', 0x80 | opcode, n)
        elif n < 65536:
            head = struct.pack('!BBH', 0x80 | opcode, 126, n)
        else:
            head = struct.pack('!BBQ', 0x80 | opcode, 127, n)
        self.w.write(head + data)

    def send(self, obj):
        self.send_raw(1, json.dumps(obj, separators=(',', ':')).encode())

    async def recv(self):
        """Returns the next text message, or None when the connection ends."""
        buf, first_op = b'', None
        while True:
            h = await self.r.readexactly(2)
            fin, op, masked, n = h[0] & 0x80, h[0] & 0x0F, h[1] & 0x80, h[1] & 0x7F
            if n == 126:
                n = struct.unpack('!H', await self.r.readexactly(2))[0]
            elif n == 127:
                n = struct.unpack('!Q', await self.r.readexactly(8))[0]
            if n > MAX_FRAME or not masked:
                return None
            mask = await self.r.readexactly(4)
            data = bytearray(await self.r.readexactly(n))
            for i in range(n):
                data[i] ^= mask[i & 3]
            if op == 8:                                   # close
                self.send_raw(8, b'')
                return None
            if op == 9:                                   # ping
                self.send_raw(10, bytes(data))
                continue
            if op == 10:                                  # pong
                continue
            if op in (1, 2):
                first_op, buf = op, bytes(data)
            elif op == 0 and first_op is not None:        # continuation
                buf += bytes(data)
                if len(buf) > MAX_FRAME:
                    return None
            if fin:
                return buf.decode('utf-8', 'replace') if first_op == 1 else None


# ------------------------------------------------------------------ lobby
class Lobby:
    def __init__(self):
        self.clients = []                  # join order; the first one is the host
        self.cfg = {'track': 'valle', 'laps': 3, 'ai': 1, 'diff': 1, 'sim': 0}
        self.race = None                   # {'ids': [...], 't': start time}
        self.next_id = 1

    @property
    def host(self):
        return self.clients[0] if self.clients else None

    def unique_name(self, want, me, auto):
        """A name nobody else in the lobby has. A fun name already taken is swapped for a free
        one; a chosen name gets a progressive number ("Luca", "Luca 2", ...)."""
        want = (str(want or '').strip()[:20].strip()) or 'Pilota'
        used = {c.name.lower() for c in self.clients if c is not me}
        if want.lower() not in used:
            return want
        if auto:
            free = [n for n in (me.names or FUN_NAMES) if n.lower() not in used]
            if free:
                return random.choice(free)
        k = 2
        while True:
            cand = (want[:20 - len(str(k)) - 1] + ' ' + str(k))
            if cand.lower() not in used:
                return cand
            k += 1

    def free_team(self, want, me=None):
        taken = {c.team for c in self.clients if c is not me}
        if 0 <= want < NTEAMS and want not in taken:
            return want
        return next((t for t in range(NTEAMS) if t not in taken), 0)

    def snapshot(self):
        racing = set(self.race['ids']) if self.race else set()
        return {'t': 'lobby', 'host': self.host.id if self.host else 0, 'cfg': self.cfg,
                'players': [{'id': c.id, 'name': c.name, 'team': c.team, 'lobby': c.lobby, 'racing': c.id in racing} for c in self.clients]}

    def broadcast(self, obj, skip=None):
        data = json.dumps(obj, separators=(',', ':')).encode()
        for c in self.clients:
            if c is not skip:
                c.send_raw(1, data)

    def update(self):
        self.broadcast(self.snapshot())

    def start(self):
        ready = [c for c in self.clients if c.lobby]
        if not ready:
            return
        humans = [c.id for c in ready]
        teams = {c.id: c.team for c in ready}
        free = [t for t in range(NTEAMS) if t not in teams.values()]
        random.shuffle(free)
        n = NTEAMS if self.cfg['ai'] else len(humans)
        # humans from the middle of the grid outwards, AI cars in the remaining slots
        order = [5, 4, 6, 3, 7, 2, 8, 1, 9, 0, 10] if n == NTEAMS else list(range(n))
        slots = [None] * n
        for k, pid in enumerate(humans):
            slots[order[k]] = {'pid': pid, 'team': teams[pid]}
        for k in range(n):
            if slots[k] is None:
                slots[k] = {'pid': 0, 'team': free.pop()}
        self.race = {'ids': humans, 't': time.time()}
        msg = {'t': 'start', 'track': self.cfg['track'], 'laps': 10 if self.cfg['sim'] else self.cfg['laps'], 'diff': self.cfg['diff'], 'sim': self.cfg['sim'],
               'grid': slots, 'hold': round(.4 + random.random() * 1.2, 3), 'host': self.host.id,
               'names': {str(c.id): c.name for c in ready}, 'sky': random.random()}
        for c in ready:
            c.lobby = False
            c.send(msg)
        log.info('race: %s, %d laps, %d players + %d AI', self.cfg['track'], self.cfg['laps'], len(humans), n - len(humans))
        self.update()

    def handle(self, c, m):
        t = m.get('t')
        if t == 'hello':
            c.set_names(m.get('names'))
            c.name = self.unique_name(m.get('name') or random.choice(c.names or FUN_NAMES), c, bool(m.get('auto')) or not m.get('name'))
            c.team = self.free_team(int(m.get('team') or 0), c)
            c.send({'t': 'welcome', 'id': c.id, 'team': c.team, 'name': c.name})
            self.update()
        elif t == 'name':
            c.set_names(m.get('names'))
            c.name = self.unique_name(m.get('name'), c, bool(m.get('auto')))
            c.send({'t': 'named', 'name': c.name})
            self.update()
        elif t == 'team':
            want = int(m.get('team', -1))
            if want in {o.team for o in self.clients if o is not c}:
                c.send({'t': 'err', 'code': 'teamTaken', 'msg': 'Team already taken by another driver'})
            elif 0 <= want < NTEAMS:
                c.team = want
            self.update()
        elif t == 'cfg' and c is self.host:
            cfg = m.get('cfg') or {}
            if cfg.get('track') in TRACKS:
                self.cfg['track'] = cfg['track']
            if cfg.get('laps') in LAPS:
                self.cfg['laps'] = cfg['laps']
            if cfg.get('ai') in (0, 1):
                self.cfg['ai'] = cfg['ai']
            if cfg.get('sim') in (0, 1):
                self.cfg['sim'] = cfg['sim']
            if cfg.get('diff') in (0, 1, 2, 3):
                self.cfg['diff'] = cfg['diff']
            self.update()
        elif t == 'start' and c is self.host:
            self.start()
        elif t == 'where':
            was = c.lobby
            c.lobby = bool(m.get('lobby'))
            if c.lobby and not was:
                self.broadcast({'t': 'retire', 'id': c.id}, skip=c)
            self.update()
        elif t in ('st', 'ai'):
            m['id'] = c.id
            data = json.dumps(m, separators=(',', ':')).encode()
            for o in self.clients:
                if o is not c and not o.lobby:
                    o.send_raw(1, data)

    def leave(self, c):
        if c not in self.clients:
            return
        was_host = c is self.host
        self.clients.remove(c)
        log.info('%s left (%d connected)', c.name, len(self.clients))
        self.broadcast({'t': 'retire', 'id': c.id})
        if was_host and self.host:
            log.info('new host: %s', self.host.name)
        self.update()


LOBBY = Lobby()


# ------------------------------------------------------------------ HTTP
async def http_reply(w, code, body=b'', ctype='text/plain; charset=utf-8'):
    reason = {200: 'OK', 400: 'Bad Request', 403: 'Forbidden', 404: 'Not Found', 405: 'Method Not Allowed'}.get(code, 'OK')
    w.write((f'HTTP/1.1 {code} {reason}\r\nContent-Type: {ctype}\r\nContent-Length: {len(body)}\r\n'
             'Cache-Control: no-cache\r\nConnection: close\r\n\r\n').encode() + body)
    await w.drain()


def static_path(path):
    path = path.split('?', 1)[0].split('#', 1)[0]
    if path in ('', '/'):
        path = '/index.html'
    parts = [p for p in path.split('/') if p]
    if any(p in ('.', '..') or '\\' in p or ':' in p for p in parts):
        return None
    if len(parts) == 1 and parts[0] in SERVE:
        return ROOT / parts[0]
    if len(parts) == 2 and parts[0] in SERVE_DIRS:
        return ROOT / parts[0] / parts[1]
    if len(parts) == 3 and '/'.join(parts[:2]) in SERVE_SUBDIRS:
        return ROOT / parts[0] / parts[1] / parts[2]
    return None


async def handle(reader, writer):
    peer = writer.get_extra_info('peername')
    try:
        head = await asyncio.wait_for(reader.readuntil(b'\r\n\r\n'), 10)
    except Exception:
        writer.close()
        return
    lines = head.decode('latin-1').split('\r\n')
    try:
        method, path, _ = lines[0].split(' ', 2)
    except ValueError:
        writer.close()
        return
    hdr = {}
    for ln in lines[1:]:
        if ':' in ln:
            k, v = ln.split(':', 1)
            hdr[k.strip().lower()] = v.strip()

    if path.split('?')[0] == '/ws' and hdr.get('upgrade', '').lower() == 'websocket':
        key = hdr.get('sec-websocket-key', '')
        acc = base64.b64encode(hashlib.sha1((key + WS_GUID).encode()).digest()).decode()
        writer.write(('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\n'
                      f'Sec-WebSocket-Accept: {acc}\r\n\r\n').encode())
        await writer.drain()
        if len(LOBBY.clients) >= MAX_PLAYERS:
            c = Client(reader, writer, 0)
            c.send({'t': 'err', 'code': 'full', 'max': MAX_PLAYERS, 'msg': 'Lobby full (11 drivers at most)', 'fatal': 1})
            c.send_raw(8, b'')
            await writer.drain()
            writer.close()
            return
        c = Client(reader, writer, LOBBY.next_id)
        LOBBY.next_id += 1
        LOBBY.clients.append(c)
        log.info('connected %s (%d connected)', peer[0] if peer else '?', len(LOBBY.clients))
        try:
            while c.alive:
                msg = await c.recv()
                if msg is None:
                    break
                try:
                    m = json.loads(msg)
                except ValueError:
                    continue
                if isinstance(m, dict):
                    LOBBY.handle(c, m)
                await writer.drain()
        except (asyncio.IncompleteReadError, ConnectionError, OSError):
            pass
        finally:
            c.alive = False
            LOBBY.leave(c)
            try:
                writer.close()
            except Exception:
                pass
        return

    if path.split('?')[0] == '/api/info':
        # what the game screens need to show: where to connect and what is going on
        body = json.dumps({'game': 'superf1', 'port': PORT, 'ips': lan_addresses(), 'players': len(LOBBY.clients),
                           'max': MAX_PLAYERS, 'host': LOBBY.host.name if LOBBY.host else '', 'track': LOBBY.cfg['track'],
                           'racing': bool(LOBBY.race and any(not c.lobby for c in LOBBY.clients))}).encode()
        writer.write((f'HTTP/1.1 200 OK\r\nContent-Type: application/json\r\nContent-Length: {len(body)}\r\n'
                      'Access-Control-Allow-Origin: *\r\nCache-Control: no-store\r\nConnection: close\r\n\r\n').encode() + body)
        await writer.drain()
        writer.close()
        return
    if method != 'GET':
        await http_reply(writer, 405, b'solo GET')
    else:
        f = static_path(path)
        if f is None:
            await http_reply(writer, 403, b'non disponibile')
        elif not f.is_file():
            await http_reply(writer, 404, b'non trovato')
        else:
            ctype = TYPES.get(f.suffix, mimetypes.guess_type(f.name)[0] or 'application/octet-stream')
            await http_reply(writer, 200, f.read_bytes(), ctype)
    writer.close()


def lan_addresses():
    out = set()
    try:
        s = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        s.connect(('10.255.255.255', 1))           # no packet is sent: it only picks the interface
        out.add(s.getsockname()[0])
        s.close()
    except OSError:
        pass
    try:
        for ip in socket.gethostbyname_ex(socket.gethostname())[2]:
            if not ip.startswith('127.'):
                out.add(ip)
    except OSError:
        pass
    return sorted(out)


def quiet_resets(loop, context):
    # On Windows a browser tab closed abruptly makes asyncio report the reset of the
    # socket: it is normal, the client is already removed from the lobby.
    if isinstance(context.get('exception'), (ConnectionResetError, ConnectionAbortedError, BrokenPipeError)):
        return
    loop.default_exception_handler(context)


PORT = 8080


async def main(port, open_browser=False):
    global PORT
    PORT = port
    asyncio.get_running_loop().set_exception_handler(quiet_resets)
    server = await asyncio.start_server(handle, '0.0.0.0', port)
    print('\n  SUPER F1 - LAN server running\n')
    print('  On this PC:         http://localhost:%d' % port)
    for ip in lan_addresses():
        print('  From other devices: http://%s:%d' % (ip, port))
    print('\n  Open the address in a browser and choose "Play on LAN".')
    print('  Close this window (or press Ctrl+C) to stop the server.\n')
    if open_browser:
        url = 'http://localhost:%d/?lan=create' % port
        threading.Timer(.6, lambda: webbrowser.open(url)).start()
    async with server:
        await server.serve_forever()


if __name__ == '__main__':
    ap = argparse.ArgumentParser(description='Super F1 - server LAN')
    ap.add_argument('--port', type=int, default=8080)
    ap.add_argument('--open', action='store_true', help='open the game in the browser, ready to create a match')
    a = ap.parse_args()
    logging.basicConfig(level=logging.INFO, format='%(asctime)s %(message)s', datefmt='%H:%M:%S')
    try:
        asyncio.run(main(a.port, a.open))
    except KeyboardInterrupt:
        pass
    except OSError as e:
        print('Cannot start the server on port %d: %s' % (a.port, e))
        sys.exit(1)
