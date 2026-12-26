import { optimize } from 'svgo';
import * as fs from 'fs/promises';

export async function createSvg(params) {

  const svgString = await fs.readFile(params.small_src_img?? params.src_img, { encoding: 'utf8' }),
    svg_result = optimize(svgString, {
      multipass: true,
      plugins: [{
        name: 'preset-default',
        params: {
          overrides: {
            // inlineStyles sposta gli stili base negli attributi `style` ed elimina
            // le regole `@media (prefers-color-scheme: dark)` che li sovrascrivono
            inlineStyles: false
          }
        }
      }]
    });

  await fs.writeFile(`${params.output_dir}/favicon.svg`, svg_result.data);
}
