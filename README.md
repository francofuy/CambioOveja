# Cambio Oveja

Juego de mesa en 3D para el navegador: levanta poblados, comercia con tus vecinos y llega antes que nadie a la meta. Reglas de colonizar islas, con nombres, textos, dibujos y mapas propios, y cuatro ampliaciones que se combinan entre sí.

**Jugar:** https://francofuy.github.io/CambioOveja/

## Con amigos

1. Abre el juego en una tele o un ordenador y entra en «Jugar con amigos» → «Abrir una sala».
2. Cada persona apunta con su móvil al código QR, o escribe las cuatro letras de la sala.
3. Se juega con el móvil en horizontal: tus cartas y botones grandes, sin mapa. El mapa está en la pantalla común, que sigue a quien juega. Los dados se agitan y se lanzan con el dedo, y caen en el tablero.

Los aparatos se conectan entre sí. El servicio gratuito de [PeerJS](https://peerjs.com) solo los presenta. Va mejor con todos en la misma wifi.

## En tu ordenador

```bash
node herramientas/servidor.mjs
```

y abre http://localhost:8123

## Dentro

- `index.html`, `css/`, `js/`: el juego. JavaScript en módulos y WebGL 2. Solo lleva una biblioteca, PeerJS (licencia MIT, en `js/ajeno/`), para jugar con amigos.
- `recursos/`: modelos, cartas, iconos, letras y la guía en PDF.
- `herramientas/`: pruebas, modelos de Blender y la guía. Todo está explicado en `herramientas/NOTAS.md`.

Las letras Sansita y Asap tienen su licencia en `herramientas/blender/fuentes/LICENCIAS.txt`.
