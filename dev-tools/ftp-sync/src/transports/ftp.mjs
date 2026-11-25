/*
  Trasporto FTP / FTPS, basato su basic-ftp.
*/

/**
 * @param {typeof import('basic-ftp')} lib - Modulo basic-ftp
 * @param {import('../load-config.mjs').FtpSyncResolvedConfig} config - Configurazione risolta
 * @returns {import('./index.mjs').Transport}
 */
export function ftpTransport(lib, config) {
  const client = new lib.Client(config.timeout);

  return {
    async connect() {
      await client.access({
        host: config.host,
        port: config.port,
        user: config.user,
        password: config.password,
        secure: config.secure,
        secureOptions: config.secureOptions,
      });
    },

    async home() {
      return client.pwd();
    },

    async isDir(dir) {
      try {
        await client.cd(dir);
        return true;
      } catch {
        return false;
      }
    },

    async list(dir) {
      const entries = await client.list(dir);
      return entries.map(e => ({
        name: e.name,
        type: e.isDirectory ? 'dir' : e.isFile ? 'file' : 'other',
        size: e.size,
      }));
    },

    async ensureDir(dir) {
      // ensureDir di basic-ftp cambia anche la dir corrente: non è un problema, i percorsi sono tutti assoluti
      await client.ensureDir(dir);
    },

    async upload(local, remote) {
      await client.uploadFrom(local, remote);
    },

    async remove(remote) {
      await client.remove(remote);
    },

    async removeEmptyDir(dir) {
      await client.removeEmptyDir(dir);
    },

    async close() {
      client.close();
    },
  };
}
