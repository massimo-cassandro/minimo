import sharp from 'sharp';

const transparent = { r: 0, g: 0, b: 0, alpha: 0 };

// icone standard, con trasparenza
const plain_icons = [
  { name: 'icon-192.png', size: 192 },
  { name: 'icon-512.png', size: 512 }
];

// icone con sfondo e margine opzionali (`icon_background` e `icon_padding`): `inner_size` è la dimensione dell'immagine sorgente
// all'interno dell'icona quando `icon_padding` è true
const full_bleed_icons = [
  { name: 'apple-touch-icon.png', size: 180, inner_size: 140 },
  // 409px è il diametro della "safe zone" circolare delle icone maskable
  // https://www.w3.org/TR/appmanifest/#icon-masks
  { name: 'icon-mask.png', size: 512, inner_size: 409 }
];

export async function createPng(params) {

  // https://sharp.pixelplumbing.com/api-constructor
  // https://sharp.pixelplumbing.com/api-output#png
  await Promise.all([

    // `contain` garantisce icone quadrate anche con sorgenti che non lo sono
    ...plain_icons.map(({ name, size }) =>
      sharp(params.src_img)
        .resize({ width: size, height: size, fit: 'contain', background: transparent })
        .png(params.png_parameters)
        .toFile(`${params.output_dir}/${name}`)
    ),

    ...full_bleed_icons.map(({ name, size, inner_size }) => {
      const background = params.icon_background || transparent,
        content_size = params.icon_padding? inner_size : size,
        total_padding = size - content_size,
        start = Math.floor(total_padding / 2),
        end = total_padding - start;

      return sharp(params.src_img)
        .flatten(params.icon_background? { background } : false)
        .resize({ width: content_size, height: content_size, fit: 'contain', background })
        .extend({ top: start, left: start, bottom: end, right: end, background })
        .png(params.png_parameters)
        .toFile(`${params.output_dir}/${name}`);
    })
  ]);

}
