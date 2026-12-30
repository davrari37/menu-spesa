# Menù e spesa

Menù della settimana, ricettario, dispensa e lista della spesa, in un'app web che si aggiunge alla schermata Home e funziona anche senza rete.

## Installarla

- **iPhone:** apri la pagina in Safari, tocca Condividi, poi «Aggiungi alla schermata Home». Da quel momento apri l'app dall'icona: quello che scrivi nella pagina di Safari non passa all'icona.
- **Android:** apri la pagina in Chrome, menu ⋮, «Aggiungi a schermata Home» o «Installa app».

## Dove stanno i dati

Solo sul telefono di chi usa l'app: nessun account, nessun server, nessuna statistica. Per questo:

- gli aggiornamenti non cancellano ricette e menù;
- togliere l'icona o cancellare i dati dei siti li cancella: salva ogni tanto una copia da Ricette → Copia;
- la copia di sicurezza ha lo stesso formato dell'app Android.

Le ricette si scambiano con un messaggio di testo: chi lo riceve lo copia e lo incolla in Ricette → Importa, su iPhone o Android.

Calorie e nutrienti sono stime informative, non indicazioni mediche.

## Per chi modifica il codice

Non c'è niente da compilare. `js/logica.js` contiene le regole, `js/tabelle.js` alimenti, reparti e formati, `js/temi.js` i colori, `js/cartolina.js` l'immagine del menù di una cena, `js/app.js` le schermate.

- Prove: `npm test` per le regole, confrontate con i risultati dell'app Android; `node prove/schermate.cjs` per le schermate (richiede Playwright).
- **A ogni pubblicazione aumenta `VERSION` in `sw.js`**, altrimenti l'aggiornamento non arriva a chi ha già l'app. Un file nuovo va aggiunto anche all'elenco `FILES`.
- Se cambia il formato dei dati, aumenta `SCHEMA` in `js/logica.js` e aggiungi la conversione in `settle()`: l'app tiene da sola una copia dei dati precedenti.
- Non cambiare nome al repository o all'account: cambierebbe l'indirizzo e le app installate si troverebbero vuote.
