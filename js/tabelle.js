// Tabelle condivise con l'app Android. Le espressioni sono senza accenti: si confrontano con testi senza accenti.

/** Alimenti: espressione, poi kcal, proteine, carboidrati e grassi per 100 g, e peso di un pezzo in grammi. Vince la prima riga. */
export const FOODS = [
  ["fiocchi di latte", 95.0, 11.0, 3.5, 4.3, null],
  ["latte di (soia|mandorl\\w+|avena|riso)", 45.0, 2.0, 5.0, 2.0, null],
  ["latte (intero|fresco intero)", 64.0, 3.3, 4.9, 3.6, null],
  ["latte scremato", 35.0, 3.5, 5.0, 0.2, null],
  ["\\blatte\\b", 47.0, 3.4, 5.0, 1.6, null],
  ["yogurt greco (0|magro)", 57.0, 10.0, 3.6, 0.3, null],
  ["yogurt greco", 97.0, 9.0, 4.0, 5.0, null],
  ["yogurt", 63.0, 3.8, 4.5, 3.5, 125.0],
  ["tuorl", 325.0, 16.0, 1.0, 29.0, 18.0],
  ["album", 48.0, 10.7, 0.7, 0.1, 35.0],
  ["\\b(uova|uovo)\\b", 143.0, 12.5, 0.7, 9.7, 55.0],
  ["grana|parmigian", 392.0, 33.0, 0.0, 28.0, null],
  ["pecorino", 390.0, 26.0, 0.5, 32.0, null],
  ["mozzarell", 253.0, 18.7, 0.7, 19.5, 125.0],
  ["ricott", 146.0, 8.8, 3.5, 10.9, null],
  ["\\bfeta\\b", 264.0, 14.0, 4.0, 21.0, null],
  ["stracchin|crescenza", 281.0, 18.5, 1.0, 25.0, null],
  ["gorgonzola", 330.0, 19.0, 1.0, 28.0, null],
  ["formaggio spalmabile|philadelphia", 240.0, 5.5, 4.0, 22.0, null],
  ["formagg|scamorza|provol|fontina|emmental", 360.0, 25.0, 1.0, 28.0, null],
  ["burro di arachidi", 600.0, 25.0, 16.0, 50.0, null],
  ["burro", 750.0, 0.8, 1.0, 83.0, null],
  ["panna", 330.0, 2.3, 3.0, 35.0, null],
  ["petto di pollo|petto di tacchino", 105.0, 23.0, 0.0, 1.2, null],
  ["fes[ao] di tacchino", 107.0, 24.0, 0.0, 1.2, null],
  ["cosc\\w+ di pollo|sovracosc", 125.0, 18.5, 0.0, 5.5, null],
  ["pollo|tacchino", 120.0, 21.0, 0.0, 4.0, null],
  ["macinat|hamburger", 190.0, 19.0, 0.0, 12.5, null],
  ["bresaola", 151.0, 32.0, 0.0, 2.6, null],
  ["prosciutto cotto|\\bcotto\\b", 150.0, 19.8, 1.0, 7.6, null],
  ["prosciutto|\\bcrudo\\b|speck", 224.0, 26.0, 0.0, 13.0, null],
  ["pancetta|guanciale|lardo", 500.0, 12.0, 0.0, 50.0, null],
  ["salsicc", 300.0, 15.0, 0.6, 26.0, 100.0],
  ["salame|mortadella|wurstel|wrstel", 350.0, 18.0, 1.5, 30.0, null],
  ["maiale|lonza|arista", 143.0, 21.0, 0.0, 6.5, null],
  ["manzo|vitell|bovin|bistecc|\\bcarne", 130.0, 21.0, 0.0, 5.0, null],
  ["agnello", 160.0, 20.0, 0.0, 9.0, null],
  ["tonno (in scatola|sott'olio|sottolio)", 190.0, 25.0, 0.0, 10.0, null],
  ["tonno al naturale", 105.0, 25.0, 0.0, 0.5, null],
  ["tonno", 130.0, 23.0, 0.0, 4.0, null],
  ["salmone affumicato", 147.0, 25.0, 1.2, 4.5, null],
  ["salmone", 200.0, 20.0, 0.0, 13.0, null],
  ["merluzzo|nasello|platessa|sogliola|orata|branzino|spigola|\\bpesce", 85.0, 18.0, 0.0, 1.3, null],
  ["gamber|calamar|seppi|polpo|cozze|vongole", 80.0, 15.0, 2.0, 1.3, null],
  ["acciugh|alici|sgombro|sardin", 150.0, 19.0, 0.5, 8.0, null],
  ["tofu", 120.0, 12.0, 2.0, 7.5, null],
  ["gnocchi", 155.0, 4.0, 33.0, 0.5, null],
  ["pasta (all'uovo|fresca)", 285.0, 11.0, 55.0, 3.0, null],
  ["pasta sfoglia|pasta brise", 400.0, 6.0, 37.0, 25.0, null],
  ["\\bpasta\\b|spaghetti|penne|fusilli|linguine|rigatoni|tagliatelle|lasagn", 353.0, 11.5, 72.0, 1.5, null],
  ["\\briso\\b", 345.0, 7.0, 78.0, 0.7, null],
  ["fiocchi d'avena|\\bavena\\b", 375.0, 13.0, 60.0, 7.0, null],
  ["farro|orzo", 335.0, 12.5, 66.0, 2.0, null],
  ["quinoa", 368.0, 14.0, 64.0, 6.0, null],
  ["cous\\s?cous|bulgur", 360.0, 12.5, 72.0, 1.2, null],
  ["polenta|farina di mais", 360.0, 8.0, 78.0, 2.0, null],
  ["farina", 343.0, 11.0, 73.0, 1.0, null],
  ["fecola|amido|maizena", 345.0, 0.5, 86.0, 0.2, null],
  ["pangrattato|pan grattato", 355.0, 11.0, 72.0, 3.0, null],
  ["pane integrale", 235.0, 8.5, 42.0, 2.5, null],
  ["\\bpane\\b|panin", 270.0, 8.5, 55.0, 1.5, 70.0],
  ["piadin", 315.0, 8.0, 48.0, 10.0, 100.0],
  ["fette biscottate", 400.0, 11.0, 76.0, 6.0, 9.0],
  ["cracker|grissin", 430.0, 10.0, 72.0, 11.0, null],
  ["cereali|granola|muesli", 400.0, 9.0, 68.0, 9.0, null],
  ["lenticchie|ceci|fagioli|legumi|piselli secchi|fave secche", 320.0, 22.0, 50.0, 3.0, null],
  ["piselli", 76.0, 5.5, 10.0, 0.5, null],
  ["hummus", 240.0, 7.5, 13.0, 17.0, null],
  ["patat\\w+ dolc|batat", 86.0, 1.6, 19.0, 0.1, 180.0],
  ["patat", 80.0, 2.0, 17.5, 0.1, 150.0],
  ["passata|pelati|polpa di pomodoro", 30.0, 1.4, 5.0, 0.2, null],
  ["concentrato di pomodoro", 90.0, 4.5, 17.0, 0.4, null],
  ["pomodor", 19.0, 1.0, 3.0, 0.2, 100.0],
  ["insalat|lattuga|rucola|radicchi|songino|valeriana", 16.0, 1.5, 2.0, 0.2, null],
  ["spinac|biet[ae]|cicoria", 25.0, 3.0, 2.0, 0.5, null],
  ["zucchin", 16.0, 1.8, 1.8, 0.1, 200.0],
  ["zucca", 22.0, 1.1, 3.5, 0.1, null],
  ["melanzan", 20.0, 1.1, 2.6, 0.4, 300.0],
  ["peperoni|peperone", 26.0, 1.0, 4.8, 0.3, 200.0],
  ["peperoncin|zenzero", 40.0, 2.0, 8.0, 0.4, 5.0],
  ["carot", 37.0, 1.1, 7.6, 0.2, 80.0],
  ["cipoll|scalogn|porr", 30.0, 1.1, 5.7, 0.1, 120.0],
  ["aglio", 120.0, 5.0, 24.0, 0.5, 5.0],
  ["sedano|finocch|cetriol|ravanell", 14.0, 0.9, 2.2, 0.2, 150.0],
  ["broccol|cavol|verz", 30.0, 3.0, 3.5, 0.3, null],
  ["fung", 22.0, 3.5, 1.0, 0.5, null],
  ["asparag|fagiolin|carciof", 25.0, 2.5, 3.5, 0.2, null],
  ["\\bmais\\b", 95.0, 3.0, 18.0, 1.2, null],
  ["olive", 180.0, 1.0, 2.0, 18.0, null],
  ["avocado", 165.0, 2.0, 2.0, 16.0, 150.0],
  ["verdur|minestrone", 25.0, 1.5, 4.0, 0.3, null],
  ["banan", 90.0, 1.2, 20.5, 0.3, 120.0],
  ["mel[ae]\\b", 52.0, 0.3, 12.5, 0.2, 180.0],
  ["per[ae]\\b", 53.0, 0.4, 12.0, 0.1, 180.0],
  ["aranc", 42.0, 0.8, 8.8, 0.2, 200.0],
  ["mandarin|clementin", 50.0, 0.9, 11.0, 0.2, 70.0],
  ["limon", 15.0, 0.6, 2.5, 0.1, 100.0],
  ["kiwi", 50.0, 1.2, 10.0, 0.5, 80.0],
  ["uva\\b", 66.0, 0.5, 16.0, 0.2, null],
  ["fragol|lampon|mirtill|\\bmore\\b|frutti di bosco", 42.0, 0.9, 8.0, 0.4, null],
  ["pesc[ah]|albicocc|ananas|melon|anguri|prugn|ciliegi", 40.0, 0.7, 9.0, 0.2, 150.0],
  ["frutta secca|mandorl|noci\\b|nocciol|pistacch|anacard|arachid", 610.0, 20.0, 12.0, 54.0, null],
  ["semi di", 540.0, 20.0, 20.0, 42.0, null],
  ["uvetta|dattero|datteri|albicocche secche", 290.0, 2.5, 69.0, 0.5, null],
  ["\\bolio\\b", 899.0, 0.0, 0.0, 99.9, null],
  ["maionese", 680.0, 1.5, 2.0, 75.0, null],
  ["pesto", 480.0, 5.0, 6.0, 48.0, null],
  ["miele|marmellat|confettur|sciroppo", 290.0, 0.5, 72.0, 0.0, null],
  ["zucchero", 392.0, 0.0, 100.0, 0.0, null],
  ["cioccolat", 545.0, 7.0, 50.0, 35.0, null],
  ["cacao", 350.0, 20.0, 15.0, 22.0, null],
  ["nutella|crema di nocciole", 540.0, 6.0, 57.0, 31.0, null],
  ["biscott", 440.0, 7.0, 72.0, 14.0, 10.0],
  ["lievito di birra", 0.0, 0.0, 0.0, 0.0, null],
  ["aceto", 40.0, 3.0, 4.0, 1.0, null],
  ["acqua tonica|\\btonica\\b|ginger (beer|ale)|\\bcola\\b", 35.0, 0.0, 8.8, 0.0, null],
  ["\\blime\\b", 30.0, 0.7, 8.0, 0.2, 70.0],
  ["prosecc|spumant|champagne|franciacorta|cava\\b", 80.0, 0.2, 2.0, 0.0, 750.0],
  ["vermut|vermouth|martini|marsala|\\bporto\\b|passito|vin santo|sherry", 150.0, 0.1, 14.0, 0.0, 750.0],
  ["\\baperol|select", 150.0, 0.0, 20.0, 0.0, 700.0],
  ["\\bgin\\b|vodka|\\brh?um\\b|whisk|bourbon|tequila|mezcal|grappa|cognac|brandy|cachaca|pisco", 225.0, 0.0, 0.0, 0.0, 700.0],
  ["campari|bitter|liquor|^amar[oi]\\b|limoncell|triple sec|cointreau|sambuca|amaretto|nocino|maraschino|baileys|cynar", 290.0, 0.0, 30.0, 0.0, 700.0],
  ["\\bvino|lambrusco|chianti|\\bsidro", 75.0, 0.1, 1.0, 0.0, 750.0],
  ["birr[ae]", 38.0, 0.4, 3.5, 0.0, 330.0],
  ["aceto|salsa di soia|senape", 40.0, 3.0, 4.0, 1.0, null],
  ["brodo", 5.0, 0.4, 0.5, 0.2, null],
  ["acqua|\\bsoda\\b|ghiaccio|\\bsale\\b|\\bpepe\\b|basilico|prezzemolo|rosmarino|salvia|origano|timo\\b|menta|alloro|spezie|cumino|curry|zafferano|maggiorana|chiodi di garofano|coriandolo|cardamomo|anice stellato|garam masala|pimento|sumac|curcuma|paprika|cannella|noce moscata|lievito|bicarbonato|caffe|\\bte\\b", 0.0, 0.0, 0.0, 0.0, null],
];

