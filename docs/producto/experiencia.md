# Experiencia móvil y portal público

## Panel de operación

~~~text
Barbería Central · Miraflores ▾                 Juan Pérez
Ventas hoy      Atenciones      En espera      Ticket medio
S/ 485          16              3              S/ 30.31
[+ Espontáneo]         [+ Reserva]          [+ Nueva venta]

Hora      Carlos          Miguel          Luis
10:00     En atención     Disponible      En atención
10:30     Reserva         Disponible      Reserva
11:00     Disponible      Reserva         Disponible

Espera estimada
01 Pedro     Corte y barba     10 min    [Asignar]
02 Jorge     Corte clásico     25 min    [Asignar]
03 Andrés    Barba             35 min    [Asignar]
~~~

## Vista del trabajador

~~~text
Hola, Carlos · Hoy 8 atenciones
Atención actual
Miguel Torres · Corte degradado
           00:24:15
     [Finalizar atención]
Siguiente · 11:00 José Ramírez
Corte y barba
Inicio     Agenda     Mis ventas
~~~

Validar con usuarios las siguientes metas del flujo habitual.

| Operación | Objetivo |
|---|---|
| Registrar espontáneo | Hasta 3 interacciones |
| Iniciar asignación o finalizar | 1 interacción cada una |
| Cobrar efectivo exacto | Hasta 2 interacciones desde cobro |
| Ventas diarias | Visibles al entrar para perfiles autorizados |
| Venta frecuente | Menos de 15 segundos |
| Reserva pública | Hasta 4 pasos |

## Página pública

Rutas ilustrativas bajo app.marca.pe/b/barberia-central y sus variantes /miraflores y /san-isidro. Reservar subdominios y dominios propios para otra fase. Perfil por establecimiento con logotipo, portada, colores, descripción, ubicación, horarios, productos, servicios, precios, trabajadores, enlace WhatsApp y reservas.

1. Seleccionar servicio.
2. Elegir profesional o primera disponibilidad y horario.
3. Ingresar nombre y teléfono.
4. Confirmar sin instalar aplicación ni crear contraseña.

Cancelar o reprogramar mediante enlace de alcance limitado, revocable y con caducidad. Limitar solicitudes y permitir verificación configurable para reducir abuso. Exponer solo información pública.

## Gestión propuesta de funcionalidades

En el panel de superadministración seleccionar negocio y sucursal, distinguir derechos heredados, locales y exclusiones, y mostrar origen, vigencia, requisitos y motivo de bloqueo. Permitir publicar planes, contratar adicionales, registrar acuerdos, configurar módulos y programar flags por entorno y cohorte. Antes de confirmar mostrar diferencias y locales afectados, exigir motivo y ofrecer historial y reversión mediante nueva revisión.

En la PWA comprobar acciones al construir menús, rutas y botones. Ante enlace directo denegado o revocación, actualizar capacidades y mostrar una explicación sin datos comerciales sensibles. Si falla la carga bloquear acciones dependientes y ofrecer reintento. Mantener accesos históricos autorizados por separado.

## PWA

Interfaz responsive desde 360 px, instalación en navegadores compatibles, icono, pantalla completa, recursos estáticos locales, indicador de desconexión y actualización controlada. Reservas, ventas y movimientos financieros requieren conexión. Ante un corte durante el cobro consultar resultado antes de reintentar. Evitar almacenar respuestas privadas en caché. Probar instalación móvil con HTTPS válido.
