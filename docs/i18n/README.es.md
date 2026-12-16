<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../images/hero-dark.png">
  <img src="../images/hero-light.png" alt="Localdeck. Todos los puertos de tu equipo, a un clic. El popup de Localdeck lista servicios locales con su puerto, favicon, nombre y proceso.">
</picture>

<h3 align="center"><a href="https://manuamest.github.io/localdeck/?lang=es">Pruébalo en el navegador en manuamest.github.io/localdeck&nbsp;&rsaquo;</a></h3>

<p align="center">
  Gratis y de código abierto. Chrome, Edge, Brave, Arc, Vivaldi y Firefox, en macOS, Linux y Windows.
  <br>
  <a href="#instalar">Instalar&nbsp;&rsaquo;</a>
  &nbsp;&nbsp;
  <a href="#compilar-desde-el-código">Desde el código&nbsp;&rsaquo;</a>
  <br><br>
  <a href="../../README.md">English</a>&nbsp;·&nbsp;Español
</p>

<br>

## Sabe qué está corriendo. Al instante.

Localdeck lista lo que escucha en tu equipo: servidores de desarrollo, APIs, notebooks, bases de datos y el proceso que hay detrás de cada uno. Haz clic en una fila para abrirla. Nada que configurar.

Se acabó adivinar qué terminal arrancó qué, o escribir `localhost:5173` de memoria.

<p align="center">
  <img src="../images/popup-light.png" alt="Popup de Localdeck en modo claro con ocho servicios web locales." width="360">
  &nbsp;
  <img src="../images/popup-grid-dark.png" alt="Popup de Localdeck en modo oscuro, cuadrícula ancha agrupada por tipo, en español." width="440">
</p>

<br>

## Cada puerto, con nombre e icono.

Cada servicio muestra el título y el favicon de su página. Localdeck reconoce Vite, Next.js, Astro, Angular, Storybook, FastAPI, Django, Flask, Jupyter, Streamlit, Gradio, Ollama, ComfyUI, Grafana, RabbitMQ y más, por título, puerto o proceso.

Con el helper de puertos aparece también todo lo demás que escucha: Postgres, Redis, MongoDB, cualquier servidor TCP, con su proceso y PID.

<br>

## A tu manera.

Más de cuarenta ajustes, todos con vista previa del popup en vivo.

<p align="center">
  <img src="../images/settings-es.png" alt="La página de ajustes en español, con la vista previa del popup a la derecha." width="820">
</p>

| | |
|:--|:--|
| **Apariencia** | Tema claro, oscuro o del sistema. Cristal desactivado, sutil, normal o intenso. Alto contraste. Densidad compacta, cómoda o amplia. Popup estrecho, normal o ancho. Tres tamaños de texto. Etiquetas de puerto rellenas, con contorno o simples. Animaciones según el sistema o no. Inglés o español. |
| **Lista** | Lista o cuadrícula. Abrir en Web o Todos. Ordenar por puerto, nombre, velocidad o proceso. Agrupar por tipo o proceso. Mostrar u ocultar el filtro, los favicons, las APIs y los puertos no locales. |
| **Detalles** | Framework, proceso, PID, tiempo de respuesta, estado de error, tipo de contenido y dirección, cada uno activable. |
| **Puertos** | Fija puertos arriba, oculta los que no quieras ver, ponles nombre (`3000 = Frontend`) y revisa puertos extra. |
| **Comportamiento** | Abrir en pestaña nueva, en segundo plano, en la actual o en ventana nueva. Cerrar el popup o no. Abrir con `localhost` o `127.0.0.1`. Copiar la URL, `host:puerto` o el puerto. Refrescar con el popup abierto. |
| **Contador y avisos** | Un contador en el icono de la barra, revisiones en segundo plano de 1 a 30 minutos y una notificación cuando arranca un servicio nuevo. |
| **Búsqueda** | Usar el helper o no, probar HTTPS, tiempo de espera por puerto y cuántos puertos a la vez. |
| **Datos** | Los ajustes se sincronizan con tu perfil del navegador. Exportar, importar, restablecer. |

<br>

## Pensado para el teclado.

