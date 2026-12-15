# Super F1 — Registro delle modifiche

Tutte le modifiche al gioco vanno registrate qui, dalla più recente.
Dal 2026-12-14 (quarta parte) il codice è in `index.html`, `css/` e `src/`; `sF1.html` è generato
da `tools/build.py`. Vedi `README.md`.

## 2026-12-15 (quarta parte)

### Danni anche alle vetture dell'IA
- Con l'opzione "Danni" attiva si danneggiano anche gli avversari: urti contro i muri e contatti
  tra vetture (anche tra due IA) tolgono vita come alla tua.
- Una vettura dell'IA danneggiata perde potenza (fino al 10%) e sotto il 35% fuma.
- Sotto il 45%, se mancano più di un giro e un po', l'IA rientra ai box per farsi riparare. Le
  fermate si vedono come le altre (cartello BOX in classifica, avviso se è vicina a te).
- L'IA non esplode mai: la vita non scende sotto il 15%, così le gare non si svuotano.
- In LAN restano esclusi, come prima.

### Spalti più grandi e profondi
- Tribune coperte: 12 file di posti invece di 8, più profonde (40 px invece di 26), più alte e più
  lunghe (128 px invece di 112).
- Tribune scoperte: 9 file invece di 6, lunghe 88 px invece di 80.
- Il pubblico, i flash e il rumore della folla seguono le nuove misure.

### L'uomo con la bandiera a scacchi
- Sul prato accanto al traguardo, dal lato opposto ai box, su una pedana. È disegnato a dimensione
  doppia per essere visibile.
- Durante la gara tiene la bandiera arrotolata; dall'ultimo giro del primo fino alla fine sventola
  la bandiera a scacchi.

### Parcheggi e laghetti
- 2-3 **parcheggi** per circuito, nel terreno libero:
  - asfalto con le strisce bianche, due file di posti;
  - automobili di 8 colori, ogni tanto un autobus (giallo, bianco o blu) su tre posti;
  - posti liberi (pieni dal 35% all'80%).
- 1-3 **laghetti** dalla forma irregolare, con la riva, l'acqua più scura al centro, riflessi e
  qualche albero sulla sponda. Sabbia intorno a Dune Bay, acqua scura di notte a Neon Bay.

### Pioggia: più effetto e acquazzoni
- Verificato: la pioggia già toglieva aderenza in curva e in frenata, faceva slittare le ruote in
  partenza e abbassava la velocità massima. Misurato con la vettura di riferimento: giro più lento
  del 3,5-4% con pioggia media e del 6-9% con pioggia piena.
- Reso più marcato:
  - aderenza e frenata -40% con pioggia piena (prima -30%);
  - velocità massima -6% (prima -4%).
- Ora il giro è più lento del 5-7% con pioggia media e del 9-12% con pioggia piena; la punta
  massima scende da 318 a 300 km/h.
- **Il meteo può iniziare e poi smettere** (gare da 10 giri, Meteo "Variabile"):
  - se la gara parte asciutta, nel 40% dei casi arriva la pioggia; in metà di questi è un
    acquazzone che poi smette e la pista si asciuga;
  - se parte bagnata, nel 45% dei casi smette; a volte poi ricomincia.
  - Su 400 estrazioni: 58% nessun cambio, 13% pioggia che resta, 13% acquazzone, 11% smette,
    5% smette e ricomincia.
- Corretto: la misura dell'avanzamento della gara (usata anche per il tramonto) partiva già dal
  10% al via; ora parte da zero.

## 2026-12-15 (terza parte)

### Pulsante "Installa app" sempre uguale
- Prima compariva solo quando il browser offriva l'installazione. Chrome la offre un attimo dopo
  il caricamento (il pulsante "spuntava" dopo), non la riofferta per un po' dopo un rifiuto, e
  non la offre se l'app è già installata; Safari e Firefox non la offrono mai. Per questo a volte
  c'era e a volte no.
- Ora c'è sempre quando l'installazione è possibile:
  - da `https://` o `localhost`;
  - su iPhone/iPad;
  - e non con il gioco già aperto come app.
- Se il browser non offre l'installazione, il pulsante spiega come farla dal menu del browser.
- Resta nascosto quando non si può installare: aperto da file (`sF1.html` con doppio clic)
  oppure da un indirizzo LAN `http://192.168…`, che i browser non considerano sicuro.

### Messaggi più in alto
- I messaggi a comparsa ("X (P2) ai box", giro veloce, record, benzina, ecc.) non sono più a metà
  schermo sopra la macchina: stanno in alto, sotto il cartello della curva.
- Sul telefono in verticale stanno sotto la radio del box; in orizzontale a destra della radio,
  così non si coprono.

### Commissari di gara visibili
- Prima ne comparivano pochissimi: quasi tutti i posti scelti cadevano sulla cella occupata dalla
  barriera e venivano scartati. Ora stanno qualche pixel più indietro e sono molti di più (da 36
  a 67 per circuito, prima 8-16).
- Due per curva (prima e dentro la curva) e lungo i rettilinei, a volte in coppia.
- Figura più grande, con contorno scuro, e una bandierina (gialla, verde o blu) verso la pista,
  che ogni tanto sventolano.

### Benzina, gomme e danni in un unico pannello
- I riquadri separati diventano un solo pannello con tre barre una sopra l'altra: **benzina**,
  **gomme**, **danni**. A sinistra di ogni barra c'è l'icona (pompa, gomma, chiave inglese), a
  destra la percentuale, sotto la barra il dettaglio (giri di benzina, aderenza, stato della
  vettura).
- Compaiono solo le righe attive: benzina e gomme con l'opzione "Benzina e gomme", danni con
  l'opzione "Danni".
- La riga in allarme lampeggia con il bordo rosso.
- Le gomme ora hanno una barra come le altre, al posto delle quattro gommine.
- Radio del box e cartello della curva si spostano da soli sotto il pannello, che cambia altezza
  con il numero di righe (su PC, schermi grandi e telefono).

### Danni alla vettura (nuova opzione)
- Opzioni → Giocabilità → **Danni** (Off di serie).
- Nuovo riquadro **Vettura** accanto a benzina e gomme, con la barra della "vita" (Integra / Danni
  lievi / Danni: vai ai box / Danni gravi).
- Ogni urto contro muri o altre vetture toglie vita, in proporzione alla velocità dell'impatto.
- Sotto il 40%: avviso e radio "Box". Una vettura danneggiata perde fino al 10% di potenza e,
  sotto il 35%, fuma.
- Ai box la vettura si **ripara** (anche senza l'opzione benzina e gomme: in quel caso il pit stop
  è solo riparazione, poco più di un secondo).
- A **0%** la vettura si distrugge: esplosione, fumo e fiamme, gara persa. Dopo 2,5 secondi il
  capo squadra parla alla radio con una frase a caso per consolarti; poi i risultati, con
  "Ritirato".
- Solo per la tua vettura, in gara singola e campionato (non in LAN, prove a tempo e qualifiche).

### Box più lunghi e macchina dritta nella piazzola
- La corsia dei box è più lunga: tra una piazzola e l'altra 119 px invece di 71 sui circuiti
  Parco, Monte Riva e Dune Bay. A Neon Bay lo spazio è limitato dalla pista vicina e resta com'era.
- Fermandosi, la vettura viene raddrizzata e centrata nella piazzola, parallela alla corsia.
- Il pit stop costa un po' di più (circa 15-16 s invece di 12).

### Bordo pista più vivo
- **Muri di gomme** continui, da 2 o 3 file, lungo tutto l'esterno delle curve lente (dall'inizio
  alla fine della curva).
