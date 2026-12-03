# Diseño de interfaz · Soroban Pulse

## Dirección visual

| Referencia del repo | Aplicación al producto |
|---|---|
| [inspo.jpg](../design-refs/inspo.jpg) | Usar su jerarquía tipográfica negra sobre gris claro. Reservar el título grande para la herramienta activa y situar el campo de trabajo junto a él. |
| [inspo2.jpg](../design-refs/inspo2.jpg) | Usar el naranja como acento de acción y las superficies redondeadas para agrupar resultados. El foco principal es el contrato o XDR introducido. |
| [inspo3.jpg](../design-refs/inspo3.jpg) | Tomar la composición asimétrica y la relación entre bloque principal y tarjetas pequeñas para organizar entrada, resumen y detalle en escritorio. |

Las referencias comparten una composición editorial: titulares gigantes de sans geométrica, figuras o escenas de gran impacto que cruzan capas de texto, grises fríos, superficies blancas, tarjetas flotantes, CTA en píldora y abundante espacio libre. El negro y el gris establecen la jerarquía; el naranja aparece como un destello concentrado. En `inspo3.jpg`, un hero azul ocupa casi todo el primer panel y combina texto blanco a escala de cartel con cápsulas translúcidas.

### Paleta

Estos valores son tokens iniciales que aproximan las referencias visuales; validar contraste al implementarlos.

| Token | Valor | Aplicación |
|---|---|---|
| `canvas` | `#F2F2F0` | Fondo general gris claro. |
| `surface` | `#FFFFFF` | Panel principal y formularios. |
| `surface-muted` | `#E4E5E5` | Tarjetas secundarias. |
| `ink` | `#111111` | Titulares y acciones principales. |
| `muted` | `#737477` | Metadatos y palabras de fondo. |
| `line` | `#D2D4D5` | Bordes y divisores finos. |
| `signal` | `#F15B25` | Acento naranja y luz horizontal. |
| `copper` | `#A6502C` | Profundidad del gradiente cálido. |
| `night-blue` | `#0C3561` | Escena técnica del Debugger. |
| `sky-blue` | `#4C9BC7` | Resaltados dentro de esa escena. |

Predomina la escala de grises. El naranja destaca una acción o dato por zona; el azul se reserva para la escena técnica del Debugger. La sombra suave se usa en tarjetas flotantes. Las superficies principales se separan con espacio, cambio de fondo y línea fina. Una cápsula translúcida necesita contraste suficiente para el texto.

### Tipografía

Usar **Inter** en interfaz y titulares, con pesos 500–600 y espaciado negativo en titulares. Usar **IBM Plex Mono** en hashes, IDs, XDR, ledgers y valores exactos. El hero mide 72–112 px en escritorio y 44–60 px en móvil, con interlineado 0,9–1,0. Un título de sección mide 40–64 px en escritorio y 32–42 px en móvil. La métrica protagonista mide 48–72 px; cuerpo 15–18 px y metadatos 12–14 px. Costo, pagador y cualquier texto necesario para decidir mantienen al menos 14 px. Combinar palabras negras con palabras gris claro dentro del titular, como las referencias.

### Retícula y ritmo

En escritorio usar un contenedor de hasta 1440 px, márgenes de 32–64 px y retícula de 12 columnas. El hero ocupa aproximadamente 70–85 % de la primera pantalla. Titular y entrada usan 5–6 columnas a la izquierda; una escena con profundidad usa 6–7 a la derecha. La escena puede solaparse con letras decorativas y sostener una tarjeta flotante sin cubrir controles. Un panel blanco grande de esquinas superiores redondeadas inicia el resultado bajo el hero. Alternar áreas de densidad y descanso, con 96–160 px entre secciones, 32–64 px entre grupos y 20–32 px de padding en tarjetas. Paneles de radio 24–32 px, tarjetas de 16–24 px y botones en píldora.

En móvil usar 16–20 px de margen y una columna. Campo y acción aparecen antes de la escena; las tarjetas flotantes entran al flujo normal. A 360 px no hay desplazamiento horizontal de página. El XDR puede desplazarse dentro de su bloque. La palabra gigante de fondo, visible una sola vez como “PULSE”, puede recortarse por el hero y lleva `aria-hidden`.

### Ilustración y decoración

Crear una escena original que traduzca la energía de `inspo.jpg` e `inspo2.jpg`: masa oscura, profundidad por desenfoque y un barrido horizontal naranja. Puede ser raster original o composición CSS/canvas; cifras y texto permanecen HTML seleccionable. Para el Debugger, usar una variante azul con nodos y conexiones que representen datos reales del informe. Los puntos, líneas, palabras de fondo y halos son decorativos. Evitar retratos y deporte porque pertenecen a las marcas de las referencias. Mantener una o dos cápsulas de datos sobre la escena, con contenido real o un ejemplo identificado.

