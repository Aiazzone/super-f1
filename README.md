# Super F1

Gioco di corse di Formula 1 in pixel art, visto dall'alto. Gira nel browser su PC
(Windows, Linux, Mac) e su telefono, anche installato come app.

## Come si gioca

| Modo | Cosa fare |
|---|---|
| Da solo, con doppio clic | Apri `sF1.html`: contiene tutto il gioco in un file. |
| In rete locale (LAN) | Doppio clic su `avvia_server_lan.bat`: si apre il gioco con la partita creata (vedi sotto). |
| Sul telefono, come app | Apri il gioco da un indirizzo `https://` o `localhost` e scegli "Installa app" (vedi sotto). |

## Gioco in LAN

**Chi crea la partita**
1. Fa doppio clic su `avvia_server_lan.bat` (Windows) oppure lancia `./avvia_server_lan.sh`
   (Linux/Mac). Serve Python 3.8 o superiore, nessun pacchetto da installare.
2. Si apre il server e, da solo, il browser con il gioco: la partita è già creata e la lobby
   mostra in giallo l'indirizzo da passare agli amici (es. `http://192.168.1.10:8080`), con il
   pulsante **Copia**.
3. È l'**host** (★): sceglie circuito, giri, IA e avvia la gara.

**Chi partecipa**
- Da PC o telefono sulla stessa rete Wi-Fi apre quell'indirizzo nel browser, sceglie
  **Gioca in LAN → Partecipa → Entra**.
- Chi ha già il gioco (es. `sF1.html` aperto con doppio clic) sceglie **Partecipa** e scrive
  l'indirizzo; gli ultimi indirizzi usati restano come pulsanti.

Un browser non può avviare programmi sul PC: per questo "Crea partita", se il gioco non è
aperto dal server, spiega di usare `avvia_server_lan.bat` (o apre il gioco dal server, se è
già avviato).

**Nomi**: il gioco ne sceglie uno di fantasia tra 50 (🎲 per cambiarlo, oppure lo scrivi tu).
In una partita i nomi non si ripetono: un nome di fantasia già preso viene sostituito, un
nome scelto a mano riceve un numero ("Luca", "Luca 2").

- Fino a 11 piloti; i posti liberi vanno all'IA (si può disattivare).
- Ogni scuderia può essere scelta da un solo pilota.
- Se l'host esce, il pilota successivo diventa host e guida l'IA.
- Se cade la connessione durante la gara, le altre vetture passano all'IA e la gara continua.
- La prima volta Windows chiede di consentire Python nella rete: scegli **reti private**.
- Porta diversa: `avvia_server_lan.bat --port 9000`.


## App sul telefono (PWA)

Il gioco è una PWA: si installa dal browser, si apre a schermo intero e funziona anche
senza internet. Per motivi di sicurezza dei browser l'installazione è possibile solo da
un indirizzo **https** o da **localhost**:

- per il telefono serve pubblicare la cartella su un sito https gratuito (GitHub Pages,
  Netlify, Cloudflare Pages: basta caricare i file così come sono);
- dall'indirizzo LAN `http://192.168.x.x` il gioco funziona nel browser, ma non si
  installa come app.

Android/Chrome: pulsante **Installa app** nel menu del gioco. iPhone/Safari:
Condividi → **Aggiungi alla schermata Home**.

## Struttura

```
index.html            pagina del gioco (versione a più file)
css/style.css         stile
src/                  codice JavaScript, un file per argomento
  util.js voxels.js models.js teams.js tracks.js save.js audio.js music.js input.js
  haptics.js physics.js sim.js weather.js sky.js trackside.js damage.js drs.js game.js quali.js render.js hud.js celebrate.js
  radio.js net.js ui.js pwa.js main.js
server/server.py      server LAN: lobby + invio dei file del gioco (solo libreria standard)
tools/build.py        crea sF1.html unendo index.html, css e src
tools/make_icons.py   disegna le icone (sF1 su bandiera a scacchi), serve Pillow
manifest.webmanifest  sw.js  icons/      installazione come app (PWA)
sF1.html              FILE GENERATO: tutto il gioco in un file
CHANGELOG.md          registro delle modifiche
```

I file in `src/` sono script normali (non moduli ES), caricati in ordine da `index.html`:
così il gioco funziona anche aperto da file, senza server.

## Modificare il gioco

1. Modifica `index.html`, `css/` o `src/` (mai `sF1.html` a mano).
2. Rigenera il file unico: `python tools/build.py`. Aggiorna anche il nome della cache
   dell'app in `sw.js`, così i telefoni scaricano la nuova versione.
3. Annota la modifica in `CHANGELOG.md`.
