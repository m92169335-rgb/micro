// Los textos sobre el juego: logros, voces, avisos, la meta y el final.
const $ = s => document.querySelector(s);

/** alTerminar corre cuando sale la pantalla final. */
export const creaPantalla = alTerminar => {
  const ui = {
    logro(t) {
      const nodo = $('#logro');
      nodo.textContent = t;
      nodo.classList.remove('ver');
      void nodo.offsetWidth;
      nodo.classList.add('ver');
      clearTimeout(this.tl);
      this.tl = setTimeout(() => nodo.classList.remove('ver'), 2600);
    },
    voz: t => {
      const nodo = $('#voz');
      nodo.textContent = t;
      nodo.classList.toggle('ver', !!t);
    },
    aviso: t => {
      if (t !== ui.a) {
        ui.a = t;
        $('#aviso span').textContent = t;
        $('#aviso').classList.toggle('ver', !!t);
      }
    },
    objetivo: t => {
      ui.misiones?.pon(t);
    },
    controles: () => {
      $('#teclas').classList.add('ver');
      setTimeout(() => $('#teclas').classList.remove('ver'), 14000);
    },
    fin: (h, p, b) => {
      if (h) {
        $('#final h2').textContent = h;
        $('#final p').textContent = p;
        $('#otra').textContent = b;
      }
      alTerminar();
    },
  };
  return ui;
};
