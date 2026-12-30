# Historial de cambios

Qué trae cada versión. Cada cambio nuevo entra por una pull request.

## 2.4.8 beta

- Aviso de versión nueva, con botón «Actualizar» y `/chicle actualizar`. Hace una petición a GitHub como mucho una vez al día, sin datos tuyos; se apaga con `comprobarActualizaciones`. Nada se actualiza sin pulsar.
- La primera sesión tras cambiar de versión lo dice una vez.
- «ya», «listo», «hecho», «ya está», «ya ta», «done» y «ready» mantienen el esfuerzo, como «dale».

## 2.4.7 beta

- `builder` va siempre en medio; antes seguía a la tarea y podía acabar en muy alto.
- Los avisos automáticos (tareas, otras sesiones, la app) no cambian el esfuerzo ni consultan a Haiku.
- Si una sesión arranca con un mensaje automático, se valora como mucho en alto y sin pedir consultar a `arquitecto`.
- Lo que envías mientras Claude trabaja no cambia el esfuerzo en curso, salvo `forzar`, `ahorrar` o `esfuerzo máximo`.

## 2.4.6 beta

Tras analizar el gasto de conversaciones reales:

- Cada mensaje vale lo que pide, no lo que costó el anterior. Comprobar algo después de una auditoría va en normal, y un «sí» vale lo que se acepta. Haiku lee también el final de la última respuesta.
- Mencionar nóminas, pagos o producción ya no sube el esfuerzo; cambiar, borrar o calcular esos datos, sí.
- Si algo sigue fallando, sube a la segunda y a la tercera, y baja al arreglarse. `max`, si lo permites, solo sale cuando sigue fallando en muy alto.
- En lo muy difícil, si Claude no consulta a `arquitecto`, el primer cambio de un archivo se para una vez para recordárselo.
- Nuevo `avisoPasos`: cada 12 pasos con el mismo mensaje, recuerda a Claude que pase lo que falta a un ayudante.
- `arquitecto` y `builder` leen menos y tienen menos espacio, y se pide recortar las salidas largas.
- La conversación se resume a los 250.000 tokens en vez de a los 200.000: resumir antes costaba más de lo que ahorraba.

## 2.4.5 beta

- La dificultad la juzga Haiku leyendo tu mensaje y un resumen del proyecto (nombre, carpetas de primer nivel e inicio del README), no el número de mensajes ni su tamaño. Cada encargo hace una consulta pequeña que también gasta; se apaga con `/chicle funcion valorarConModelo off` y entonces deciden las palabras, como antes. «Seguridad» cuenta como señal.

## 2.4.4 beta

- En los encargos muy difíciles o grandes, el plugin pide a la conversación que consulte primero a `arquitecto` (Opus) para delimitar y decidir, y después ejecuta con Sonnet. La nota va con tu mensaje, no la ves y solo sale al empezar el tramo difícil. Es una petición al modelo, no una obligación, y gasta más que no consultarlo.

## 2.4.3 beta

- Con `/chicle max on`, `max` se reserva para lo más difícil; lo muy difícil se queda en muy alto. Antes, con `max` permitido, el nivel muy alto no salía nunca.

## 2.4.2 beta

Corregido: con una sola mención a algo delicado, el esfuerzo se quedaba en alto toda la conversación. Ahora se suelta tras 3 encargos sin mencionarlo.

## 2.4.1 beta

La línea tiene botones para minimizarla o quitarla (`/chicle linea entera` la devuelve). Si te sale repetida, desactiva el plugin antiguo `ahorro`.

## 2.4 beta

en automático, los ayudantes también suben y bajan de nivel según la tarea.

## 2.3 beta

esfuerzo fijo por modelo o automático (`/chicle fijo`, `/chicle auto`), recomendación de máximo o ultracode en encargos muy grandes.

## 2.2

modos de ahorro y aviso cuando el límite va justo.

## 2.1

cuatro niveles de esfuerzo, comando `/chicle`, español e inglés.

