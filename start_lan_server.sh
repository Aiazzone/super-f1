#!/bin/sh
# Super F1 - starts the server for local network (LAN) games and opens the game, ready to create a match
cd "$(dirname "$0")" && exec python3 server/server.py --open "$@"