- **Commissari** in tuta arancione con banda riflettente: accanto alle postazioni e lungo i
  rettilinei, a volte in coppia; ogni tanto alzano un braccio.
- **Fotografi** soprattutto all'uscita delle curve: scattano col **flash** quando passano le
  vetture.

### Effetti
- **DRS** più marcato: più strisce di velocità, più lunghe, e i bordi dello schermo che si
  scuriscono (effetto tunnel).
- **Urti**: i bordi dello schermo si colorano di rosso, che compare in fretta e sfuma piano; più
  forte l'urto, più intenso il rosso.

## 2026-12-15 (seconda parte)

### Multigiocatore: Crea partita / Partecipa
- **Schermata nuova**: due scelte grandi, come nei giochi, **Crea partita** e **Partecipa**,
  più il nome del pilota.
- **Crea partita**:
  - se il gioco è aperto dal server, crea la partita e si diventa host;
  - se il gioco è aperto da file e il server è già avviato su questo PC, offre **Apri dal
    server**;
  - altrimenti spiega di avviare `avvia_server_lan.bat` (o `.sh`). Un browser non può
    avviare programmi sul PC.
- **Avvio in un clic**: `avvia_server_lan.bat` / `.sh` avviano il server e aprono il
  browser con la partita **già creata** (opzione `--open` del server, pagina `?lan=create`).
- **Indirizzo da passare**: nella lobby un riquadro giallo "Invita gli amici" mostra gli
  indirizzi, con il pulsante **Copia**. Quelli della rete di casa (192.168…) vengono prima
  degli indirizzi VPN.
- **Partecipa**:
  - aperto dal server, mostra la partita in corso (host, piloti, gara in corso) e il
    pulsante **Entra**;
  - aperto da file, si scrive l'indirizzo (la porta 8080 si aggiunge da sola). Il gioco
    controlla prima che ci sia una partita e altrimenti spiega il problema;
  - gli ultimi 4 indirizzi usati restano come pulsanti.
- **Nomi di fantasia**:
  - il gioco sceglie un nome tra 50, come "Turbo Tartaruga", "Capitan Cordolo",
    "Gufo del Giro Veloce";
  - 🎲 ne pesca un altro; si può anche scrivere il proprio, fino a 20 caratteri, anche
    dalla lobby;
  - in una partita i nomi non si ripetono: un nome di fantasia già preso viene cambiato con
    uno libero, un nome scritto a mano riceve un numero ("Luca", "Luca 2").
- **Server**:
  - nuova pagina `/api/info` (indirizzi, piloti, host, gara in corso), leggibile anche dal
    gioco aperto da file;
  - nomi unici gestiti dal server.

### Luce e meteo che cambiano durante le gare lunghe
- Solo nelle gare da **10 giri in su** (gara singola e campionato), mai su Neon Bay
  (notturna).
- **Luce**, scelta a caso a ogni gara:
  - nel 45% dei casi resta giorno;
  - altrimenti il sole cala man mano che la gara avanza: prima una luce dorata, poi il
    rossiccio del tramonto con il bagliore del sole basso da ovest, che gira con la
    telecamera;
  - è a caso anche quanto presto comincia e fin dove arriva: non tutte le gare arrivano al
    tramonto pieno;
  - avviso "Il sole sta calando".