### Movimiento

El barrido naranja entra una vez en 600–900 ms. Una tarjeta flotante aparece con desplazamiento leve de 250–400 ms y el resultado se revela en 200–350 ms. Botones y selectores responden en 150–200 ms. Durante la consulta, un pulso discreto recorre una línea del ledger mientras un mensaje textual informa el estado. Respetar `prefers-reduced-motion` y mantener toda la información disponible sin animación. Evitar movimiento continuo detrás de entradas y cifras.

## Composición por vista

- **TTL Guard.** Navegación compacta con marca tipográfica, TTL Guard, Debugger, selector de red y conexión. Hero con titular “Keep your contracts alive” a escala editorial, entrada de contrato y dos chips de ejemplo. La escena oscura con luz naranja ocupa el lado derecho y una tarjeta flotante muestra un TTL real o ejemplo identificado. El campo es blanco, amplio, de borde fino y valor monoespaciado; el CTA negro tiene extremos redondos y flecha circular con detalle naranja. Tras consultar, un gran panel blanco presenta resumen con origen y ledger, y dos tarjetas de geometría común para WASM e Instance. Cada tarjeta tiene cifra grande de días, estado escrito, indicador pequeño de proximidad, ledgers restantes y vencimiento exacto en mono. Escalonar levemente las tarjetas en escritorio y alinearlas en móvil. Ubicar renovación, costo y objetivo juntos.
- **Confirmación.** Agrupar cuenta, red y pagador encima de la comparación antes/después de cada entrada. Mantener total estimado, cancelar y confirmar a la vista. Ante rechazo del patrocinio, explicar el cambio de pagador y presentar un botón claramente rotulado con el medio de pago.
- **Debugger.** Hero más compacto con titular “See what happened on-chain”, selector XDR/hash y campo de entrada. Una escena azul profundo, inspirada en `inspo3.jpg`, presenta nodos de invocación con una o dos cápsulas de métricas. Cada conexión visual debe corresponder a datos observados. Después, un panel blanco muestra origen, ledger, resultado y causa. Informes histórico y simulado tienen encabezados separados. Usar secciones desplegables para autorizaciones, llamadas observadas, footprint, recursos y XDR original. El control para copiar conserva el valor íntegro.

## Componentes reutilizables

| Componente | Regla |
|---|---|
| Navegación | Ligera y con bastante aire; la herramienta activa se reconoce por texto y marca discreta. |
| Botones | Principal negro/blanco, secundario gris o blanco con borde fino. Altura táctil mínima 44 px. Flecha dentro de círculo para acciones destacadas. |
| Chips | Píldoras pequeñas para ejemplos, red y origen. Las etiquetas dicen `Live`, `Recorded example` o `Current simulation`. |
| Tarjeta flotante | Radio amplio, borde blanco y sombra tenue; contiene una lectura verificable, como en las referencias. |
| Sección técnica | Panel blanco, título grande, etiquetas pequeñas monoespaciadas, líneas finas y números alineados. |
| Confirmación | Cuenta, red y pagador a un lado; comparación de vencimientos al otro. Total estimado y botones juntos al pie. |

## Estados y verificación

| Estado | Comportamiento visible |
|---|---|
| Inicial y carga | Etiquetas persistentes y ejemplos utilizables. Durante la consulta, indicar qué se está cargando y evitar el doble envío. |
| Parcial o sin entrada | Indicar qué fuente o campo falta. Mostrar el resto del resultado con su ledger. Una instancia SAC puede mostrar `WASM · Not applicable`. |
| Error | Mantener el valor introducido, asociar el mensaje al campo o acción que falló y ofrecer corrección, reconsulta o entrada XDR según el caso. |
| Envío pendiente y éxito | Mostrar hash consultable o copiable. Al confirmarse la extensión, comparar ambos TTL con una relectura. |
| Grabado e histórico | Etiquetar `Recorded example`, `Recorded transaction` o `Current simulation` junto a la red y ledger pertinentes. |

En escritorio, alinear las dos filas por columna. En móvil, apilar cada fila conservando sus etiquetas y el orden de lectura. A 360 px, la página debe permitir leer y actuar sin desplazamiento horizontal global; un bloque de XDR puede tener desplazamiento propio. Verificar con Tab, Mayús+Tab y Enter, foco visible, devolución de foco al cerrar una confirmación y avisos de resultado accesibles. Comprobar IDs largos, ampliación del texto al 200 % y contraste de texto normal de al menos 4,5:1.
