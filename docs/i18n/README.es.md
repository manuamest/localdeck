<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../images/hero-dark.png">
  <img src="../images/hero-light.png" alt="Localdeck. Todos los puertos de tu equipo. A un clic.">
</picture>

<p align="center">
  <a href="https://manuamest.github.io/localdeck/?lang=es"><b>Pruébalo en el navegador&nbsp;&rsaquo;</b></a>
  &nbsp;&nbsp;
  <a href="#instalar">Instalar&nbsp;&rsaquo;</a>
  <br><br>
  <a href="../../README.md">English</a>&nbsp;·&nbsp;Español
</p>

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../images/demo-dark.gif">
    <img src="../images/demo-light.gif" width="380" alt="Localdeck lista servicios locales, los filtra al escribir, muestra todos los puertos incluidas bases de datos y cambia a una cuadrícula agrupada.">
  </picture>
</p>

## Sabe qué está corriendo. Al instante.

Una extensión de navegador que lista lo que escucha en localhost: servidores de desarrollo, APIs, notebooks y bases de datos, con su nombre, icono y proceso. Haz clic para abrir.

- **Sin configurar nada.** Encuentra servidores web en 86 puertos de desarrollo comunes, desde el propio navegador.
- **Todos los puertos.** El instalador añade un helper diminuto, de solo lectura, que lista todos los puertos y sus procesos.
- **A tu manera.** Fija, oculta y renombra puertos. Más de 40 ajustes: tema, cristal, cuadrícula, agrupación, contador, avisos, español o inglés.
- **Privado.** Sin cuenta ni analíticas. Solo habla con `localhost`.

## Instalar

macOS y Linux:

```sh
curl -fsSL https://manuamest.github.io/localdeck/install.sh | sh
```

Luego arrastra la carpeta de Localdeck a `chrome://extensions` con el **modo de desarrollador** activado. Funciona en Chrome, Edge, Brave, Arc y Vivaldi. Para Windows o Firefox, consulta [otras instalaciones](../architecture.md#other-setups).

<kbd>Alt</kbd>&thinsp;<kbd>Shift</kbd>&thinsp;<kbd>L</kbd> lo abre, <kbd>/</kbd> filtra, <kbd>Return</kbd> abre el primer resultado.

## Desarrollo

```sh
git clone https://github.com/manuamest/localdeck.git && cd localdeck
./install.sh && npm test && npm run test:host
```

Sin dependencias ni compilación. Consulta la [arquitectura](../architecture.md) y cómo [contribuir](../../CONTRIBUTING.md). Licencia MIT.