- **Meteo**, solo con Meteo "Variabile":
  - se la gara parte asciutta, nel 35% dei casi arriva la pioggia tra il 25% e il 60% della
    gara;
  - se parte bagnata, nel 40% dei casi smette e la pista si asciuga;
  - il passaggio è graduale: aderenza, frenate, spruzzi, gocce e rumore seguono il bagnato
    passo passo;
  - avviso "Arriva la pioggia!" / "Smette di piovere".
- **In LAN** la luce la estrae il server, quindi è uguale per tutti. Il meteo in LAN resta
  asciutto come prima.

### Gocce sull'obiettivo a forma di goccia
- Non più tonde e grandi ("palle di Natale"): ora sono gocce vere, piccole, larghe circa il
  doppio della scia (3-4 pixel), con la testa tonda in basso e la coda sottile in alto.
- Quando scivolano si allungano. La scia di goccioline resta com'era.

### Festa sul podio sempre attiva
- Tolta l'opzione "Festa sul podio" (Opzioni → Grafica): coppa e coriandoli ci sono sempre
  quando arrivi tra i primi tre.

## 2026-12-15

### Pioggia: gocce sull'obiettivo invece degli schizzi a terra
- **Tolti** gli schizzi sull'asfalto: con la telecamera sempre in movimento non si vedevano.
- **Alleggerite** le strisce della pioggia che cade (circa 40-110 invece di 90-260).
- **Gocce sulla lente della telecamera**, ora protagoniste:
  - si posano, restano ferme e crescono piano;
  - ogni tanto una diventa pesante, o la velocità la stacca, e scivola giù ondeggiando:
    raccoglie le gocce che incontra e lascia una scia di goccioline che svanisce;
  - più si va veloci, più spesso partono e più in fretta corrono;
  - dentro ogni goccia si vede la pista capovolta e ingrandita, come in una vera goccia
    d'acqua, con riflesso in alto e bordo scuro in basso;
  - quelle rimaste ferme a lungo evaporano.

### Qualifiche: uscire di pista non annulla più il giro
- In qualifica il giro resta valido anche uscendo con le ruote o rimettendosi in pista con
  **R**: la penalità è il tempo perso.
- Nella **prova a tempo** la regola resta, per tenere puliti i record e le medaglie.

### Comandi touch in verticale
- I quattro pulsanti si ridimensionano con la larghezza dello schermo (al massimo 86 px): sui
  telefoni stretti o con lo zoom di sistema (es. Galaxy S20 FE con la barra di Chrome) sterzo e
  freno non si sovrappongono più.
- L'insegna "Box" sale sopra i pulsanti in base alla loro altezza.

### DRS manuale
- Nuova opzione **DRS** (Opzioni → Comandi): **Manuale** (di base) o **Automatico** (come prima).
- Manuale: il DRS si apre col pulsante **DRS** (touch), **E** o **Shift** (tastiera), **X** o
  **RB** (gamepad), dentro la zona DRS o poco prima della linea.
  - in gara: dal 2° giro, senza la regola dell'1 s, con un numero fisso di usi per gara,
    giri / 2 arrotondato per eccesso + 1 (3 giri: 3 · 5 giri: 4 · 8 giri: 5 · 10 giri: 6);
  - un uso per zona; si chiude in frenata, fuori pista o a fine zona;
  - in qualifica gli usi sono illimitati;
  - l'IA ha gli stessi usi: li spende per attaccare (entro 1 s) o quando ne ha più dei giri
    rimasti.
- Pulsante touch sopra il gas (in verticale) o a sinistra del freno (in orizzontale): verde
  lampeggiante quando si può aprire, pieno quando è aperto, spento senza usi; mostra gli usi
  rimasti. Anche il riquadro DRS accanto alla velocità mostra gli usi.

## 2026-12-14 (nona parte)

### Qualifiche
- Nuova opzione **Qualifiche** (Opzioni → Giocabilità, attiva di base), per gara singola e
  campionato:
  - da soli in pista: un giro di lancio e **2 giri cronometrati**;
  - tagliare la pista annulla il giro; il DRS è libero nelle sue zone;
  - in alto la posizione provvisoria, il tempo della pole e il distacco dal tuo giro migliore;
  - radio del box quando prendi la pole provvisoria.
- I tempi degli avversari vengono dalla stessa fisica di gara: prima della sessione ogni
  vettura IA fa un giro lanciato da sola, con lo stesso meteo, più una piccola variazione
  (±0,5%). Calcolo: 60–90 ms per pista.
- Alla fine c'è la **griglia di partenza** con i distacchi dalla pole. Pulsanti: "Via alla
  gara", "Ripeti qualifiche", "Menu". Dalla pausa: "Termina qualifiche".
- Senza un giro valido si parte ultimi.
- Nel campionato la griglia delle qualifiche sostituisce l'ordine inverso di classifica
  (che resta se le qualifiche sono spente).
- "Rigioca" dopo la gara rifà anche le qualifiche, con un nuovo meteo.
- In LAN non ci sono qualifiche.

### Pioggia
- Nuova opzione **Meteo** (Opzioni → Giocabilità): Sereno, Variabile (pioggia circa una gara
  su tre, predefinito), Pioggia.
- Il meteo si estrae una volta per evento e vale per qualifiche e gara. La schermata di
  caricamento lo annuncia ("Pioggia", "Pioggia forte"), e al via compare l'aderenza persa.
- **Effetti sulla guida**, per tutti, IA compresa:
  - fino al 30% di aderenza e frenata in meno;
  - meno trazione sotto i 150 km/h;
  - velocità massima −4%.
  L'IA frena prima e fa le curve più piano, con la stessa proporzione.
