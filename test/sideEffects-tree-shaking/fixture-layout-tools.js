// Simula un consumer che usa layout-tools: il modulo non ha più side effect all'importazione
// (espone la funzione `layoutTools()`), quindi va chiamata. Verifica che JS e CSS del modulo
// arrivino nel bundle di produzione.
import { layoutTools } from '../../dev-tools/layout-tools/layout-tools.js';

layoutTools();
