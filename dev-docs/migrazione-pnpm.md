# Migrazione da npm a pnpm

## 1. `package.json`

- [ ] Aggiungere il campo `packageManager` (versione da `pnpm -v`):

  ```json
  "packageManager": "pnpm@12.11.2",
  ```

- [ ] Aggiornare gli script:

  | Script                   | Prima                          | Dopo                                           |
  | ------------------------ | ------------------------------ | ---------------------------------------------- |
  | `webpack PROD`           | `npm run 'UPD-version' && ...` | `pnpm run 'UPD-version' && ...`                |
  | `email sass`             | `npx sass ...`                 | `sass ...`                                     |
  | `eslint-check`           | `npx eslint app/`              | `eslint app/`                                  |
  | `stylelint-check`        | `npx stylelint ...`            | `stylelint ...`                                |
  | `build tokens`           | `npx buildTokens ...`          | `buildTokens ...`                              |
  | `check unresolved props` | `npx checkUnresolvedProps ...` | `checkUnresolvedProps ...`                     |
  | `UPD-version`            | `npx update-version ...`       | `update-version ...`                           |
  | `npm-outdated`           | `npm outdated`                 | rinominare in `pnpm-outdated`: `pnpm outdated` |
  | `upd@m`                  | `npx upd@m`                    | `pnpm dlx upd@m`                               |
  | `npm-upd`                | `npm update --save`            | rinominare in `pnpm-upd`: `pnpm update`        |

- [ ] Verificare che `buildTokens`, `checkUnresolvedProps` e `update-version` siano binari esposti da una dipendenza diretta. Altrimenti usare `pnpm exec <bin>`, `pnpm dlx <pkg>` oppure aggiungerli alle devDependencies.
- [ ] Sostituire `allowScripts` (campo npm, ignorato da pnpm) con `pnpm.onlyBuiltDependencies` oppure `allowBuilds` in `pnpm-workspace.yaml` (a seconda della versione). Dopo l'install eseguire `pnpm approve-builds`.

## 2. `<progetto>.code-workspace`

- [ ] Aggiungere dentro `settings`:

  ```jsonc
  "npm.packageManager": "pnpm",
  "search.exclude": { "**/node_modules": true },
  "files.watcherExclude": { "**/node_modules/**": true },
  ```

- [ ] `favorites.resources` e `jsconfig.json` restano validi (dipendenze dirette = symlink in `node_modules/<pkg>`).
- [ ] `node_modules/open-props` non è nelle dipendenze: aggiungere il pacchetto o rimuovere le voci orfane.

## 3. Installazione

- [ ] Eliminare `package-lock.json` e `node_modules`.
- [ ] Eseguire `pnpm install` (genera `pnpm-lock.yaml`).
- [ ] Eseguire `pnpm approve-builds` se richiesto.
- [ ] Committare `pnpm-lock.yaml` (il `.gitignore` ignora già `node_modules`).
- [ ] Solo se alcuni tool non trovano le proprie dipendenze (eslint config, plugin postcss): creare `.npmrc` con `public-hoist-pattern[]=*eslint*` oppure `shamefully-hoist=true`. Provare prima senza.

## 4. Riferimenti da aggiornare

- [ ] `app/favicons/favicons-readme.md`: `npx create-favicons` → `pnpm dlx create-favicons`
- [ ] `app/favicons/create-favicons-cfg.mjs`: stesse sostituzioni nei commenti (`npx ...` → `pnpm dlx ...`)
- [ ] `webpack.config.mjs` riga ~74: commento `npx create-favicons` → `pnpm dlx create-favicons`
- [ ] `webpack.config.mjs` riga ~106: commento `npm run 'build tokens'` → `pnpm run 'build tokens'`
- [ ] Eventuale deploy o CI esterna: `npm ci` → `pnpm install --frozen-lockfile` (nel repo non ci sono file di CI)

## 5. Verifica finale

- [ ] `pnpm run 'webpack DEV'` parte senza errori
- [ ] `pnpm run 'webpack PROD'` completa la build
- [ ] `pnpm run eslint-check` e `pnpm run stylelint-check` funzionano
- [ ] `pnpm run 'build tokens'` funziona