export const DEPS = ["Ortofrutta", "Carne e pesce", "Latticini e uova", "Pane e cereali", "Dispensa", "Surgelati", "Vini e liquori", "Casa e igiene", "Altro"];

/** Reparto suggerito in base al nome. */
export const GUESS = [
  ["Casa e igiene", "detersiv|sapone|shampoo|bagnoschiuma|dentifric|spazzolin|spugn|candeggin|ammorbid|sgrassat|tovagliol|fazzolett|scottex|carta (igienica|da cucina|forno)|pellicola|alluminio|sacchett|sacchi"],
  ["Surgelati", "surgelat"],
  ["Vini e liquori", "^(?!(aceto|lievito|aroma|gelatina|riduzione|glassa|cioccolat|caramelle|torta|pane)\\b)(?!(?!liquor|grappa|vodka).*\\b(al|alla|allo) )(?!.*\\bda (vino|birra|cocktail|liquore|spumante))(.*\\b(vin[oi]|birr[ae]|prosecc\\w+|spumant\\w+|champagne|franciacorta|lambrusco|chianti|passito|vin santo|vermut|vermouth|marsala|sherry|gin|vodka|rh?um|whisky|whiskey|tequila|mezcal|grappa|cognac|brandy|cachaca|liquor\\w+|limoncello|sambuca|nocino|maraschino|triple sec|cointreau|baileys|cynar|campari|aperol|bitter|angostura|sidro)\\b|amar[oi]\\b|amaretto\\b|martini\\b|porto\\b|bourbon\\b|select$|pisco\\b|moscato\\b)"],
  ["Dispensa", "passata|pelati|\\bolio|aceto|sale\\b|pepe\\b|zucchero|miele|farina|lievito|lenticchie|ceci\\b|fagioli\\b|tonno in|caffe|\\bte\\b|cacao|mandorle|noci\\b|nocciole|frutta secca|spezie|origano|paprika|curry|cumino|curcuma|cannella|zafferano|noce moscata|chiodi di garofano|coriandolo|cardamomo|anice stellato|garam masala|pimento|sumac|brodo|marmellata|dado\\b"],
  ["Pane e cereali", "\\bpane\\b|panin|pasta|spaghetti|penne|\\briso\\b|avena|farro|\\borzo|cous|fette bisc|cereali|gnocchi"],
  ["Latticini e uova", "latte|yogurt|uov|burro|formagg|mozzarell|parmigian|ricott|feta\\b|panna|\\bgrana|pecorino"],
  ["Carne e pesce", "pollo|manzo|maiale|tacchino|vitello|salmone|merluzzo|tonno|pesce|gamber|prosciutto|pancetta|guanciale|salsicc|macinat|bresaola|orata|\\bcarne"],
  ["Ortofrutta", "pomodor|insalat|zucchin|carot|cipoll|aglio|patat|melanzan|peperon|spinac|limon|mel[ae]\\b|banan|frutt|sedano|basilico|prezzemolo|broccol|fung|zucca|lattuga|aranc|\\bper[ae]\\b|finocch|cavol|mirtill|lampon|fragol|rosmarino|avocado|cetriol|verdur|\\blime\\b|\\bmenta\\b"],
];

