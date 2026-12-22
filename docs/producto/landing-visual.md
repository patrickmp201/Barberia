# Landing visual · Nava Studio

Demo de una barbería ficticia con portada, servicios, estudio, reserva simulada, acceso y agenda de muestra. La reserva aparece directamente en la portada. Los datos se mantienen en memoria durante la visita. No existe autenticación real ni conexión a la API.

## Variantes visuales

| Variante | Fondo | Acento base | Texto base | Referencia |
|---|---|---|---|---|
| Noir dorado | #111210 | #C69A60 | #F3EEE5 | Barbería oscura con detalles dorados |
| Marfil editorial | #F5F2EC | #96754C | #22231F | Portada clara con fotografía y titulares editoriales |
| Carbón cobre | #242321 | #D0926C | #F3EEE5 | Superficies carbón y acentos cálidos |

La variante se selecciona en Estilos, en la cabecera, o al pie de la página. Vive durante la visita. Los tokens activos están en `apps/landing/app/globals.css`. Para ampliar una variante, actualizar sus variables y esta tabla.

Marfil utiliza #795B34 como acento de texto y controles para mejorar el contraste.

## Tipografía

- La variante inicial usa Teko 500 para titulares en mayúsculas, Montserrat 500/600 para navegación y controles, y Roboto 400/500 para texto.
- La selección se inspira en las fuentes declaradas por [The Barber Company](https://thebarbercompany.pe/). La portada de referencia usa Teko en titulares y Montserrat en acciones.
- Cormorant Garamond, pesos 500 y 600, para marca y títulos.
- Inter, pesos 400, 500 y 600, para navegación, controles y texto.
- Las familias se sirven localmente mediante Fontsource. Editorial y contemporánea siguen disponibles para comparar.
- Estilos permite comparar Cormorant Garamond editorial con titulares en Inter contemporánea. El cambio se aplica a la vista completa.

## Componentes

- Cabecera con marca, navegación, acceso y reserva.
- Portada fotográfica con título editorial y acción principal.
- Beneficios, tarjetas de servicios, información del estudio y llamada a reservar.
- Agenda visible con servicio, profesional, calendario, horarios y resumen. En escritorio se muestran cuatro columnas, en móvil se recorre por pasos.
- Confirmación simulada y agenda de muestra. Una hora ocupada por el mismo profesional se bloquea en la sesión de demostración.
- Fotografías originales generadas para esta demo y optimizadas en WebP.

## Adaptación

Desde 360 px se utiliza menú plegable, portada vertical y dos columnas de servicios. En tableta se amplían espacios y en escritorio se muestran cuatro columnas. Los controles tienen foco visible y los diálogos admiten Escape.

## Referencias de diseño

- [The Barber Company](https://thebarbercompany.pe/reservar-cita/) destaca acceso a reservas, locales y horarios. Su página de [servicios](https://thebarbercompany.pe/servicios/) presenta servicios con fotografías y acceso a detalles. La lectura disponible no mostró el contenido completo del widget de reserva.
- Las imágenes compartidas orientan la composición de la agenda y el contraste entre negro, marfil y dorado. Se usan fotografías originales de demostración y una identidad propia.
- [Ironclad](https://nerdsharks.com/portfolio/ironclad-barbers) y [Crownora](https://www.behance.net/gallery/236134101/Crownora-Modern-Barber-Grooming-Website-Design) aportan referencias de composición editorial y jerarquía de precios. No se reproducen sus marcas.

La guía local `mobile-first-design-audit` se utilizó para revisar adaptación, legibilidad, controles y navegación. Su alcance es de auditoría.

Para el equipo se localizaron también [Frontend Design de Anthropic](https://github.com/anthropics/skills/tree/main/skills/frontend-design), sobre dirección visual y tipografía, y [Web Design Guidelines de Vercel](https://github.com/vercel-labs/agent-skills/tree/main/skills/web-design-guidelines), sobre revisión de interfaces. Se consultó la guía de diseño de Anthropic como referencia. Estas dos habilidades externas no se instalaron en el entorno.

## Ejecución y publicación

Desde `apps/landing` ejecutar `npm ci`, `npm run dev`, `npm run lint` y `npm run build`.

En Vercel importar el repositorio con Root Directory `apps/landing` y Framework Preset Next.js. El comando de compilación es `npm run build`. Esta demo no necesita variables de entorno. Elegir un equipo con permisos de despliegue y usar un dominio generado o configurar DNS para un dominio propio.

## Verificación del 2026-12-22

Compilación, TypeScript y ESLint correctos. `npm run test:views` verificó navegación de reserva, acceso, cambio de tema y ausencia de desbordamiento horizontal a 360, 768 y 1440 px con Chromium. Requiere un navegador local o la variable `PLAYWRIGHT_CHROMIUM_EXECUTABLE`.

Se publicó la demo visual mediante CLI en [Vercel](https://landing-liart-nine-42.vercel.app). La respuesta HTTP sin sesión devolvió 200 y el título esperado. La conexión automática al repositorio GitHub falló por falta de acceso al repositorio. Para despliegues automáticos se requiere conectar GitHub desde el equipo de Vercel.

Un intento posterior de actualización fue bloqueado porque el autor del commit carece de acceso al equipo de Vercel. La versión inicial sigue publicada. Para actualizarla, el propietario debe habilitar el acceso del colaborador al equipo o desplegar desde una cuenta autorizada.