- **Provato**: gare di 5 giri sulle 4 piste. Sul bagnato il giro è più lento del 5–9%,
  nessuna vettura resta bloccata.
- **Sullo schermo**:
  - pioggia obliqua, più fitta e veloce quando si va forte;
  - cerchi degli schizzi a terra;
  - gocce sull'"obiettivo" che scivolano e vengono spazzate via dalla velocità;
  - luce più scura e bluastra;
  - scia d'acqua dietro le monoposto.
- Icona della pioggia accanto al giro, e il rumore della pioggia sotto il motore.
- La prova a tempo e la LAN sono sempre all'asciutto. Nella demo del menu a volte piove.

### Vibrazione
- Nuova opzione **Vibrazione** (Opzioni → Comandi, attiva di base). Vibrano:
  - gli urti contro muri e vetture, più forte se più forti;
  - i cordoli (colpetti brevi) e l'erba o la ghiaia (vibrazione ruvida);
  - le frenate al limite;
  - le luci del semaforo e il via;
  - l'apertura del DRS.
- Funziona sui telefoni Android e sui gamepad con vibrazione (Chrome, Edge). Su iPhone il
  browser non lo permette.

### DRS automatico
- **Zone**: una o due per circuito, sui rettilinei più lunghi (da 213 a 800 m). Sono segnate
  da una linea bianca tratteggiata con la scritta "DRS" sull'asfalto, e in verde sulla minimappa.
- **Quando si apre**, da solo:
  - in gara, dal 2° giro, se entri nella zona a meno di 1 s da chi ti precede;
  - in qualifica, in ogni zona.
  Si chiude quando freni, esci di pista o finisce la zona. Vale anche per l'IA.
- **Effetto**: meno resistenza dell'aria e velocità massima +7,5% (circa +25 km/h).
- **Si vede**:
  - sulla monoposto il flap dell'ala posteriore si alza;
  - per te: lampo verde ai bordi dello schermo, linee di velocità bianche e verdi che
    sfrecciano, scie d'aria dalle punte dell'ala;
  - fruscio d'aria, bip e piccolo scossone della telecamera;
  - accanto alla velocità la scritta **DRS**: grigia, verde lampeggiante quando sei in
    distanza, verde piena con i km/h verdi quando è aperto.
- In LAN si vede anche il flap aperto degli altri piloti.

## 2026-12-14 (ottava parte)

### Pannelli con angoli arrotondati
- Radio del box e classifica hanno gli angoli **in alto a destra e in basso a sinistra**
  arrotondati (16 px, 22 px su schermo grande); gli altri due restano quasi squadrati.

### HUD sul telefono (provato su Samsung Galaxy S20 FE, 412 × 915)
- **Verticale**: la classifica è più compatta (150 px invece di 168, righe basse): prima
  occupava quasi metà schermo, ora 205 px di altezza invece di 383. La radio usa lo
  spazio liberato.
- **Orizzontale**, dove i comandi si sovrapponevano:
  - benzina e gomme coprivano il cronometro: ora stanno sotto la posizione, senza icone;
  - la classifica copriva Freno e Gas: ora sta in alto a destra, accanto alla pausa,
    con righe compatte, e finisce sopra i pulsanti;
  - radio più piccola (290 px), sotto benzina e gomme;
  - il cartello "››› BOX" va in basso al centro, tra i pulsanti;
  - pannello del pit stop più in alto e più piccolo.
- Su PC non cambia niente, tranne gli angoli.

## 2026-12-14 (settima parte)

### Strategia dei box più intelligente per gli avversari
- **Problema**: con il consumo di prima, per fermarsi una volta sola restavano utili solo
  i giri 3 e 4. Gli avversari finivano ai box quasi tutti insieme, e lontano dalla
  telecamera: dal giocatore non si vedevano.
- **Consumo**: da 13,5% a 11% del serbatoio per giro. Con il 62% iniziale si possono fare
  circa 6 giri, e la sosta unica cade tra il giro 2 e il 5.
  - Chi si ferma presto imbarca più benzina: sosta più lunga e macchina più pesante.
  - Chi allunga si ferma poco, ma gira più a lungo con gomme usate.
- **Piano di gara**: al via ogni avversario riceve un giro di sosta, distribuito su tutta
  la finestra possibile.
- **Decisione a ogni giro**, poco prima dell'entrata box:
  - si ferma subito se la benzina non basta per un altro giro, o se le gomme sono sotto il 22%;
  - non si ferma se la benzina basta fino alla bandiera e le gomme reggono;
  - non si ferma troppo presto: dopo, un pieno deve bastare fino alla fine;
  - **anti-coda**: se un'auto davanti o affiancata (entro 3,5 s) sta entrando o è già nel
    pit lane, resta fuori un giro in più, una sola volta;
  - **undercut**: se è a meno di 1,5 s da chi gli sta davanti e quello non si è ancora
    fermato, a volte (50%) anticipa la sosta di un giro. Mai al primo giro.
- **Provato**: gare da 10 giri sulle 4 piste. Le soste vanno dal giro 2 al 6, al massimo 4
  macchine nello stesso giro (prima fino a 6). Nessuno resta a secco.

### Si vede chi va ai box
- In classifica un'etichetta gialla **BOX** accanto a chi è nel pit lane.
- Quando si ferma il leader o un pilota a due posizioni o meno da te compare l'avviso
  "Okoro (P2) ai box", e si apre la classifica.

## 2026-12-14 (sesta parte)

### Pit stop interattivo
- Prima si cambiano le gomme (0,9 s), poi la benzina entra a velocità costante: il pieno
  richiede 3 s, quindi più benzina serve, più si aspetta.