/** Formati in vendita di partenza: espressione, formati, unità. */
export const PACKS = [
  ["^(pasta|spaghetti|spaghettoni|penne|fusilli|linguine|rigatoni|farfalle|bucatini|mezze maniche|paccheri|maccheroni|conchiglie|reginette|ditalini)\\b(?!.*(fresc|sfoglia|uovo|bris|frolla|pizza|acciugh|mandorl|\\bdi\\b))", [500.0, 1000.0], "g"],
  ["^riso( (basmati|arborio|carnaroli|integrale|vialone nano|parboiled|venere))?$", [1000.0], "g"],
  ["^farina( (00|0|bianca|manitoba|di grano tenero))*$", [1000.0], "g"],
  ["^passata\\b", [700.0], "g"],
  ["^latte( (intero|fresco|scremato|parzialmente scremato))*$", [1000.0], "ml"],
  ["^burro$", [250.0], "g"],
  ["^uova$", [6.0], ""],
  ["^(vino( (bianco|rosso|rosato|frizzante|secco))*|prosecco|spumante|champagne|vermouth( (rosso|bianco|dry|secco))?)$", [750.0], "ml"],
  ["^(gin|vodka|tequila|rum( (bianco|chiaro|scuro))?|whisky|whiskey|bourbon|campari|bitter campari|aperol|triple sec|cointreau|grappa|cognac|brandy)$", [700.0], "ml"],
  ["^birra( (chiara|bionda|rossa|scura))?$", [330.0, 660.0], "ml"],
];

