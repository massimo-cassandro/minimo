/*
  Trasporto SFTP, basato su ssh2-sftp-client.

  Autenticazione: password, chiave privata (`privateKey`, con eventuale `passphrase`) oppure, in assenza di
  entrambe, l'agent SSH indicato da `SSH_AUTH_SOCK`.
*/

import process from 'node:process';
import * as fs from 'node:fs';


/** Tipi di ssh2-sftp-client → tipi del trasporto */
const TYPES = { d: 'dir', '-': 'file' };


/**
 * @param {typeof import('ssh2-sftp-client')} SftpClient - Classe di ssh2-sftp-client
 * @param {import('../load-config.mjs').FtpSyncResolvedConfig} config - Configurazione risolta
 * @returns {import('./index.mjs').Transport}
 */
export function sftpTransport(SftpClient, config) {
  const client = new SftpClient('ftp-sync');

  return {
    async connect() {
      const options = {
        host: config.host,
        port: config.port,
        username: config.user,
        readyTimeout: config.timeout,
      };
      if (config.password) {
        options.password = config.password;
      }
      if (config.privateKey) {
        options.privateKey = fs.readFileSync(config.privateKey);
        if (config.passphrase) {
          options.passphrase = config.passphrase;
        }
      }
      if (!config.password && !config.privateKey) {
        options.agent = process.env.SSH_AUTH_SOCK;
      }
      await client.connect(options);
    },

    async home() {
      return client.cwd();
    },

    async isDir(dir) {
      return (await client.exists(dir)) === 'd';
    },

    async list(dir) {
      const entries = await client.list(dir);
      return entries.map(e => ({ name: e.name, type: TYPES[e.type] ?? 'other', size: e.size }));
    },

    async ensureDir(dir) {
      if (!(await client.exists(dir))) {
        await client.mkdir(dir, true);
      }
    },

    async upload(local, remote) {
      await client.put(local, remote);
    },

    async remove(remote) {
      await client.delete(remote);
    },

    async removeEmptyDir(dir) {
      await client.rmdir(dir, false);
    },

    async close() {
      await client.end();
    },
  };
}
