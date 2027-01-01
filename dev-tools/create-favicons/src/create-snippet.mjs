import * as fs from 'fs';

export async function createSnippet(params) {


  if(params.create_snippet) {

    let snippet_content;

    if (params.snippet_language === 'ejs') {

      // con `webmanifest_ejs_require` le icone sono citate solo nel manifest, che webpack
      // copia senza analizzarlo: i `require` senza output servono a emetterle nella build
      const manifest_icons = params.webmanifest_ejs_require
        ? '<% ' +
          ['icon-192.png', 'icon-mask.png', 'icon-512.png'].map(file => `require('./${file}');`).join(' ') +
          ' %>\n'
        : '';

      snippet_content = manifest_icons +
        '<link rel="icon" href="<%= require(\'./favicon.ico\') %>" sizes="32x32"/>\n' +
        (params.generate_svg_favicon? '<link rel="icon" href="<%= require(\'./favicon.svg\') %>" type="image/svg+xml"/>\n' : '') +
        '<link rel="apple-touch-icon" href="<%= require(\'./apple-touch-icon.png\') %>"/>\n' +
        (params.webmanifest_ejs_require
          ? '<link rel="manifest" href="<%= require(\'./manifest.webmanifest\') %>"/>'
          : '<link rel="manifest" href="./manifest.webmanifest"/>'
        );

    } else {

      const cache_buster = params.add_cache_buster? `?_=${Date.now()}` : '',
        create_href = nome_file => params.href_template.replace('%_file_name_%', nome_file)
          .replace('%_cache_buster_%', cache_buster);


      snippet_content = `<link rel="icon" href="${create_href('favicon.ico')}" sizes="32x32"/>\n` +
        (params.generate_svg_favicon? `<link rel="icon" href="${create_href('favicon.svg')}" type="image/svg+xml"/>\n` : '') +
        `<link rel="apple-touch-icon" href="${create_href('apple-touch-icon.png')}"/>\n` +
        `<link rel="manifest" href="${create_href('manifest.webmanifest')}"/>`;

      if (params.snippet_language === 'pug') {
        snippet_content = snippet_content.replace(/<link (.*?)\/?>/g, 'link($1)');
      }

    }

    snippet_content = params.snippet_template.replace('%_link_tags_%', snippet_content);

    if (params.snippet_target_file) {

      if (fs.existsSync(params.snippet_target_file)) {
        const targetFileContent = fs.readFileSync(params.snippet_target_file, 'utf8'),
          regexp = /<!-- ?favicon-snippet-start ?-->(.*?)<!-- ?favicon-snippet-end ?-->/mis;

        await fs.promises.writeFile(params.snippet_target_file,
          targetFileContent.replace(regexp,
            `<!-- favicon-snippet-start -->\n${snippet_content}\n<!-- favicon-snippet-end -->`
          )
        );

      } else {
        throw new Error( `Il file '${params.snippet_target_file}' non esiste` );
      }

    } else {

      await fs.promises.writeFile(
        `${params.snippet_path}/${params.snippet_name}`,
        snippet_content
      );

    }
  }
}
