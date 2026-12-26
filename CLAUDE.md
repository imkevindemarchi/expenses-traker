# ET — expenses-traker

App per spese ed entrate mensili con categorie e sottocategorie, budget, riepilogo annuale ed export CSV.

## Stack
- Client (`client/`): React 19, TypeScript 6, Vite 8, Tailwind v4, react-router 7, i18next (`src/i18n/locales/messages.it.json`, `messages.en.json`), chart.js, react-calendar, lucide-react. ESLint 10.
- API client: funzione `api()` in `src/api/index.ts` (fetch), con formattazione ed export CSV. Molta logica sta in `src/App.tsx`.
- Server (`server/`): Express + Mongoose in JavaScript. Gli importi sono interi in centesimi, le date sono `YYYY-MM-DD` e il fuso è Europe/Rome. Ogni documento ha un proprietario `user` ricavato dalla sessione.
- Tint: verde `#2eb82e`. Deploy su Render (`render.yaml`): un solo web service che serve `/api` e `client/dist`.

## Comandi (dalla root)
`npm run install:all`, poi `npm run dev:server` e `npm run dev:client`.
Porte fisse: frontend **3001**, API **4001**, preview **4101**. Dal telefono sulla stessa Wi-Fi: `http://IP-DEL-PC:3001`.

## Ruolo e approccio UI
Lavora come uno sviluppatore front-end/UI Apple che progetta con Liquid Glass (HIG di iOS 26):
- Mobile-first; su desktop la stessa struttura, centrata.
- Barra in alto: indietro a sinistra, titolo compatto al centro sempre leggibile (se serve, troncato con i puntini, mai nascosto dai pulsanti); a destra le azioni come icone visibili in un gruppo di vetro. Il menu "…" solo se le icone non ci stanno davvero.
- Modifica sul posto: la matita diventa la ✓ tinta che salva; indietro annulla, con conferma se ci sono modifiche.
- Liste raggruppate inset; eliminazione in una scheda rossa in fondo alla modifica (come `DangerZone` di AK).
- Aree di tocco di almeno 44px; animazioni da app nativa che rispettano `prefers-reduced-motion`.

## Regole front-end
- Rispondi a Kevin in italiano. Alias: AK = alice-and-kevin, ET = expenses-traker, GT = gym-traker.
- Design system "Liquid Glass" (stile iOS): usa i token `--lg-*` di `client/src/styles/v2/Tokens.styles.css` (tint `--lg-tint`, raggi `--lg-radius-*`, curve `--lg-spring`/`--lg-ease`, vetro `--lg-glass-*`). Non introdurre colori esadecimali nuovi.
- Gli stili sono stratificati dall'ordine degli import in `client/src/main.tsx` (v2 → v3 → `FormErrors` per ultimo). Non riordinare gli import; aggiungi le regole nel file del livello giusto.
- Tailwind v4 solo per utility di layout; i look riutilizzabili vanno in un file `*.styles.css`.
- Supporta sempre tema chiaro/scuro/sistema (`[data-theme]`), safe area e tab bar mobile (`--lg-tabbar-offset`). Controlla a 390px e a 1440px.
- Nomi file: `Nome.component.tsx`, `Nome.page.tsx`, `useNome.hook.ts`, `nome.util.ts`, `Nome.styles.css`.
- Ogni testo visibile passa da i18next, con la chiave sia in italiano sia in inglese: i test del client falliscono se ne manca una.
- Stato con Context + Provider (niente Redux/Zustand). Riusa i componenti esistenti (Modal, Button, IconButton, Input, DatePicker, Popup, Skeletons, EmptyState) prima di crearne di nuovi.
- Molti componenti, hook e stili sono copiati anche nelle altre due app (Modal, DatePicker, Header, Navbar, LanguageSelector, AccountMenu, Pagination, useModalViewport, useToolbarInsets, glass-clarity.util, styles/v2). Se cambi uno di questi, chiedi se va riportato anche nelle altre app. FilterFloatingMenu è stato rimosso da ET (Movimenti usa le tab di KindTabs) e resta solo nelle altre app.
- Prettier: 2 spazi, printWidth 100, doppi apici, trailing comma. Non committare né fare push senza che Kevin lo chieda.

## Prima di dire "fatto"
Dalla root: `npm run format:check`, `npm run build`, `npm --prefix client run lint`, `npm test`.