- Al centro dello schermo una scritta pulsante dice di premere **Accelera** (sul telefono
  **Gas**) per interrompere il rifornimento e ripartire.
  - Non si riparte prima che le gomme siano montate: nel frattempo la scritta dice
    "Cambio gomme in corso…".
  - Se si teneva già premuto l'acceleratore all'arrivo, va rilasciato e premuto di
    nuovo, per non ripartire per sbaglio.
  - Se non si preme niente, la sosta finisce da sola con la benzina che serve.
- Il pannello del pit stop mostra la benzina che sta entrando ("+30% di 62%") e, all'uscita,
  quanta se n'è messa se il rifornimento è stato interrotto.

### Meccanici in pixel
- Davanti a ogni garage aspettano sei meccanici con la tuta della scuderia.
- Quando arriva la loro macchina prendono posizione:
  - quattro alle ruote: la gomma vecchia esce e quella nuova (cerchio rosso) entra;
  - uno con il bocchettone e il tubo della benzina, con qualche goccia;
  - uno con il cartello: rosso, verde quando si può ripartire.

### Entrata e uscita dei box
- Entrata e uscita sono più lunghe (fino a 46 e 36 tratti di pista, prima 24 e 18) e la
  corsia si allarga con una curva morbida, a S.
- La zona tra il bordo pista e la corsia è d'asfalto: prima era erba e l'entrata sembrava
  corta.
- **Cartello "››› BOX"** in basso a destra quando ci si avvicina:
  - frecce animate e metri che mancano all'entrata (da 420 m);
  - sotto i 60 m lampeggia giallo, e "Entra ora" quando si è dentro la svasatura.
- **Provato**: gare di 10 giri sulle 4 piste. Si perdono circa 12 s nel pit lane (7,5 s a
  Neon Bay).

### Pannelli e menu su schermo grande
- Da 1000 × 620 px in su i pannelli sono più grandi:
  - radio da 520 px: volto da 104 px, nome a 36 px, frasi a 25 px;
  - classifica da 360 px; benzina e gomme con valori a 32 px; pannello del pit stop.
  Fino a 1600 px di larghezza benzina e gomme stanno sotto la posizione, per non coprire il
  cronometro.
- Da 1600 × 860 px si ingrandiscono ancora (radio 620 px, classifica 420 px). Le righe
  grandi della classifica si usano solo quando l'altezza basta per 11 piloti.
- **Tutti i menu sono centrati nello schermo**, con il gioco scurito attorno più ai bordi
  che al centro. Su schermi grandi si ingrandiscono (×1,2, ×1,35, ×1,8); la schermata
  Scuderia si dimensiona già da sola.

### Audio
- **Sigla nei menu**: un motivetto originale di 8 battute, generato dal gioco (melodia,
  basso, arpeggio, batteria). Parte al primo tocco o tasto, perché i browser non lasciano
  suonare prima, e si ferma in gara e in pausa.
- **Pubblico**: brusio di voci che sale vicino alle tribune, con boati casuali e un boato
  al via.
- Due nuove voci in Opzioni → Audio: "Musica nei menu" e "Pubblico".

### Icona
- Nuova icona: tutto lo sfondo è una **bandiera a scacchi**, con al centro **sF1** in
  lettere pixel rosse con il contorno bianco e un filo scuro, perché si legga anche sui quadri
  bianchi. La macchina non c'è più.
- La disegna `tools/make_icons.py`, che crea le 4 icone dell'app.
- Il file unico `sF1.html` ha la stessa icona incorporata nella scheda del browser.

## 2026-12-14 (quinta parte)

### 11 monoposto in gara
- Tre nuove scuderie inventate, ognuna con livrea, pilota IA e team principal per la
  radio del box:
  - **Vulcano Corse**, bordeaux/arancio, pilota A. Moretti;
  - **Aurora F1 Team**, azzurro/bianco, pilota E. Lindgren;
  - **Sole Motorsport**, giallo/nero, pilota R. Costa.
- In griglia ci sono 11 vetture: tu parti dal centro.
- Campionato: punti fino al 10° posto (25, 18, 15, 12, 10, 8, 6, 4, 2, 1).
- In LAN si gioca fino a 11 piloti.

### Avversari più veloci in curva
- Ogni livello ha un fattore di velocità in curva per l'IA: Facile +2%, Normale +3,5%,
  Difficile +5,5%. L'IA riceve anche l'aderenza necessaria per tenere la traiettoria.
- Rispetto a prima, a Monza il giro mediano dell'IA scende di circa 0,5 s a Normale
  e 0,4 s a Difficile; a Facile quasi nessun cambiamento.

### Benzina e gomme (Opzioni → Giocabilità)
- Con l'opzione attiva le gare (singola, campionato, LAN) sono di **10 giri**.
- **Benzina**:
  - si parte con il 62% del serbatoio, circa metà gara, come nella F1 dei rifornimenti;
  - il consumo dipende dalla strada fatta e da quanto si accelera;
  - con il serbatoio pieno l'auto è un po' più pesante (fino a −5% di accelerazione);
  - a secco resta solo il 25% della potenza, per arrivare ai box.
- **Gomme**: si consumano a ogni giro, di più nelle sbandate, nelle frenate al limite e
  fuori pista. L'aderenza cala piano fino al 50%, poi più in fretta.
- **Riquadri in alto**:
  - benzina: percentuale, barra e giri che restano;
  - gomme: quattro gomme colorate, percentuale e aderenza.
  Il riquadro lampeggia quando serve rientrare.
