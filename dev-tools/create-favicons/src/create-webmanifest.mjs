// web manifest

import * as fs from 'fs';
import * as fsPromises from 'fs/promises';
import { createHash } from 'node:crypto'


async function getHash(path) {

  const fileHash = await new Promise((resolve, reject) => {
    const hash = createHash('sha256');
    const rs = fs.createReadStream(path);
    rs.on('error', reject);
    rs.on('data', chunk => hash.update(chunk));
    rs.on('end', () => resolve(hash.digest('hex')));
  })

  return fileHash;
}

export async function createWebmanifest(params) {

  const icons = [
    { file: 'icon-192.png', size: 192 },
    { file: 'icon-mask.png', size: 512, purpose: 'maskable' },
    { file: 'icon-512.png', size: 512 }
  ];

  let files = {};
  for (const { file } of icons) {

    if(params.snippet_language === 'ejs' && !params.webmanifest_ejs_require) {
      files[file] = `<%= require('./${file}') %>`;

    } else if(params.webmanifest_add_hash_to_files) {
      const hashValue = await getHash(`${params.output_dir}/${file}`);
      files[file] = `./${file}?_=${hashValue}`;

    } else {
      files[file] = `./${file}`;
    }

  }

  const manifest = {
    icons: icons.map( ({ file, size, purpose }) => {

      return {
        src: files[file],
        type: 'image/png',
        sizes: `${size}x${size}`,
        ...(purpose? { purpose } : {})
      };
    }),
    ...(params.webmanifest_extra?? {})
  };

  await fsPromises.writeFile(
    `${params.output_dir}/${params.manifest_file_name}`,
    JSON.stringify(manifest, null, ' ')
  );

}
