#!/bin/sh
# Super F1 - avvia il server per giocare in rete locale (LAN) e apre il gioco, pronto per creare la partita
cd "$(dirname "$0")" && exec python3 server/server.py --open "$@"
