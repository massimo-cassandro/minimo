import { domBuilder } from '@minimoSrc/index.js';

const root = document.getElementById('root');

domBuilder([
  {
    tag: 'h1',
    content: 'Minimo Web Tools'
  },
  {
    tag: 'ul',
    children: [
      {
        tag: 'li',
        children: [
          {
            tag: 'a',
            attrs: {
              href: './color-set-builder/index.html'
            },
            content: 'Color Set Builder'
          }
        ]
      }
    ]
  }
], root, {emptyParent: true});