- **Avvisi**: messaggio e radio del box ("Box, box!") quando la benzina non basta per
  arrivare in fondo o le gomme sono finite.

### Pit lane e pit stop
- Su ogni circuito c'è una corsia box accanto al rettilineo d'arrivo:
  - entrata svasata con la linea bianca;
  - corsia veloce più corsia di lavoro, dietro il muretto;
  - 11 piazzole con i colori delle scuderie;
  - garage allineati;
  - uscita che rientra in pista.
- Si entra guidando nella svasatura. Da lì la vettura va da sola: limitatore a 120 km/h,
  fermata alla propria piazzola, servizio, ripartenza fino al rientro in pista.
- **Durata della sosta**:
  - il rifornimento è lineare, 3 s per il pieno: più benzina serve, più dura, al massimo 3 s;
  - le gomme si cambiano nello stesso tempo (0,9 s);
  - la sosta dura il più lungo dei due, più 0,3 s.
  Un pannello mostra benzina aggiunta, secondi e avanzamento.
- La benzina messa è quella che serve per finire la gara, più un margine.
- L'IA si ferma anche lei. Ogni vettura ha la sua strategia: chi si ferma prima imbarca
  più benzina e sosta più a lungo. A volte fa due soste se finisce le gomme.
- Nel pit lane le vetture non si urtano tra loro, così nessuno resta bloccato dietro
  un'auto ferma.
- Senza l'opzione la corsia box resta disegnata ma è chiusa.
- **Provato**: gare complete di 10 giri sulle 4 piste. Tutte le 11 vetture si fermano, con
  soste di 2,1–2,7 s e circa 14 s persi nel pit lane (11 s a Neon Bay); nessuna resta
  a secco.

### Semaforo di partenza come in F1
- In alto compare in grande il semaforo con cinque gruppi da quattro luci. Le due luci
  basse di ogni gruppo si accendono rosse una alla volta, poi si spengono tutte insieme
  ed è il via.
- Le stesse luci si accendono anche sul portale sopra la griglia, in pista.

### Radio del box: voce a linea singola
- Lo spettrogramma è sostituito da una **linea singola che vibra** (oscilloscopio) nel
  colore della scuderia, con un alone, che segue il volume della voce.

### Pannelli più grandi su PC
- Su schermi da almeno 1000 × 620 px:
  - la radio passa da 320 a 440 px, con volto più grande, nome a 30 px e frasi a 21 px;
  - la classifica passa da 212 a 300 px, con tempi a 17–18 px.
- Telefono in verticale: benzina e gomme sotto il cronometro, pannello del pit stop in
  basso sopra i pulsanti, radio accanto alla classifica.

## 2026-12-14 (quarta parte)

### Struttura a moduli
- Il file unico è diviso in:
  - `index.html`, cioè la pagina;
  - `css/style.css`;
  - 18 file in `src/`, uno per argomento: piste, modelli, fisica, rendering, HUD,
    radio, rete, menu…
- Sono script normali, caricati in ordine, quindi il gioco si apre anche con doppio clic
  senza server.
- `tools/build.py` (solo Python standard) ricrea `sF1.html` con tutto il gioco in un file.
- Nessun cambiamento di gioco: le gare di prova danno gli stessi risultati di prima.

### App installabile (PWA)
- `manifest.webmanifest`, icone (monoposto pixel su pista scura) e `sw.js`.
- Il gioco si installa dal browser, si apre a schermo intero e funziona offline.
- Nuovo pulsante **Installa app** nel menu, quando il browser lo permette.
- La build cambia da sola il nome della cache, così l'app installata si aggiorna.
- Serve un indirizzo https o localhost; da file o da `http://192.168.x.x` il gioco
  funziona, ma non si installa.

### Gioco in LAN
- Nuovo **server** `server/server.py`, solo libreria standard di Python, senza installare
  niente. Fa due cose:
  - invia il gioco ai browser della rete;
  - gestisce la lobby via WebSocket.
- Avvio: `avvia_server_lan.bat` (Windows) o `avvia_server_lan.sh` (Linux/Mac). La finestra
  mostra gli indirizzi da aprire.
- Nuovo menu **Gioca in LAN**: nome del pilota, lobby con l'elenco dei piloti e lo stato
  (pronto, in gara, nei risultati), scelta della scuderia (una per pilota).
- L'host (★) sceglie circuito, giri, avversari IA (sì/no) e livello IA, poi avvia la gara.
- Fino a 8 piloti; con l'IA attiva i posti liberi vanno ai piloti IA.
- In gara:
  - ogni browser simula la propria monoposto e la invia 20 volte al secondo;
  - l'host simula anche l'IA;
  - le altre vetture sono interpolate con 100 ms di ritardo per muoversi fluide;
  - sopra le vetture degli altri piloti c'è il loro nome.
- Il semaforo parte insieme per tutti, con lo stesso tempo di attesa casuale.
  L'ordine d'arrivo è deciso dai tempi di gara.
- Menu di pausa in rete: la gara non si ferma; si può riprendere o abbandonare.
- Casi particolari:
  - se l'host esce, il pilota successivo diventa host e prende l'IA;
  - chi abbandona viene tolto dalla gara degli altri;
  - se cade la connessione, gli avversari passano all'IA locale e la gara continua.
- Dopo l'arrivo: **Torna alla lobby** per la gara successiva.
- Classifica, radio del box, pannello posizioni e risultati mostrano il nome dei piloti
  in rete.

## 2026-12-14 (terza parte)

