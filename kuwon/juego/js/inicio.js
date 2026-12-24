// El mismo enlace: en la computadora es el juego; en el celular, su control.
import { Canal, sala } from './canal.js';
import { montar } from './control.gen.js';
const P = new URLSearchParams(location.search), tel = matchMedia('(pointer: coarse) and (hover: none)').matches && Math.min(screen.width, screen.height) < 600;
if (tel && !P.has('juego') && globalThis.claude?.use) montar(() => sala(), Canal); else import('./main.js');