/** Condimenti che si usano a occhio. */
export const STAPLES = "^(olio|sale|pepe|aceto|zucchero|spezie|origano|timo|alloro|maggiorana|cannella|curcuma|paprika|curry|cumino|noce moscata|chiodi di garofano|peperoncino|zafferano|zenzero in polvere|aglio in polvere|coriandolo|cardamomo|anice stellato|garam masala|pimento|sumac|erbe (aromatiche|di provenza)|semi di finocchio|dado|senape|salsa di soia)\\b";

/** Condimenti che non sono spezie: tutti gli altri stanno nella sezione Spezie, perché durano molto di più. */
export const NOT_SPICE = "^(olio|sale|aceto|zucchero|dado|senape|salsa di soia)\\b";

export const UNITS = {"kg": ["g", 1000.0], "g": ["g", 1.0], "gr": ["g", 1.0], "grammi": ["g", 1.0], "hg": ["g", 100.0], "etti": ["g", 100.0], "etto": ["g", 100.0], "l": ["ml", 1000.0], "litro": ["ml", 1000.0], "litri": ["ml", 1000.0], "dl": ["ml", 100.0], "cl": ["ml", 10.0], "ml": ["ml", 1.0], "cucchiaio": ["cucchiai", 1.0], "cucchiai": ["cucchiai", 1.0], "cucchiaino": ["cucchiaini", 1.0], "cucchiaini": ["cucchiaini", 1.0], "spicchio": ["spicchi", 1.0], "spicchi": ["spicchi", 1.0], "fetta": ["fette", 1.0], "fette": ["fette", 1.0], "pz": ["", 1.0], "bottiglia": ["", 1.0], "bottiglie": ["", 1.0]};