### Flash dei fotografi sulle tribune
- Quando la vettura inquadrata passa vicino a una tribuna, sugli spalti scattano i flash
  delle macchine fotografiche: più ci si avvicina, più flash. Solo nel tratto di tribuna
  vicino alla vettura.

### Radio del box
- Quando fai il **giro veloce** in gara (o un **record** nella prova a tempo) compare a
  sinistra un pannello scuro "Radio box" con il **team principal** della tua scuderia.
- Otto team principal inventati, uno per scuderia, ognuno col suo **ritratto in pixel art**
  (capelli, barba, occhiali, cuffie con i colori della squadra) e la bocca che si muove
  mentre parla.
- Mentre parla scorre uno **spettrogramma** nei colori della scuderia e sotto compare in
  bianco il testo, lettera per lettera.
- 22 messaggi per il giro veloce e 4 per il record, con il tempo del giro; non si
  ripetono a breve.
- Nuova impostazione **Audio → Radio del box**:
  - *Muta*: solo pannello e testo;
  - *Radio* (predefinita): una "voce" sintetica effetto radio (sillabe filtrate, gracchio
    e bip finale), diversa per ogni team principal;
  - *Voce*: legge davvero la frase con la sintesi vocale italiana del sistema, se presente.

### Classifica in gara
- A ogni passaggio sul traguardo e a metà dei giri dispari compare a destra un pannello
  con **le posizioni di tutti** e il **distacco dal primo** (in secondi, o in giri se
  doppiati), aggiornato in tempo reale. La tua riga è evidenziata in rosso con "TU".
- I pannelli entrano e escono con un'animazione di **srotolamento**: prima una striscia
  sottile che si allarga, poi si apre verso il basso; le righe della classifica entrano
  una dopo l'altra. Con "riduci movimento" attivo nel sistema le animazioni sono disattivate.

## 2026-12-14 (seconda parte)

### Monoposto in stile 2026
- Nuovo modello voxel, sempre pixel art, con le proporzioni delle F1 2026: più strette e
  con passo più corto (38 × 15 voxel ≈ 5,5 × 1,9 m nella scala del gioco).
- Dettagli: fondo piatto e diffusore, ala anteriore semplice con flap attivo, ala
  posteriore con flap attivo e paratie, halo, pance a "bottiglia di Coca-Cola" con prese
  d'aria, airbox sopra il pilota, pinna, specchietti, sospensioni, cerchi da 18",
  luce posteriore. Livrea con i tre colori di ogni squadra.

### Scuderia: anteprima più grande e dati veri
- La vettura in anteprima è più grande e si può **girare trascinandola** col mouse o
  col dito; dopo 2 secondi riprende a ruotare da sola.
- Le statistiche sono ora **cinque** e corrispondono esattamente a quello che usa la
  fisica di gara:
  - **Velocità max** (km/h o mph);
  - **Accelerazione**: tempo 0-200 km/h;
  - **Frenata**: metri da 300 a 100 km/h (nuovo parametro, ora usato in frenata);
  - **Tenuta in curva**: aderenza laterale rispetto alla media;
  - **Agilità**: rapidità di rotazione della vettura (nuovo parametro, ora usato nello sterzo).
- Le barre confrontano le otto vetture tra loro (la più forte piena, la più debole corta);
  accanto c'è il valore numerico.
- **Differenze ridotte**: ogni parametro varia al massimo di circa ±1,5% (prima fino al
  5%). Tempo 0-200 tra 0,90 e 0,92 s, velocità massima tra 326 e 335 km/h.
  Le caratteristiche descritte da ogni squadra sono rispettate (es. Tempesta: la più
  veloce sul dritto ma la peggiore in frenata; Foresta: la più agile, accelerazione più
  debole; Onyx: la migliore in frenata).

### Tribune più lunghe
- Le tribune coperte sono lunghe il doppio (112 px invece di 56), con scalette tra i
  settori, piloni del tetto ogni 18 px e pubblicità sul parapetto. Le tribune scoperte
  passano da 40 a 80 px.
- Dove una tribuna lunga non ci sta (curve strette, poco spazio) vengono messe due
  sezioni corte.
- Il rettilineo principale e le curve lente hanno file continue di tribune.

### Pubblicità
- **A terra**: loghi dipinti sulle vie di fuga (erba, sabbia, asfalto), in gruppi di tre,
  orientati in modo da leggersi dalla vettura.
- **Sopra la pista**: fino a 6 portali per circuito sui rettilinei: portali con
  striscione e passerelle pedonali, con la scritta dello sponsor leggibile mentre ci si
  passa sotto.
- Gli sponsor sono inventati (Super F1, Turbola, Pneuma, Velox, Gomma, Volta, Blu Mare,
  Gran Premio) e scritti con un font pixel 3×5, nello stile del gioco.

### Tecnica
- Le scritte degli striscioni sono disegnate come cartelloni rivolti verso la
  telecamera: le facce verticali dei modelli a strati sono alte solo 1 px per strato
  e non bastano per le lettere.
- Gli oggetti grandi vengono disegnati anche quando sono in parte fuori dallo schermo,
  per evitare che le tribune lunghe compaiano all'improvviso.

## 2026-12-14

### Nome
- Il gioco si chiama ora **Super F1** (titolo della pagina, logo del menu, descrizione).
- I salvataggi usano una nuova chiave (`superf1.v1`): i record, i fantasmi e le medaglie
  del vecchio "Apex GP" erano legati ai vecchi tracciati e non sono più validi.
  Si riparte da zero. Il campionato riparte dal primo GP.

