# Docker

Riferimento unico per Docker in questo ambiente (sostituisce MAMP PRO e `symfony serve`): uso quotidiano nella prima parte, poi scelte di fondo, procedura per portare un progetto su Docker ([Switch di un progetto a Docker](#switch-di-un-progetto-a-docker)) e problemi frequenti.

Negli esempi `80xx` / `57xx` sono le porte del progetto (container / webpack dev server), registrate in `~/Sites/_config/porte utilizzate.md`; tipo di ambiente, immagine e versione PHP sono nella scheda `_private/ambiente di sviluppo.md` di ogni progetto.

`bin/console` e `composer` vanno lanciati **dentro** il container, per usare il PHP dell'immagine Docker e non quello del Mac:

```sh
docker compose exec app php bin/console security:encode-password
docker compose exec app php bin/console cache:clear
docker compose exec app php bin/console doctrine:migrations:migrate
docker compose exec app composer install
docker compose exec app composer update
```

Nei progetti con la cache Symfony in un volume Docker (vedi [punto 6](#6-cache-symfony-in-un-volume-docker) dello switch) `bin/console` va lanciato come `www-data`, altrimenti crea nella cache file di root che Apache non può riscrivere: `docker compose exec -u www-data app php bin/console …`.

## Aggiornamento / primo setup per docker

Prompt per claude:

```text
aggiorna (o crea se non esiste) la configurazione docker locale per questo progetto secondo le indicazioni in `~/Sites/minimo/dev-docs/docker.md`, sezione "Switch di un progetto a Docker". Mostra lista modifiche prima di eseguirle
```

## Comandi rapidi

In `package.json` ci sono gli script per i comandi più frequenti, lanciabili anche dal pannello *NPM Scripts* di VS Code:

* `docker compose up -d` - Crea i container se mancano (o se la configurazione è cambiata) e li avvia in background. Nei progetti in cui lo script `docker up` prosegue con `npm run "docker svuota cache sf"` svuota anche la cache Symfony, così ogni avvio parte da zero
* `docker compose exec app sh -c 'rm -rf var/cache/*'` - Cancella la cache Symfony (tutti gli ambienti), rigenerata alla prima richiesta. Funziona sia con `var/cache` nella cartella del Mac sia con la cache in un volume Docker (script: `docker svuota cache sf`)
* `docker compose up -d --build` - Ricostruisce l'immagine e ricrea i container: solo nei progetti che usano un proprio `Dockerfile`, dopo averlo modificato (per l'immagine condivisa vedi [Quando serve cosa](#quando-serve-cosa))
* `docker compose start` - Riavvia container esistenti fermati con `stop` (non li crea)
* `docker compose stop` - Ferma i container senza cancellarli
* `docker compose down` - Ferma e cancella i container (codice e database restano); si ricreano con `docker compose up -d`
* `docker compose restart` - Riavvia tutti i container, con la stessa immagine
* `docker compose restart worker` - Riavvia solo il worker (se il progetto lo usa, insieme agli eventuali altri worker): dopo modifiche a handler, messaggi, config o `.env.local`
* `docker compose ps` - Mostra lo stato dei container e le porte
* `docker compose logs -f --tail=100` - Log in tempo reale di tutti i servizi, a partire dalle ultime 100 righe (Ctrl+C per uscire)
* `docker compose exec app bash` - Apre un terminale dentro il container `app` (`exit` per uscire)

## Concetti

- **Immagine** (`php-dev:8.3`, `php-dev:8.2`): il pacchetto con PHP + Apache, creato da `~/Sites/_config/docker/php-dev/Dockerfile` e condiviso da tutti i progetti. Non "gira": è un modello.
- **Container**: un processo in esecuzione creato da un'immagine. Ogni progetto ha il suo `app` ed eventualmente uno o più worker Messenger (tutti dalla stessa immagine); Mailpit è un container unico, condiviso.
- **docker compose**: legge `compose.yaml` (più l'eventuale `compose.override.yaml`) e crea/avvia/ferma i container insieme, con porte, volumi e variabili.

Il codice non è nell'immagine: la cartella del progetto è montata nei container, le modifiche si vedono subito.

> Non usare il pulsante ▶ **Run** nella pagina **Images** di Docker Desktop: crea un container isolato senza la configurazione di `compose.yaml` (niente cartella montata, porte, variabili, worker).

## Prima installazione (una volta sola)

1. Installare e avviare **Docker Desktop** (<https://www.docker.com/products/docker-desktop/>, versione Apple Silicon) e verificare con `docker compose version` (serve Compose ≥ 2.24 per `!reset`). In *Settings → General* conviene attivare "Start Docker Desktop when you sign in" e disattivare "Open Docker Dashboard when Docker Desktop starts".
2. Costruire le immagini condivise (verifica con `docker images | grep php-dev`):

   ```sh
   docker build -t php-dev:8.3 ~/Sites/_config/docker/php-dev
   docker build --build-arg PHP_VERSION=8.2.36 -t php-dev:8.2 ~/Sites/_config/docker/php-dev
   ```

3. Disattivare il MailHog di MAMP PRO (usa le stesse porte) e avviare il Mailpit condiviso, che poi riparte da solo con Docker Desktop:

   ```sh
   docker compose -f ~/Sites/_config/docker/mailpit/compose.yaml up -d
   ```

Per ogni progetto da portare su Docker: [Switch di un progetto a Docker](#switch-di-un-progetto-a-docker).

## Ogni giorno

1. Aprire Docker Desktop: parte da solo solo Mailpit, i container dei progetti vanno avviati a mano (vedi [Avvio automatico dei container](#avvio-automatico-dei-container)).
2. Avviare i container del progetto: ▶ sul gruppo del progetto in Docker Desktop, oppure `npm run "docker up"` / `docker compose up -d`.
3. `npm run "webpack DEV"`

Indirizzi:

- `http://localhost:57xx` - app tramite webpack dev server
- `http://localhost:80xx` - app direttamente sul container
- <http://localhost:8025> - Mailpit condiviso (email catturate)

## Avvio automatico dei container

Cosa succede a un container all'avvio di Docker dipende dalla sua *restart policy*, impostata con `restart:` nel compose:

- `"no"`: non riparte mai da solo, si avvia solo con `docker compose up -d` / `start` (o ▶ in Docker Desktop)
- `always`: riparte a ogni avvio di Docker, anche se era stato fermato a mano (in quel caso resta fermo solo fino al successivo avvio di Docker)
- `unless-stopped`: riparte a ogni avvio di Docker, a meno che non sia stato fermato a mano; allora resta fermo finché non lo si riavvia
- `on-failure`: riparte solo se il processo termina con un errore

Per i progetti versionati la policy va cambiata in `compose.override.yaml` (escluso da git), non nel compose principale, che vale per tutti. Dopo la modifica serve `docker compose up -d` per ricreare i container con la nuova policy. Per cambiarla al volo, senza ricreare né avviare il container: `docker update --restart no NOME_CONTAINER`. Al primo `docker compose up` dopo una modifica del compose, però, il container viene ricreato con la policy scritta nel file.

La policy entra in gioco solo quando parte Docker: per avviarlo all'accesso al Mac va attivato *Settings → General → Start Docker Desktop when you sign in* in Docker Desktop.

Per controllare la policy dei container esistenti:

```sh
docker ps -aq | xargs docker inspect -f '{{.Name}} {{.HostConfig.RestartPolicy.Name}}'
```

## Dove fare cosa

- **Creare i container (primo avvio)**
  - Docker Desktop: non disponibile
  - CLI: `docker compose up -d`
- **Start / stop / restart**
  - Docker Desktop: tab **Containers**, gruppo del progetto
  - CLI: `docker compose start` / `stop` / `restart`
- **Log**
  - Docker Desktop: clic sul container → **Logs**
  - CLI: `docker compose logs -f app`
- **Terminale nel container**
  - Docker Desktop: clic sul container → **Exec**
  - CLI: `docker compose exec app bash`
- **Fermare e rimuovere i container**
  - Docker Desktop: cestino sul gruppo
  - CLI: `docker compose down`
- **Spazio occupato / pulizia**
  - Docker Desktop: *Settings → Resources*
  - CLI: `docker system df`, `docker builder prune`, `docker image prune`

**Stop** ferma i container e li lascia pronti per ripartire con ▶. **Down** (o il cestino) li cancella: si ricreano con `docker compose up -d`. In entrambi i casi codice e database non vengono toccati.

## Quando serve cosa

Ho modificato…

- **PHP, Twig, config, `.env` / `.env.local`**: niente per `app`; i worker caricano il codice all'avvio: `docker compose restart worker`
- **un handler o un messaggio di Messenger**: `docker compose restart worker`
- **`compose.yaml`, `compose.override.yaml`, `.env.docker.local`**: `docker compose up -d` (ricrea i container interessati)
- **`composer.json`**: `docker compose exec app composer install`
- **l'immagine condivisa (`~/Sites/_config/docker/php-dev/`)**: `docker build …` (vedi [Prima installazione](#prima-installazione-una-volta-sola)), poi in ogni progetto `docker compose up -d --force-recreate`
- **il `Dockerfile` del progetto** (solo se non usa l'immagine condivisa): `docker compose up -d --build`

## Personalizzazioni locali

Per modifiche valide solo sulla propria macchina (porte, versione PHP, restart policy, worker da non avviare) non si modifica il `compose.yaml` versionato: si mettono in `compose.override.yaml` nella root. Alcuni progetti hanno un modello (`compose.override.yaml.template`) da copiare eliminando il suffisso `.template`.

`compose.override.yaml` è escluso da git e `docker compose` lo carica da solo. Dopo averlo modificato: `docker compose up -d`.

## Composer tramite Docker

Il PHP del Mac (MAMP, al massimo 8.2) non basta ai progetti che richiedono PHP ≥ 8.3: Composer scarica i pacchetti (la versione di destinazione è fissata da `config.platform.php` in `composer.json`), ma gli script post-install (`cache:clear`, `assets:install`) eseguono davvero PHP e falliscono con:

```text
Composer detected issues in your platform: Your Composer dependencies require a PHP version ">= 8.3.0". You are running 8.2.0.
```

Per questo `composer` va sempre lanciato dentro il container `app`, che ha la versione PHP del progetto e Composer già installati. La cartella del progetto è montata, quindi `vendor/`, `composer.json` e `composer.lock` vengono aggiornati direttamente sul Mac.

Con i container avviati:

```sh
# allinea vendor/ a composer.lock
docker compose exec app composer install

# aggiorna i pacchetti e composer.lock
docker compose exec app composer update

# aggiorna solo alcuni pacchetti
docker compose exec app composer update symfony/*
docker compose exec app composer require vendor/pacchetto
docker compose exec app composer require --dev vendor/pacchetto
docker compose exec app composer remove vendor/pacchetto

# pacchetti con aggiornamenti disponibili
docker compose exec app composer outdated --direct
```

Se i container sono fermi, `run --rm` crea un container temporaneo che viene eliminato alla fine:

```sh
docker compose run --rm app composer install
```

Per più comandi di seguito conviene aprire un terminale nel container (`npm run "docker shell"`, se lo script esiste, o `docker compose exec app bash`) e lanciare `composer …` direttamente.

Dopo `install` / `update` / `require` vanno riavviati gli eventuali worker, che caricano il codice all'avvio: `docker compose restart worker`.

> Se `vendor/` è molto vecchio (ad esempio contiene una versione di `symfony/flex` incompatibile con il Composer in uso), Composer può andare in errore già al caricamento dei plugin, prima di fare qualsiasi cosa. In quel caso si allinea prima `vendor/` senza plugin né script, poi si rilancia l'installazione normale:
>
> ```sh
> docker compose exec app composer install --no-plugins --no-scripts
> docker compose exec app composer install
> ```

## Scelta di fondo

Obiettivo: sostituire MAMP PRO e `symfony serve` con Docker per la dozzina di progetti attivi, che usano quasi tutti le stesse risorse (PHP, MySQL sul Mac, MailHog).

### Scartata: un unico container per tutti (stile MAMP)

Un Apache con un vhost per progetto e `~/Sites` montato. Problemi:

- **Variabili d'ambiente**: quelle del container valgono per tutti i progetti. Non si può più sovrascrivere `DATABASE_URL` per progetto con un `.env.docker.local`; bisognerebbe mettere `host.docker.internal` nei `.env.local`, che smetterebbero di funzionare fuori da Docker.
- **Worker Messenger**: restano processi separati, da gestire a mano nello stesso container.
- **Nessun isolamento**: un riavvio o una modifica all'ini colpisce tutti; un progetto con esigenze particolari (estensione, PHP 8.4) rompe lo schema.

### Scelta: immagine condivisa, un container per progetto

- **Una sola immagine per versione di PHP** (`php-dev:8.3`, `php-dev:8.2`, in futuro anche `php-dev:8.4`), costruite una volta dallo stesso Dockerfile e usate da tutti: lo spazio su disco si paga una volta sola.
- **Un solo Mailpit condiviso**, sulle porte di MailHog (1025 SMTP, 8025 interfaccia): sostituisce il MailHog di MAMP e serve anche i progetti ancora su `symfony serve`, per cui `smtp://localhost:1025` non cambia.
- **Un `compose.yaml` piccolo per progetto**: usa l'immagine (niente build), pubblica la sua porta, carica il suo `.env.docker.local`, avvia il worker se serve.
- **MySQL resta sul Mac**, raggiunto come `host.docker.internal`.

`vendor/`, `var/` e `.env.local` sono quelli del Mac (salvo la cache Symfony, spostata in un volume, vedi [punto 6](#6-cache-symfony-in-un-volume-docker)).

Un container fermo non consuma nulla, uno attivo con Apache in attesa poche decine di MB: si tengono accesi solo i progetti su cui si lavora.

## Risorse condivise

```text
~/Sites/_config/docker/
├── php-dev/
│   ├── Dockerfile        # PHP (8.3 di default, 8.2 con PHP_VERSION) + Apache + estensioni comuni
│   ├── dev.ini
│   └── vhost.conf        # DocumentRoot su public/
└── mailpit/
    └── compose.yaml      # Mailpit condiviso (altri servizi condivisi: una cartella ciascuno)

~/Sites/progetto-x/
├── compose.yaml          # oppure compose.override.yaml, vedi punto 2 dello switch
└── .env.docker.local
```

### Immagine condivisa: `php-dev/Dockerfile`

Contiene le estensioni usate dai progetti (`imagick`, `soap`…). Per la build vedi [Prima installazione](#prima-installazione-una-volta-sola), da ripetere ogni volta che si modifica il Dockerfile; dopo una ricostruzione i container dei progetti vanno ricreati (vedi [Quando serve cosa](#quando-serve-cosa)).

Contenuto, commentato nel file stesso: PHP + Apache (`php:${PHP_VERSION}-apache-trixie`), estensioni `pdo_mysql intl zip gd imagick bcmath opcache soap`, client MySQL, `unzip` e `git` per Composer, encoder AVIF per imagick (`libheif-plugin-aomenc`), Composer 2.8, `php.ini-development` + `dev.ini`, vhost con DocumentRoot su `public/`, `mod_rewrite` e `mod_headers`.

### Mailpit condiviso: `mailpit/compose.yaml`

```yaml
name: mailpit

services:
  mailpit:
    image: axllent/mailpit:v1.32.0
    container_name: mailpit
    restart: always   # riparte a ogni avvio di Docker, anche se fermato a mano
    ports:
      - "1025:1025"   # SMTP
      - "8025:8025"   # interfaccia web
```

## Switch di un progetto a Docker

Procedura da ripetere per ogni progetto Symfony che passa da MAMP o `symfony serve` a Docker. Per i progetti senza Symfony, che usano PHP solo per qualche script, vedi il [punto 13](#13-progetti-senza-symfony-solo-script-php).

Schema: immagine PHP condivisa (`php-dev:8.2` o `php-dev:8.3`), un container per progetto, MySQL sul Mac, Mailpit condiviso, webpack dev server sul Mac che inoltra le richieste al container.

### 0. Prerequisiti (una volta sola, non per ogni progetto)

Docker Desktop, immagini condivise e Mailpit: vedi [Prima installazione](#prima-installazione-una-volta-sola).

### 1. Porte

**Regola:** per i progetti del team la porta del container è quella del `compose.yaml` versionato, senza `ports: !override`; la porta del dev server ha le stesse ultime due cifre (`80xx` → `57xx`). L'elenco aggiornato è in `~/Sites/_config/porte utilizzate.md`.

Ogni progetto ha una coppia di porte: `57xx` per webpack dev server, `80xx` per il container. Si prendono dall'elenco di `~/Sites/_config/porte utilizzate.md` e si aggiorna l'elenco (chiedere conferma prima di aggiornarlo). Se il `compose.yaml` del team pubblica già una porta, vale quella: `devServerPort` e `apiPort` in `webpack.config.mjs` (punto 7) si allineano di conseguenza.

Se il progetto non è nell'elenco e ha già una porta per `symfony serve` (script `symfony server` in `package.json`, `apiPort` in `webpack.config.mjs`), va riusata per il container. La porta utilizzata è spesso (non sempre) indicata nella variabile `apiPort` in webpack.config o indicata direttamente nel proxy del devServer.

Se non già definita precedentemente, utilizza la prima porta libera seguendo l'elenco in `~/Sites/_config/porte utilizzate.md`.

### 2. Configurazione compose: due casi

Prima di scegliere, controllare se il progetto ha già un `compose.yaml` versionato.

La versione PHP dipende dal progetto (in genere quella di produzione): chiedere conferma prima di procedere se utilizzare l'8.2 o l'8.3, e se necessario cambiarla nell'override dell'esempio di seguito.

Regole e dati comuni a un gruppo di progetti (versione PHP, cartelle di file e cache, esempi di override) possono essere raccolti in un file `_config-info.md` nella cartella che li contiene: se esiste, va letto prima di procedere.

#### 2a. Il progetto ha già un `compose.yaml` (condiviso con altri): `compose.override.yaml`

Il `compose.yaml` versionato resta autonomo (con `build` ed eventualmente un suo Mailpit) per chi clona il progetto e non si tocca. Si crea nella root un `compose.override.yaml`, che `docker compose` carica da solo, che resta escluso da git (vedi punto 4) e aggancia il progetto alle risorse condivise. Esempio completo:

```yaml
# Override locale (escluso da git): usa l'immagine condivisa php-dev (~/Sites/_config/docker/php-dev)
# al posto della build del Dockerfile del progetto.
#
# Versione PHP: 8.2 di default (come la produzione), 8.3 al bisogno:
#   PHP_DEV=8.3 docker compose up -d   # passa a 8.3
#   docker compose up -d               # torna a 8.2
services:
  app:
    image: php-dev:${PHP_DEV:-8.2}
    # IMPORTANTE: altrimenti compose ricostruisce il Dockerfile del progetto
    # e lo salva come php-dev, sovrascrivendo l'immagine condivisa
    build: !reset null
    # parte solo con `docker compose up -d`, mai da solo all'avvio di Docker
    restart: "no"
    volumes:
      # cartelle di appoggio del progetto, vedi punto 5 (i percorsi dipendono dal progetto)
      - ./@files_repo:/data/files_repo
      - /private/tmp:/data/cache_viewer
      - /private/tmp:/data/tmp

      # cache Symfony in un volume Docker, vedi punto 6
      - symfony-cache:/var/www/html/var/cache
    # il volume nasce di root: Apache (www-data) deve poterci scrivere
    command: sh -c "chown -R www-data:www-data var/cache && exec apache2-foreground"

volumes:
  symfony-cache:
```

Se il progetto ha altri servizi costruiti dal suo Dockerfile (worker) o un Mailpit proprio, vanno trattati anche loro, per esempio con un'ancora YAML:

```yaml
x-shared: &shared
  image: php-dev:${PHP_DEV:-8.2}
  build: !reset null

services:
  app:
    <<: *shared
    # … come sopra
  worker:
    <<: *shared

  # Mailpit del progetto disattivato: si usa quello condiviso
  mailpit:
    profiles: [disabled]
```

e in `.env.docker.local`: `MAILER_DSN=smtp://host.docker.internal:1025`.

Note:

- il nome dei servizi (`app`, …) e i target dei volumi (`/data/...`) devono essere quelli del `compose.yaml` del progetto: compose unisce i volumi per target, quindi un volume con lo stesso target sostituisce quello originale;
- un override non può togliere chiavi, solo aggiungerle o cambiarle: `!reset null` (Compose ≥ 2.24) annulla il `build: .`;
- le porte non si cambiano nell'override: si usa quella del `compose.yaml` del team (punto 1). Se servisse davvero un'eccezione, va usato `ports: !override` (con un semplice `ports:` compose pubblicherebbe entrambe);
- il `Dockerfile` del progetto non viene più usato: se contiene qualcosa che manca all'immagine condivisa, va riportato in `~/Sites/_config/docker/php-dev/Dockerfile`; anche le modifiche fatte in seguito da altri al `Dockerfile` del progetto non arrivano più in automatico.

#### 2b. Il progetto è solo mio: `compose.yaml`

Chiedere conferma se “è solo mio”. In questo caso si usa php 8.3 o l'ultima versione disponibile nelle immagini (chiedere conferma).

```yaml
name: nome-progetto

services:
  app:
    image: php-dev:8.3
    restart: "no"
    ports:
      - "80xx:80"   # porta del punto 1
    volumes:
      - .:/var/www/html
      - symfony-cache:/var/www/html/var/cache
      # cartelle di file e cache, se servono (punto 5)
    env_file: .env.docker.local
    extra_hosts:
      - "host.docker.internal:host-gateway"
    command: sh -c "chown -R www-data:www-data var/cache && exec apache2-foreground"

  # solo se il progetto usa Messenger
  # worker:
  #   image: php-dev:8.3
  #   volumes:
  #     - .:/var/www/html
  #   env_file: .env.docker.local
  #   extra_hosts:
  #     - "host.docker.internal:host-gateway"
  #   command: php bin/console messenger:consume async --time-limit=3600 --memory-limit=256M --sleep=1 --no-interaction -vv

volumes:
  symfony-cache:
```

Se il progetto usa variabili d'ambiente per cartelle esterne (`FILES_DIR`, `CACHE_DIR`, …), vanno definite in `environment:` con i percorsi del container e montate con `volumes:` (punto 5).

### 3. `.env.docker.local`

Dentro il container `127.0.0.1` è il container stesso, non il Mac. Il file `.env.docker.local` (escluso da git) ridefinisce solo le variabili che puntano al Mac; le altre arrivano da `.env` e `.env.local` come sempre (le variabili d'ambiente reali hanno la precedenza sui file `.env` di Symfony):

```sh
DATABASE_URL=mysql://UTENTE:PASSWORD@host.docker.internal:3306/DB?serverVersion=8.0
MAILER_DSN=smtp://host.docker.internal:1025
```

- `DATABASE_URL`: copiato da `.env.local` sostituendo `127.0.0.1` (o `localhost`) con `host.docker.internal`;
- `MAILER_DSN`: il Mailpit condiviso;
- se cambia la password in `.env.local` va aggiornata anche qui; un eventuale `$` nei valori va scritto `$$`.

Se il `compose.yaml` del progetto ha `env_file: .env.docker.local`, il file deve esistere, altrimenti `docker compose up` si ferma con un errore.

In alcuni casi potrebbe essere presente il file `.env.docker.local.dist`: utilizzarlo come traccia per il file `.env.docker.local` per quanto riguarda i parametri da configurare, ma i valori saranno quasi certamente non corrispondenti a quelli di questo ambiente.

### 4. `.gitignore`

Da aggiungere sempre entrambe le voci, anche se ridondanti (per esempio se `/.env.*.local` copre già `.env.docker.local`):

```gitignore
# docker e compose locali: override delle variabili per i container
.env.docker.local
compose.override.yaml
```

### 5. Cartelle di file e cache (progetti symfony)

Per i progetti Symfony le cartelle di appoggio sono sempre quelle di `.env.local`. La regola vale per tutti i progetti:

- **file caricati dall'utente** (`FILES_DIR`): la cartella repo indicata in `.env.local`, che cambia da progetto a progetto;
- **cache e temporanei** (`CACHE_DIR`, `TMP_DIR` e simili): sempre `/tmp/` in `.env.local`, montata nel container come `/private/tmp` (la cartella reale dietro `/tmp` del Mac). Se `.env.local` punta altrove (cartelle dentro il progetto o fuori), riportarle a `/tmp/`;
- **cartelle che non servono in locale** (per esempio `../db_backup`): non vanno montate. Se le monta il compose del team, nell'override si usa `volumes: !override`, che sostituisce l'intero elenco invece di unirlo per target, ripetendo anche il montaggio del progetto (`./:/var/www/html`).

Esempio:

- `FILES_DIR`: Mac cartella repo di `.env.local`, volume `./@files_repo:/data/files_repo`
- `CACHE_DIR`: Mac `/tmp/`, volume `/private/tmp:/data/cache_viewer`
- `TMP_DIR`: Mac `/tmp/`, volume `/private/tmp:/data/tmp`

I percorsi del Mac non esistono dentro il container: le variabili puntano ai percorsi `/data/...` del container (nel `compose.yaml`, sezione `environment`) e i volumi collegano quei percorsi alle cartelle reali del Mac.

Attenzione ai volumi che puntano a cartelle inesistenti: Docker le crea vuote al primo avvio (per esempio cartelle previste dal `compose.yaml` del team ma assenti in locale). Per controllare i volumi effettivi, compreso l'override: `docker compose config | grep source:`.

### 6. Cache Symfony in un volume Docker

Con `var/cache` nella cartella del Mac compaiono 500 intermittenti (`require(.../var/cache/dev/doctrine/orm/Proxies/__CG__....php): Failed to open stream`): con `auto_generate_proxy_classes: true` Doctrine riscrive i proxy a ogni richiesta e sulla cartella condivisa la sostituzione del file non è istantanea per le richieste parallele. Il volume `symfony-cache` (punti 2a e 2b) risolve il problema e rende Symfony più veloce.

Conseguenze:

- `bin/console` va lanciato come `www-data`: `docker compose exec -u www-data app php bin/console …`. Lanciato come root crea nella cache file che Apache non può riscrivere (si sistemano al riavvio successivo, grazie al `chown` nel `command`);
- la `var/cache` del Mac non viene più usata: il contenuto (`dev`, `prod`, `test`) si può cancellare, ma la cartella va lasciata (è il punto di montaggio);
- la cache sopravvive ai riavvii del container; si svuota con lo script `docker svuota cache sf` (punto 8) o con `docker compose down -v`.

### 7. `webpack.config.mjs`

Il dev server resta sul Mac e fa da proxy verso il container. Da modificare:

1. `apiPort` = porta del container (punto 1):

   ```js
   const isDevelopment = process.env.NODE_ENV === 'development'
     ,devServerPort = 5710
     ,apiPort = 8010
   ```

2. il commento del `devServer`, che non parla più di `symfony serve`:

   ```js
   // =>> devServer (con symfony)
   // reverse proxy davanti a Symfony (container Docker su `apiPort`, vedi compose.yaml):
   // il browser va aperto su questo dev server, non sul container. Le richieste per
   // gli asset (path che iniziano per output.publicPath, es. /_dev/*) vengono
   // servite da webpack (in memoria, con HMR); tutto il resto (pagine Twig,
   // route Symfony, chiamate ajax con url relativi) viene proxato a Symfony.
   ```

3. il proxy resta com'è, con `target` sulla porta del container e **senza** `changeOrigin`, così Symfony vede l'host del dev server e genera URL assoluti corretti:

   ```js
   proxy: [
     {
       context: ['**'],
       target: process.env.API_URL || `http://localhost:${apiPort}`
     }
   ],
   ```

`apiPort` va sulla porta del punto 1 anche se il team ne ha versionata un'altra. Il file è versionato: una volta fatto il commit, chi usa la porta del `compose.yaml` del team deve lanciare il dev server con `API_URL=http://localhost:PORTA`, quindi il cambiamento va segnalato.

### 8. `package.json`

Da aggiungere:

```json
"docker up": "docker compose up -d && npm run 'docker svuota cache sf'",
"docker svuota cache sf": "docker compose exec app sh -c 'rm -rf var/cache/*'",
```

Non eliminare eventuali script preesistenti che utilizzano symfony server o il server nativo PHP, segnalare solo la loro presenza alla fine.

`docker up` usa `up -d` e non `start`: crea il container se manca e lo ricrea se la configurazione è cambiata (compose, `.env.docker.local`, immagine, `PHP_DEV`); se nulla è cambiato equivale a `start`. Poi svuota la cache, così ogni avvio parte da zero.

### 9. Fermare quello che Docker sostituisce

```sh
symfony server:stop          # se attivo: usa la stessa porta del container
```

- eventuale vhost MAMP del progetto: disattivarlo;
- eventuale worker launchd o `.symfony.local.yaml` con worker: fermarli, altrimenti consumano la stessa coda dei container.

### 10. Avvio e verifiche

```sh
npm run "docker up"
npm run "webpack DEV"
```

Verifiche (sostituire porta e URL):

```sh
docker compose exec app php -v                                    # versione PHP attesa
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:80xx/   # 200
curl -s -o /dev/null -w "%{http_code}\n" http://localhost:80xx/pagina-inesistente   # 404
docker compose logs app --tail 20                                 # nessun errore
```

- una pagina che legge dal database risponde 200: `DATABASE_URL` di `.env.docker.local` corretto;
- un'email di prova arriva in Mailpit (<http://localhost:8025>);
- se il progetto genera immagini, provare AVIF e WebP (l'immagine condivisa ha l'encoder AVIF dal 2026-10-27);
- per i progetti con molte richieste parallele (immagini, ajax), un test con `xargs -P 20 curl …` su qualche decina di URL: nessun 500.

### 11. Sessione (cookie)

Il nome del cookie di sessione non si cambia: resta quello già presente nel progetto, anche se è `PHPSESSID`. I cookie di `localhost` sono condivisi tra tutte le porte, quindi due progetti aperti insieme con lo stesso nome si sovrascrivono la sessione a vicenda: è un effetto accettato.

### 12. Dopo lo switch

- cambio di versione PHP: `PHP_DEV=8.3 docker compose up -d`, e `docker compose up -d` per tornare al default;
- aggiornare (o creare) la scheda `_private/ambiente di sviluppo.md` del progetto (porte, ambiente, immagine, versione PHP, stato) e, se sono cambiate, l'elenco in `~/Sites/_config/porte utilizzate.md`.

### 13. Progetti senza Symfony (solo script PHP)

Caso dei progetti in cui PHP serve solo per qualche script isolato, chiamato dal frontend (es. proxy verso API esterne), finora avviato con MAMP o `php -S localhost:80xx`. Esempio di riferimento: la demo di minimo (`~/Sites/minimo/demo`), migrata il 2026-10-28.

Rispetto alla procedura Symfony si semplifica quasi tutto:

- **porte (punto 1)**: come sempre; se c'era uno script `php -S localhost:80xx` si riusa quella porta. Controllare che gli URL degli script nel JS puntino alla stessa porta (nella demo di minimo il JS usava una porta diversa da quella dello script npm);
- **compose (punto 2)**: `compose.yaml` versionato nella cartella che contiene gli script (non per forza la root del repo), senza `env_file`, `extra_hosts`, volume `symfony-cache` e `command`. L'immagine `php-dev` ha la DocumentRoot su `/var/www/html/public`, quindi la cartella va montata lì, così gli URL restano quelli di `php -S`. In sola lettura (`:ro`) se gli script non scrivono file:

  ```yaml
  name: nome-progetto

  services:
    app:
      image: php-dev:8.3
      restart: "no"
      ports:
        - "80xx:80"
      volumes:
        - .:/var/www/html/public:ro
  ```

  Se gli script usano il database o inviano email, aggiungere `extra_hosts` (`host.docker.internal:host-gateway`) e usare `host.docker.internal` al posto di `127.0.0.1`/`localhost` (punto 3);

- **`.env.docker.local` e `.gitignore` (punti 3-4)**: non servono se non ci sono variabili d'ambiente; il `compose.yaml` non contiene segreti e si può versionare. Eventuali script con chiavi API restano esclusi da git come prima;
- **cartelle e cache (punti 5-6)**: non servono;
- **webpack (punto 7)**: se il JS chiama gli script con URL assoluto (`http://localhost:80xx/...`, con `Access-Control-Allow-Origin` nello script) non c'è nessun proxy da cambiare;
- **`package.json` (punto 8)**: al posto dello script `php -S` (o in aggiunta, se non c'era):

  ```json
  "docker up": "docker compose up -d",
  "docker stop": "docker compose stop",
  ```

  senza lo svuotamento della cache Symfony. Se il `package.json` usa un suffisso per gli script (es. `… DEMO`), mantenerlo;

- **verifiche (punto 10)**: `docker compose exec app php -v` e una richiesta diretta allo script:

  ```sh
  curl -s -I http://localhost:80xx/percorso/script.php   # 200 e Content-Type atteso
  ```

- **sessione (punto 11)**: non serve se gli script non usano la sessione.

### Checklist

| Passo | Cosa                                                                         |
| ----- | ---------------------------------------------------------------------------- |
| 1     | porte scelte e registrate in `porte utilizzate.md`                           |
| 2     | `compose.override.yaml` (progetto condiviso) o `compose.yaml` (progetto mio) |
| 3     | `.env.docker.local` con `DATABASE_URL` e `MAILER_DSN`                        |
| 4     | `.gitignore` con `.env.docker.local` e `compose.override.yaml`               |
| 5     | volumi per le cartelle di file e cache                                       |
| 6     | cache Symfony nel volume `symfony-cache`                                     |
| 7     | `webpack.config.mjs`: `apiPort` e commento del devServer                     |
| 8     | `package.json`: script `docker …`                                            |
| 9     | `symfony serve`, vhost MAMP e worker fermati                                 |
| 10    | avvio e verifiche (PHP, 200/404, database, email, immagini)                  |
| 11    | nome del cookie di sessione invariato                                        |
| 12    | scheda aggiornata in `_private/ambiente di sviluppo.md` del progetto         |

## Indirizzi e servizi esterni

### Indirizzo: localhost e porta, niente domini

Ogni progetto si apre su `localhost` con una coppia di porte dedicate (vedi [punto 1](#1-porte) dello switch): `57xx` per webpack dev server (il browser si apre qui), `80xx` per il container (l'app risponde anche direttamente). Non servono voci in `/etc/hosts` né certificati: per i browser `localhost` è già un contesto sicuro anche in HTTP. Per i cookie di sessione vedi il [punto 11](#11-sessione-cookie).

### OAuth e callback esterni

Se il redirect viene costruito dall'indirizzo con cui si apre l'app, cambia con la porta. Google accetta `http://localhost` con qualunque porta, ma ogni porta va registrata: nella Google Cloud Console, nel client OAuth del progetto, vanno aggiunti i redirect URI sia per la porta di webpack sia per quella del container, per esempio:

```text
http://localhost:57xx/percorso-callback
http://localhost:80xx/percorso-callback
```

## Problemi frequenti

### `Access denied for user` o `Connection refused` verso MySQL

Docker Desktop fa arrivare le connessioni da `host.docker.internal` a MySQL come se venissero da `127.0.0.1`, quindi l'utente `root@localhost` di `.env.local` di solito funziona. Se MySQL rifiuta la connessione, creare un utente dedicato al progetto (una volta sola):

```sh
/usr/local/mysql/bin/mysql -u root -p
```

```sql
CREATE USER 'UTENTE'@'%' IDENTIFIED BY '<password>';
GRANT ALL PRIVILEGES ON DB.* TO 'UTENTE'@'%';
GRANT PROCESS ON *.* TO 'UTENTE'@'%';
```

e usarlo in `DATABASE_URL` dentro `.env.docker.local`.

### Porta del container già in uso

Di solito è ancora attivo `symfony serve` (`symfony server:stop`) o il vhost MAMP del progetto; altrimenti cercare il processo con `lsof -nP -iTCP:80xx -sTCP:LISTEN`.

### Le email non arrivano in Mailpit

Verificare che il Mailpit condiviso sia attivo (`docker ps --filter name=mailpit`; se non lo è, `docker compose -f ~/Sites/_config/docker/mailpit/compose.yaml up -d`), che `MAILER_DSN` in `.env.docker.local` sia `smtp://host.docker.internal:1025` e provare un invio:

```sh
docker compose exec app php bin/console mailer:test test@example.com --from=noreply@example.com
```

L'email deve comparire su <http://localhost:8025>. Il MailHog di MAMP PRO deve restare disattivato: usa le stesse porte (1025 e 8025).

### Errori 500 intermittenti su `var/cache`

La cache Symfony va spostata in un volume Docker: vedi [punto 6](#6-cache-symfony-in-un-volume-docker).

## Tornare a MAMP / symfony serve

```sh
docker compose down
```

poi riattivare quello che era stato fermato: `symfony serve` sulla porta del progetto (oppure il vhost MAMP) ed eventuali worker launchd (`launchctl bootstrap gui/$(id -u) ~/Library/LaunchAgents/NOME.plist`). Il progetto non cambia: `.env.local` è ancora quello originale, `.env.docker.local` e `compose.override.yaml` vengono semplicemente ignorati.

## Questioni aperte

- **Indirizzi**: per ora una porta per progetto (vedi [Indirizzi e servizi esterni](#indirizzi-e-servizi-esterni)); in alternativa un reverse proxy (Traefik o Caddy, in una sua cartella in `_config/docker`) con nomi `http://progetto.localhost`, senza `/etc/hosts`.
- **Versioni PHP**: risolta in parte, esistono `php-dev:8.3` e `php-dev:8.2` (dallo stesso Dockerfile).
- **Progetti con esigenze particolari**: tengono un proprio Dockerfile (eventualmente `FROM php-dev:8.3` + quello che serve).
- **Webpack dev server**: resta sul Mac per tutti; verificare che ogni progetto abbia una porta webpack diversa e il proxy puntato alla porta Docker giusta.
- **OAuth / callback esterni**: i progetti che usano redirect con l'indirizzo locale vanno aggiornati con la nuova porta o il nuovo nome (vedi [OAuth e callback esterni](#oauth-e-callback-esterni)).