export const SAME = {"uovo": "uova", "pomodoro": "pomodori", "zucchina": "zucchine", "carota": "carote", "cipolla": "cipolle", "patata": "patate", "limone": "limoni", "banana": "banane", "arancia": "arance", "mela": "mele", "melanzana": "melanzane", "peperone": "peperoni", "olio d'oliva": "olio", "olio di oliva": "olio", "olio evo": "olio", "olio extravergine": "olio", "olio extravergine d'oliva": "olio", "olio extravergine di oliva": "olio", "olio extra vergine": "olio", "olio extra vergine d'oliva": "olio", "olio extra vergine di oliva": "olio", "olio evo d'oliva": "olio", "sale fino": "sale", "sale da cucina": "sale", "pepe nero": "pepe", "pepe nero macinato": "pepe", "pepe macinato": "pepe", "zucchero semolato": "zucchero", "birre": "birra", "vini": "vino", "vermut": "vermouth"};

/** Testo da dare a Claude o ChatGPT insieme alle foto di una o più ricette. */
export const AI_REQUEST = `Trascrivi le ricette nelle foto che ti allego.
- In una pagina possono esserci più ricette: scrivi un blocco per ognuna.
- Una ricetta può continuare su più pagine o foto: uniscila in un solo blocco. Le foto possono non essere in ordine.
- Se una ricetta è tagliata e manca il resto, trascrivi quello che c'è e aggiungi [?] alla fine.
- Non inventare e non correggere: se qualcosa non si legge scrivi [?] in quel punto.
- Un ingrediente per riga, con la quantità davanti. Usa g, ml, cucchiai, cucchiaini o il numero di pezzi. Se la quantità manca scrivi q.b.
- Se due ingredienti sono intercambiabili mettili sulla stessa riga separati da "oppure".
- Se la ricetta ha più parti (per esempio impasto e ripieno) elenca tutti gli ingredienti di seguito, senza sottotitoli.
- In "Pasti" scrivi una o più voci fra Colazione, Pranzo, Cena, Dolci, Cocktail.
- Se porzioni o minuti non sono indicati, lascia vuoto dopo i due punti.
- Rispondi solo con i blocchi, in questo formato esatto:

# Nome della ricetta
Pasti: Pranzo, Cena
Porzioni: 4
Minuti: 30
Ingredienti:
300 g farina
2 uova
sale q.b.
Preparazione:
Testo della preparazione.`;