### Scelta della macchina (Scuderia)
- La vettura che ruota è ora **al centro dello schermo**, più grande, con le frecce
  ai due lati. Nome della squadra, statistiche e colori sono centrati sotto la vettura.
- Il blocco è centrato anche in verticale. Sui telefoni in orizzontale (schermi bassi)
  vettura e dati tornano affiancati, per non dover scorrere.

### Circuiti più realistici
- I quattro circuiti sono stati ridisegnati sui tracciati veri, descritti come li
  descriverebbe un pilota: rettilinei e curve con angolo e raggio.
  - **Autodromo del Parco** (ispirato a Monza): rettifilo, prima variante, Curva
    Grande, Roggia, le due di Lesmo, Ascari e Parabolica. 3,6 km.
  - **Circuito di Monte Riva** (ispirato a Monte Carlo): Sainte Dévote, salita,
    Massenet e Casinò, Mirabeau, tornante, Portier, tunnel, chicane, Tabac, piscine,
    Rascasse. 2,3 km.
  - **Dune Bay International** (ispirato a Sakhir): curva 1 a tornante, misto veloce
    al centro, lunghi rettilinei, vie di fuga in sabbia. 2,8 km.
  - **Neon Bay Night Race** (ispirato a Marina Bay, in notturna): angoli a 90°, ponte,
    tornante, esse sotto le tribune. 2,6 km.
- **Proporzioni pista/vettura**: la larghezza della pista è ora per circuito e
  proporzionata alla monoposto (circa 2,1–2,7 lunghezze di macchina, come nella realtà):
  88–90 px sui circuiti permanenti, 70–76 px su quelli cittadini (prima 72 px ovunque).
- I tornanti hanno un raggio minimo legato alla larghezza della pista, così il bordo
  interno non si chiude su se stesso.
- I giri sono più lunghi (circa 33–44 s contro i ~25 s di prima). Le opzioni di
  durata gara sono ora 3, 5, 8, 10 giri (predefinito 3).

### Edifici da circuito invece delle case
- Eliminati i palazzi e i grattacieli. Al loro posto ci sono costruzioni da circuito:
  - **tribune coperte** lungo il rettilineo principale e all'esterno delle curve lente;
  - **tribune scoperte** all'interno delle curve e lungo i rettilinei;
  - **edificio box** con le saracinesche delle squadre, sala hospitality vetrata e
    **corsia box** disegnata davanti;
  - **torre di controllo** vicino al traguardo;
  - **paddock** con i **motorhome** delle squadre e le **tende hospitality**;
  - **maxischermi** rivolti verso le tribune, **torrette delle telecamere TV**;
  - **ponti pubblicitari** sopra i rettilinei lunghi.
- Sotto tribune ed edifici è dipinto il piazzale in cemento/asfalto.
- Alberi, lampioni e ombrelloni riempiono lo spazio rimasto libero.

### Coppa e festa sul podio
- Se arrivi **1°, 2° o 3°**, al centro dello schermo appare una **coppa** in voxel
  che ruota, **d'oro, d'argento o di bronzo** secondo la posizione, con raggi di luce,
  la scritta ("Vittoria!", "2° posto", "3° posto"), una **pioggia di coriandoli**
  (esplosione dal centro, due cannoni dagli angoli in basso, poi pioggia dall'alto)
  e una fanfara.
- Con il podio la schermata dei risultati arriva dopo 6 secondi invece di 3, per
  goderti la festa; i coriandoli continuano a cadere sopra la classifica.
- Vincendo il **campionato**, la coppa d'oro appare anche sulla classifica finale.
- Si può spegnere in Opzioni → Grafica → "Festa sul podio".

### Opzioni divise per schede
- Le opzioni sono organizzate in schede: **Giocabilità**, **Grafica**, **Audio**,
  **Comandi**, **Dati**.
  - Giocabilità: difficoltà, sterzo.
  - Grafica: telecamera, unità di velocità, festa sul podio.
  - Audio: audio on/off.
  - Comandi: pulsanti touch, riepilogo tastiera e gamepad.
  - Dati: azzera progressi.

### Sterzo regolabile
- Nuova opzione **Sterzo** (Opzioni → Giocabilità), per tastiera e pulsanti touch:

  | Profilo | Entrata | Ritorno al centro | Sterzo tolto alla velocità massima | Risposta |
  |---|---|---|---|---|
  | **Classico** | 6,5/s | 6,5/s | 25% | lineare: identico a prima |
  | **Diretto** | 14/s | 16/s | 15% | lineare, secco e immediato |
  | **Morbido** | 3,6/s | 5/s | 35% | lineare, graduale |
  | **Progressivo** | 5/s | 12/s | 20% | curva (esponente 1,8): preciso nei piccoli tocchi |
  | **Assistito** | 7/s | 9/s | 50% | lineare, molto stabile nei curvoni veloci |

  "Entrata" è quanto rapidamente il volante arriva a fondo corsa tenendo premuto,
  "ritorno" quanto rapidamente torna dritto quando lasci o inverti.
- Lo stick analogico del gamepad non cambia: resta sempre diretto.

### Tecnica
- Il terreno della pista è disegnato a "mattonelle" da 256 px solo dove serve (pista,
  vie di fuga, piazzali); il resto è un motivo ripetuto disegnato al volo. Con le piste
  più grandi la memoria resta contenuta, e resta in memoria un solo circuito dipinto alla
  volta. Il rendering misurato è leggermente più veloce di prima.
- Il terreno ha una variazione di colore morbida e senza cuciture al posto delle macchie
  casuali (che non si potevano dividere in mattonelle).
