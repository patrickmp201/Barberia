# Sistema de diseño · Arquitectura 1.3

Alcance técnico aprobado. Implementar por fases autorizadas. Aplicar el [ADR-002](../adr/ADR-002.md) a una interfaz móvil y de escritorio compartida. El objetivo es que recepción identifique el siguiente turno, cobre y detecte incidencias sin recorrer varias pantallas.

## Fundamentos visuales propuestos

| Elemento | Criterio |
|---|---|
| Color | Fondo gris claro #F6F7F9, superficies blancas, texto carbón #182230, bordes #DFE4EB y acento azul #174BBB. Los estados incluyen texto y una marca visual |
| Tipografía | Inter Variable servida desde el frontend, con familia del sistema como respaldo. Cuerpo de 16 px, etiquetas de 14 px y títulos de 20 a 28 px. Cifras tabulares en horas, precios y saldos |
| Espacio | Escala de 4, 8, 12, 16, 24 y 32 px. Agrupar por tarea con espacio y divisores finos. Radio de 6 px |
| Controles | Una acción principal por tarea, iconos lineales con nombre accesible y área táctil de al menos 44 × 44 px |
| Accesibilidad | Contraste mínimo propuesto de 4,5 a 1 en texto normal y 3 a 1 en texto grande y controles. Foco visible, teclado, orden lógico, avisos anunciados y ampliación al 200 % |

Evitar degradados decorativos, emojis, sombras intensas, tarjetas repetitivas, radios excesivos, textos redundantes y adornos sin función. Limitar el movimiento a cambios que orienten al usuario y respetar la preferencia de movimiento reducido.

## Componentes reutilizables

- Navegación lateral compacta con sección activa y selector de negocio y local siempre identificable. En móvil usar menú plegable y mantener la acción frecuente al alcance del pulgar.
- Agenda por profesional y hora en escritorio. En móvil mostrar lista cronológica del día con filtros y acceso directo a la siguiente atención. Ofrecer alternativa por teclado a cualquier arrastre.
- Tablas con encabezados claros, filtros persistentes dentro del ámbito y totales alineados. En móvil priorizar nombre, estado, importe y acción. Abrir el resto en detalle.
- Formularios con etiquetas visibles, unidades, errores junto al campo y resumen antes de confirmar operaciones sensibles. Evitar doble envío. Mostrar progreso, vacío, error recuperable y acceso denegado sin revelar información ajena.
- Dashboard con ventas, atenciones, espera y alertas de mínimos. Usar tendencias con periodo, unidad y alternativa tabular. No mezclar facturación SaaS e ingresos del local.

## Panel de configuración empresarial

- En escritorio, la navegación lateral permanece fija, con identidad del producto, iconos lineales de Lucide y un estado activo por sección. La barra superior mantiene accesibles el selector de negocio y sucursal y el menú de perfil. En móvil, la navegación se abre desde un botón con estado expandido anunciado al teclado y al lector.
- Cada vista abre con un título y sus acciones. El perfil del negocio se consulta como un resumen. Trabajadores, servicios y productos usan tablas con una acción de edición por fila. En móvil, los detalles secundarios pasan debajo del nombre para mantener visibles el estado y la edición.
- La creación y la edición se abren bajo demanda en un diálogo lateral. El foco permanece dentro del diálogo, Escape cancela si no hay una escritura en curso y al cerrar se devuelve el foco al control de origen cuando sigue disponible. Los estados de carga, error y confirmación se anuncian cerca de la operación.

## Marca por establecimiento

Componer cabecera, portada, galería, información comercial, catálogo y reserva con los mismos componentes para todos los locales. Permitir configurar logotipo, colores corporativos, tema claro u oscuro, fotografías, textos y oferta publicada. Heredar valores del negocio y aplicar solo las sustituciones locales. La marca pública no cambia el panel interno.

Previsualizar ambos temas y tamaños antes de publicar. Exigir texto alternativo para imágenes informativas. Si falla el contraste, señalar el campo y mantener la última configuración válida o el tema base. Usar parámetros validados sin HTML, CSS ni scripts del cliente.

## Aceptación prevista

Validar desde 360 px, con teclado, lector de pantalla y zoom. Comprobar que dos sucursales muestran identidades distintas con el mismo artefacto, que la configuración persiste y que no se filtran datos al cambiar de ámbito. Medir las [metas de interacción](experiencia.md) con reserva, venta mixta y cierre de caja.