| | |
|:--|:--|
| <kbd>Alt</kbd>&thinsp;<kbd>Shift</kbd>&thinsp;<kbd>L</kbd> | Abrir Localdeck. Cámbialo en los atajos de extensiones del navegador. |
| <kbd>/</kbd> | Filtrar por puerto o nombre. |
| <kbd>Return</kbd> | Abrir el primer resultado. |
| <kbd>Esc</kbd> | Borrar el filtro. |
| <kbd>⌘</kbd>/<kbd>Ctrl</kbd>&thinsp;clic, o clic central | Abrir en segundo plano. |
| <kbd>R</kbd> | Volver a buscar. |
| <kbd>,</kbd> | Abrir los ajustes. |
| Pasar el ratón por una fila | Fijarla, copiar su dirección u ocultarla. |

<br>

## Todos los puertos, o solo los comunes.

Una extensión no puede preguntar al sistema qué puertos están abiertos. Por sí sola, Localdeck prueba 86 puertos de desarrollo comunes por HTTP desde el navegador, así que encuentra los servidores web en los puertos habituales sin instalar nada más.

El instalador añade además un **helper de puertos** diminuto que el navegador arranca cuando lo necesita mediante [native messaging](https://developer.chrome.com/docs/extensions/develop/concepts/native-messaging). Con él, Localdeck lista todos los puertos TCP en escucha con el proceso dueño de cada uno. En macOS y Linux es un script de shell corto y legible que usa herramientas que el sistema ya trae (`lsof` y `netstat` en macOS, `ss` o `/proc` en Linux). En Windows es un archivo de Python.

| | Sin helper | Con helper |
|:--|:--|:--|
| Puertos | 86 puertos de desarrollo comunes | Todos los puertos TCP en escucha |
| Encuentra | Servidores HTTP y HTTPS | Cualquier puerto, sea HTTP o no |
| Proceso y PID | No | Sí, de tus propios procesos |

<br>

## Privado por diseño.

Sin cuenta. Sin analíticas. Sin servidores. Los permisos de Localdeck solo llegan a `localhost` y `127.0.0.1`, no envía cookies, y el helper solo lee la tabla de puertos: nunca abre, cierra ni se conecta a nada. Consulta el [modelo de seguridad](../security-model.md).

<br>

## Especificaciones

| | |
|:--|:--|
| **Navegadores** | Chrome, Edge, Brave, Arc, Vivaldi y otros basados en Chromium. Firefox 128 o posterior. |
| **Sistemas** | macOS (Apple silicon e Intel), Linux, Windows |
| **Dependencias** | Ninguna. Sin paso de compilación. |
| **Idiomas** | Inglés, español |
| **Acceso a red** | Solo `localhost` y `127.0.0.1` |
| **Precio** | Gratis |
| **Licencia** | MIT |

<br>

## Instalar

En **macOS y Linux**, pega esto en una terminal. Sin sudo y sin instalar nada más:

```sh
curl -fsSL https://manuamest.github.io/localdeck/install.sh | sh
```

Deja Localdeck en `~/Localdeck` (macOS) o `~/.local/share/localdeck` (Linux) y activa el helper de puertos en cada navegador que encuentre. Después, una sola vez:

1. Abre `chrome://extensions` (o `edge://`, `brave://`…) y activa el **modo de desarrollador**.
2. Arrastra la carpeta `extension` a la página, o pulsa **Cargar descomprimida** y elígela. En macOS el instalador te abre la página y la carpeta, y copia la ruta al portapapeles.

Para actualizar, vuelve a ejecutar el comando y pulsa ↻ en Localdeck. Para quitarlo, ejecútalo con `sh -s -- --uninstall`.

**Windows:** clona el repositorio, carga la carpeta `extension` como arriba y ejecuta `native-host\install.ps1` (necesita Python 3) para ver todos los puertos.

**Firefox:** el instalador activa el helper; carga `extension/manifest.json` desde `about:debugging#/runtime/this-firefox`. Firefox solo mantiene las extensiones sin firmar hasta que se reinicia.

<br>

## Compilar desde el código

```sh
git clone https://github.com/manuamest/localdeck.git
cd localdeck
./install.sh          # instala desde este clon
npm test              # lógica de la extensión, Node 20+
npm run test:host     # helpers de puertos, Python con pytest
```

La extensión son módulos ES sin dependencias ni compilación: edita `extension/` y pulsa ↻ en la página de extensiones. `scripts/build-site.sh` genera la web, incluida una demo que ejecuta el popup real con datos de ejemplo. Consulta la [arquitectura](../architecture.md) y cómo [contribuir](../../CONTRIBUTING.md).

<br>

<p align="center">
  Hecho por <a href="https://github.com/manuamest">Manu Amestoy</a>.
  Si Localdeck te ahorra tiempo, <a href="https://www.buymeacoffee.com/manuamest">invítame a un café</a>.
</p>
