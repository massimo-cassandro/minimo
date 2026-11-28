# TODO ftp-sync

- [ ] Verifica su server reali (FTPS su hosting condiviso, SFTP con chiave privata e con agent SSH): finora provato con un server FTP locale (ftp-srv) e un server SFTP locale con password
- [ ] Verifica in un terminale interattivo delle conferme a tasto singolo (Invio/y/n/ESC/CTRL-C)
- [ ] Caricamento parallelo con più connessioni (es. `concurrency: 3`): rimandato a una seconda versione. Con `basic-ftp` servono più istanze del client, `ssh2-sftp-client` gestisce più operazioni sulla stessa connessione
- [ ] Eventuale trasporto `rsync` (via `child_process`) per i server con accesso SSH