/** Ingredienti che si possono scambiare con un po' di fantasia. Vince la prima riga. */
export const FAMILIES = [
  ["pasta", "^(pasta|spaghetti|spaghettoni|penne|fusilli|linguine|rigatoni|farfalle|bucatini|mezze maniche|paccheri|maccheroni|conchiglie|orecchiette|tagliatelle|reginette|ditalini)\\b(?!.*(sfoglia|bris|frolla|pizza|acciugh|mandorl))"],
  ["salumi", "pancetta|guanciale|speck|prosciutto|bacon|lardo|salame|mortadella|bresaola"],
  ["formaggi da grattugiare", "parmigian|\\bgrana\\b|pecorino"],
  ["formaggi che filano", "mozzarell|scamorz|provola|fontina|asiago|emmental|caciotta|stracchino|taleggio|gorgonzola"],
  ["creme di latte", "\\bpanna\\b|ricotta|mascarpone|spalmabile|robiola|yogurt|besciamella"],
  ["cipolle", "cipoll[ae]|scalogn|\\bporr[oi]\\b"],
  ["legumi", "fagioli\\b|\\bceci\\b|lenticchie|piselli|\\bfave\\b|cannellini|borlotti"],
  ["carni bianche", "pollo|tacchino|coniglio"],
  ["carne macinata", "macinat|salsicc|hamburger"],
  ["carni rosse", "manzo|vitello|maiale|lonza|arista"],
  ["pesce", "merluzzo|orata|branzino|platessa|sogliola|nasello|salmone|trota|pesce spada|persico"],
  ["verdure a foglia", "spinac|bietol|cavolo nero|cicoria|scarola|rucola"],
  ["ortaggi", "zucchin|melanzan|peperon[ei]\\b|\\bzucca\\b"],
  ["pomodoro", "passata|pelati|pomodor|polpa di"],
  ["cereali", "\\briso\\b|farro|\\borzo\\b|cous|quinoa|bulgur|miglio\\b"],
  ["frutta secca", "\\bnoci\\b|nocciol|mandorl|pistacch|pinoli|anacard"],
  ["agrumi", "limon|aranc|\\blime\\b|mandarin"],
  ["frutta", "\\bmel[ae]\\b|\\bper[ae]\\b|\\bpesc(a|he)\\b|albicocc|banan"],
  ["frutti di bosco", "fragol|lampon|mirtill|\\bmore\\b"],
  ["latte", "^latte\\b"],
  ["pane", "\\bpane\\b|panin|piadin|focaccia|pancarre"],
  ["cioccolato", "cioccolat|cacao|nutella"],
];
/** Preparati che contengono il nome di un altro ingrediente: "farina di ceci" non sostituisce i ceci. */
export const NOT_SWAP = "^(farina|brodo|semi|olio|dado|crema|pesto|sugo|succo|estratto|aroma|lievito|bevanda|burro|latte di|latte cond)\\b";

/** Cocktail da aggiungere al ricettario con un tocco, nello stesso formato di Importa. */
export const COCKTAILS = `# Spritz
Ingredienti:
90 ml prosecco
60 ml aperol
30 ml soda
1/2 arancia
ghiaccio q.b.
Preparazione:
Riempi il calice di ghiaccio, versa prosecco e aperol, allunga con la soda. Guarnisci con una fetta d'arancia.

# Hugo
Ingredienti:
120 ml prosecco
30 ml sciroppo di sambuco
30 ml soda
1/2 lime
menta q.b.
ghiaccio q.b.
Preparazione:
Riempi il calice di ghiaccio, versa lo sciroppo, il prosecco e la soda. Mescola piano e aggiungi lime e menta.

# Negroni
Ingredienti:
30 ml gin
30 ml campari
30 ml vermouth rosso
1/2 arancia
ghiaccio q.b.
Preparazione:
Versa tutto in un bicchiere basso pieno di ghiaccio e mescola. Guarnisci con una fetta d'arancia.

# Americano
Ingredienti:
30 ml campari
30 ml vermouth rosso
60 ml soda
1/2 arancia
ghiaccio q.b.
Preparazione:
Versa campari e vermouth sul ghiaccio, allunga con la soda e guarnisci con una fetta d'arancia.

# Gin tonic
Ingredienti:
50 ml gin
150 ml acqua tonica
1/2 limone
ghiaccio q.b.
Preparazione:
Riempi il bicchiere di ghiaccio, versa il gin, poi la tonica fredda. Mescola una volta sola e aggiungi il limone.

# Mojito
Ingredienti:
45 ml rum bianco
1/2 lime
2 cucchiaini zucchero
60 ml soda
menta q.b.
ghiaccio q.b.
Preparazione:
Schiaccia piano lime, zucchero e menta nel bicchiere. Aggiungi ghiaccio e rum, poi allunga con la soda.

# Moscow mule
Ingredienti:
45 ml vodka
120 ml ginger beer
1/2 lime
ghiaccio q.b.
Preparazione:
Versa la vodka e il succo di lime sul ghiaccio, poi allunga con la ginger beer.

# Margarita
Ingredienti:
50 ml tequila
20 ml triple sec
1/2 lime
sale q.b.
ghiaccio q.b.
Preparazione:
Bagna il bordo del bicchiere con il lime e passalo nel sale. Agita gli altri ingredienti con il ghiaccio e filtra.

# Daiquiri
Ingredienti:
60 ml rum bianco
1 lime
2 cucchiaini zucchero
ghiaccio q.b.
Preparazione:
Spremi il lime, agita tutto con il ghiaccio e filtra in una coppetta fredda.

# Old fashioned
Ingredienti:
45 ml bourbon oppure 45 ml whisky
1 cucchiaino zucchero
2 gocce di angostura
ghiaccio q.b.
Preparazione:
Sciogli lo zucchero con l'angostura e un goccio d'acqua. Aggiungi ghiaccio e whisky e mescola a lungo.`;
