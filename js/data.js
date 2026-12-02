// Contenidos de Defensa MABEKA.
// Fuentes: «El Hilo Rojo de la programación» (El Método MABEKA · Libro VI), anexos I, II, VII, VIII, IX y fichas autonómicas;
// Tareas orales 1-4 (PD y PI) MABEKA 2026; Plan de trabajo de la exposición oral enero-junio 2027.

export const CONVOCATORIAS = [
  { id: 'murcia', n: 'Región de Murcia', min: 30, nota: 'Orden de 21/01/2026: defensa de la programación máx. 30 min; después, la unidad; debate 15 min. Guion de un folio por una cara. Sin aparatos electrónicos.' },
  { id: 'andalucia', n: 'Andalucía', min: 30, nota: 'Programación 30 min. Unidad 30 min. Guion A5 del tribunal (máx. 120 palabras).' },
  { id: 'aragon', n: 'Aragón', min: 20, nota: 'Programación 20 min, sin ejemplar ni material. Guion de una hoja A4.' },
  { id: 'canarias', n: 'Canarias', min: 15, nota: 'Programación 15 min, solo con el ejemplar. Guion de un folio solo con epígrafes.' },
  { id: 'cyl', n: 'Castilla y León', min: 30, nota: 'Programación máx. 30 min; unidad hasta completar 1 h. Guion de una cara.' },
  { id: 'clm', n: 'Castilla-La Mancha', min: 30, nota: 'Programación máx. 30 min; unidad hasta completar 1 h. Guion de una cara en folio sellado.' },
  { id: 'valencia', n: 'Comunitat Valenciana', min: 20, nota: 'Programación 20 min. SA 25 min. Preguntas 5 min. Guion de un folio por las dos caras.' },
  { id: 'extremadura', n: 'Extremadura', min: 30, nota: 'Programación 30 min, sin guion ni material.' },
  { id: 'galicia', n: 'Galicia', min: 20, nota: 'Plan 20 min. Programa 30 min. Debate 10 min. Guion de una página.' },
  { id: 'baleares', n: 'Illes Balears', min: 20, nota: 'Programación 20 min. Unidad 25 min. Guion de una cara A4.' },
  { id: 'madrid', n: 'Comunidad de Madrid', min: 20, nota: 'Programación 20 min. UPD 30 min. Guion de una cara A4.' },
  { id: 'navarra', n: 'Navarra', min: 30, nota: 'Programación 30 min. Unidad 30 min. Guion de 2 páginas.' },
  { id: 'ceuta', n: 'Ceuta y Melilla', min: 30, nota: 'Programación 30 min. Unidad 30 min. Guion de una cara.' },
  { id: 'otra', n: 'Otra / personalizado', min: 30, nota: 'Pon el tiempo que fije tu convocatoria.' }
];
export const CONV_AVISO = 'Datos de las convocatorias 2025-2026 (fichas autonómicas del libro). Compruébalo siempre con tus bases: si algo no coincide, mandan tus bases.';

// Bloques de la defensa (tareas orales MABEKA). t = minutos por defecto en una defensa completa de 30 min.
export const BLOQUES = {
  PD: [
    { id: 'ap', n: 'Apertura', t: 1, kw: 'saludo, qué presento, idea fuerza',
      ind: ['Frase de apertura memorizada, dicha sin mirar el papel.', 'En una frase: documento, etapa, contexto y número de unidades.'], chk: [] },
    { id: 'b1', n: '1 · Presentación, justificación, contextualización y estructura', t: 7, tarea: 1,
      kw: 'convocatoria, 12 UD, normativa, centro, aula, alumnado',
      ind: ['Presenta y justifica la programación didáctica con fundamentos psicopedagógicos, normativa estatal y autonómica vigente y bibliografía actualizada (0,3).',
        'Contextualiza con referencias a centro, aula, familias y necesidades específicas de apoyo educativo detectadas (0,3).',
        'Contextualiza al grupo de alumnos partiendo de la evaluación psicopedagógica (0,5).',
        'Estructura y organiza la programación con todos los apartados relacionados (0,1): acompaña el discurso con un índice o mapa mental.'],
      chk: ['Nombro la orden de convocatoria.', 'Presento el aula, el alumnado y nombro las 12 unidades didácticas.', 'LOMLOE, normativa de currículo e instrucciones de inicio de curso.', 'Definición de programar, con autor.', 'Resumen 2.1: características del centro.', 'Resumen 2.2: accesibilidad del centro (sin olvidar a la familia).', 'Resumen 2.3: entornos de aprendizaje (aula y alumnado).', 'Resumen 2.4: alumnado destinatario desde la evaluación psicopedagógica.'] },
    { id: 'b2', n: '2 · Adecuación de los elementos del currículo', t: 7, tarea: 2,
      kw: 'necesidad → objetivo → ODE → saber → criterio',
      ind: ['Selecciona y relaciona competencias, objetivos de etapa, saberes básicos y criterios de evaluación (1).'],
      chk: ['Uso como nexo la dimensión: «ahora pasaré a desarrollar la adecuación de los elementos del currículo…».', 'Defino los elementos (al principio o según van apareciendo).', 'Escribo en la pizarra un ejemplo memorizado de la cadena con mi NEE estrella.', 'Retomo la conexión y voy añadiendo los elementos que faltan.'] },
    { id: 'b3', n: '3 · Metodología', t: 7, tarea: 3,
      kw: 'principios, metodologías, espacio-tiempo, actividades, recursos DUA',
      ind: ['Establece principios y orientaciones metodológicas adecuadas a la etapa y a las características del grupo.', 'Diseña e implanta métodos pedagógicos, concretando actividades y recursos, según las características del grupo.'],
      chk: ['Principios metodológicos según la etapa (5.1) y documentos donde están (PAD, PPDD).', 'Metodologías específicas del grupo, con ejemplos concretos.', 'Organización del espacio y el tiempo (5.2): estructuración espacio-temporal, anticipación.', 'Tipos de actividades y recursos personales.', 'Secuencia: inicial, reto de la SA, desarrollo, producto final y evaluación (breve).', 'Recursos (TIC, Rueda DUA) nombrados desde la inclusión.'] },
    { id: 'b4', n: '4 · Evaluación', t: 6.5, tarea: 4,
      kw: 'momentos, procedimientos, técnicas, instrumentos, mejora, traslado',
      ind: ['Especifica los momentos, procedimientos, técnicas e instrumentos de evaluación del proceso de aprendizaje.', 'Establece mecanismos para evaluar los elementos de la programación y la usa como elemento de mejora.', 'Realiza una propuesta para trasladar la información de la evaluación a los implicados.'],
      chk: ['6.1 con la misma terminología que los criterios.', '6.2 y 6.3: evalúo los elementos expuestos (tareas 2 y 3); satisfacción de la familia aquí.', '6.4: cómo traslado la información.', 'Remito al tribunal a la página de mis tablas de evaluación.'] },
    { id: 'ci', n: 'Cierre', t: 1, kw: 'en resumen…, idea final, paso a la unidad',
      ind: ['Frase de cierre memorizada, dicha sin mirar el papel.', 'No termino con «espero sus preguntas»: el debate es al final de la unidad. Digo que paso a exponer la unidad.'], chk: [] }
  ],
  PI: [
    { id: 'ap', n: 'Apertura', t: 1, kw: 'saludo, qué presento, idea fuerza',
      ind: ['Frase de apertura memorizada, dicha sin mirar el papel.', 'En una frase: documento, etapa, contexto y número de unidades de actuación.'], chk: [] },
    { id: 'b1', n: '1 · Presentación, justificación, contextualización y estructura', t: 7, tarea: 1,
      kw: 'convocatoria, 12 UA, normativa, centro, aula, alumno',
      ind: ['Presenta y justifica el programa de intervención con fundamentos psicopedagógicos, normativa estatal y autonómica vigente y bibliografía actualizada (0,3).',
        'Contextualiza con referencias a centro, aula, familias y necesidades específicas de apoyo educativo detectadas (0,3).',
        'Contextualiza al alumno destinatario partiendo de la evaluación psicopedagógica (0,5).',
        'Estructura y organiza el programa con todos los apartados relacionados (0,1): acompaña el discurso con un índice o mapa mental.'],
      chk: ['Nombro la orden de convocatoria.', 'Presento el aula, el alumno y nombro las 12 unidades de actuación.', 'LOMLOE, normativa de currículo e instrucciones de inicio de curso.', 'Definición de programar, con autor.', 'Resumen 2.1: características del centro.', 'Resumen 2.2: accesibilidad del centro (sin olvidar a la familia).', 'Resumen 2.3: entornos de aprendizaje; el grupo donde está escolarizado mi alumno.', 'Resumen 2.4: alumno destinatario desde la evaluación psicopedagógica.'] },
    { id: 'b2', n: '2 · Adecuación de los elementos del programa', t: 7, tarea: 2,
      kw: 'NEE → OPI → ODE → contenido → criterio',
      ind: ['Selecciona y relaciona objetivos y contenidos coherentes con el análisis previo de necesidades.'],
      chk: ['Explico brevemente los objetivos de presencia (OPI-P) y mis funciones en los cinco ámbitos.', 'Uso como nexo la dimensión: «ahora pasaré a desarrollar la adecuación de los elementos…».', 'Escribo en la pizarra un ejemplo memorizado de la cadena con mi NEE estrella.', 'Retomo la conexión y voy añadiendo los elementos que faltan.'] },
    { id: 'b3', n: '3 · Metodología', t: 7, tarea: 3,
      kw: 'principios, metodologías, espacio-tiempo, actividades, recursos DUA',
      ind: ['Establece principios y orientaciones metodológicas adecuadas a la etapa y a las características del alumnado.', 'Diseña e implanta métodos pedagógicos, concretando actividades y recursos, según las características del alumno.'],
      chk: ['Principios metodológicos según la etapa (5.1) y documentos donde están (PAD, PPDD).', 'Metodologías (activas, específicas, cooperativas…) con ejemplos concretos.', 'Espacio y tiempo en el aula ordinaria del alumno (y en el aula de PT, si intervengo allí).', 'Tipos de actividades: motivación, conocimientos previos, refuerzo, desarrollo y evaluación.', 'Recursos (TIC, Rueda DUA) nombrados desde la inclusión.'] },
    { id: 'b4', n: '4 · Evaluación', t: 6.5, tarea: 4,
      kw: 'momentos, procedimientos, técnicas, instrumentos, mejora, traslado',
      ind: ['Especifica los momentos, procedimientos, técnicas e instrumentos de evaluación del proceso de aprendizaje.', 'Establece mecanismos para evaluar los elementos del programa y lo usa como elemento de mejora.', 'Realiza una propuesta para trasladar la información de la evaluación a los implicados.'],
      chk: ['6.1 con la misma terminología que los criterios.', '6.2 y 6.3: evalúo los elementos expuestos (tareas 2 y 3); satisfacción de la familia aquí.', '6.4: cómo traslado la información.', 'Remito al tribunal a la página de mis tablas de evaluación.'] },
    { id: 'ci', n: 'Cierre', t: 1, kw: 'en resumen…, idea final, paso a la unidad',
      ind: ['Frase de cierre memorizada, dicha sin mirar el papel.', 'No termino con «espero sus preguntas»: el debate es al final de la unidad. Digo que paso a exponer la unidad.'], chk: [] }
  ]
};

export const RECUERDA = ['Planteamiento original e innovador.', 'Vocabulario técnico y ajustado.', 'Fluidez verbal y transmisión motivadora y didáctica.', 'Argumentación realista y viable.', 'Grábate de pie, con la pizarra detrás, creando un mapa mental.'];

export const ERRORES_FRECUENTES = [
  'Di «aula de PT», no «aula de apoyo»: puede confundir al tribunal.',
  'Nombra el aula del grupo («aula de 4.º», «aula de 4 años»). «Aula de referencia» se usa para las aulas abiertas.',
  'Di «necesidades específicas de apoyo educativo» completo la primera vez, no solo las siglas.',
  'No repitas el diagnóstico del alumno en cada bloque: con decirlo un par de veces basta. Pierdes tiempo.',
  'Cuida el vocabulario: «estereotipias», no «estereotipas». Evita expresiones coloquiales.',
  'Usa los nombres actuales de los recursos y no nombres editoriales comerciales.',
  'Cuando des un ejemplo de tus tablas, remite al tribunal a la página donde están.',
  'No cambies el nombre de tu documento por los nervios: si es programación didáctica, dilo siempre igual.'
];

// Plan de trabajo de la exposición oral (enero-junio 2027)
export const PLAN_INICIO = '2027-01-11';
export const FASES = [
  { n: 0, t: 'Grabación inicial', ini: '2027-01-11', fin: '2027-01-24', que: 'Una exposición de 5 minutos en un simulacro con tus preparadoras. Es tu foto de partida: expón como lo haces ahora.', reglas: [], metas: [], extra: [] },
  { n: 1, t: 'Estructura del discurso', ini: '2027-01-25', fin: '2027-02-21',
    reglas: ['Usa siempre el mismo guion: apertura, apartados en el mismo orden y cierre.', 'Aprende la frase de apertura palabra por palabra. Dila sin mirar el papel.', 'Aprende la frase de cierre palabra por palabra. Dila sin mirar el papel.', 'Empieza cada apartado con una frase de enlace. Ejemplo: «A continuación, explicaré…».'],
    porque: 'El tribunal puntúa que la exposición esté ordenada. Con un guion fijo, sabes en todo momento qué viene después.',
    metas: ['Dices la apertura y el cierre sin mirar el papel.', 'Usas una frase de enlace en todos los cambios de apartado.'],
    extra: ['minuto', 'tarjeta'], frase: 'Quien sabe por dónde va, habla tranquilo.' },
  { n: 2, t: 'Voz y ritmo', ini: '2027-02-22', fin: '2027-03-21',
    reglas: ['Haz una pausa de 2 segundos al terminar cada apartado. Cuenta «uno, dos» en tu cabeza.', 'Cuando no sepas qué decir, haz una pausa en silencio. No digas «eh», «pues», «entonces» ni «bueno».', 'Habla con el volumen necesario para que te oiga una persona sentada a 4 metros.'],
    porque: 'Las pausas ayudan al tribunal a seguir tu exposición. Las muletillas repetidas dan sensación de inseguridad.',
    metas: ['Haces una pausa en todos los cambios de apartado.', 'Dices 5 muletillas o menos en 3 minutos.'],
    extra: ['respira', 'marcas', 'trabalenguas'], frase: 'Un silencio de dos segundos dice más que diez «eh».' },
  { n: 3, t: 'Mirada al tribunal', ini: '2027-03-29', fin: '2027-04-25',
    reglas: ['Reparte la mirada siempre en el mismo orden: izquierda, centro, derecha. Unos 3 segundos a cada uno. En las prácticas grabadas, mira a la cámara.', 'Si mirar a los ojos te resulta incómodo, mira a la frente o entre las cejas. Desde el tribunal se ve igual.', 'Mira el papel solo al cambiar de apartado, para ver cuál es el siguiente.'],
    porque: 'El tribunal interpreta que te diriges a él cuando le miras. Si lees, interpreta que no dominas el contenido.',
    metas: ['Miras a la cámara (al tribunal) 10 veces o más en 3 minutos.', 'No lees el papel más de 5 segundos seguidos.'],
    extra: ['posits', 'publico'], frase: 'Mirar a la frente o entre las cejas es igual de válido.' },
  { n: 4, t: 'Postura y manos', ini: '2027-04-26', fin: '2027-05-23',
    reglas: ['Antes de empezar, pies separados a la altura de los hombros. No camines durante la exposición.', 'Posición inicial de las manos: juntas, a la altura de la cintura.', 'Cuando enumeres («en primer lugar», «en segundo lugar»), marca el número con los dedos.', 'Cuando termines un gesto, vuelve a la posición inicial.', 'Si usas pizarra, señálala al cambiar de apartado y vuelve después a la posición inicial.', 'No toques el pelo, la ropa ni el bolígrafo mientras hablas.'],
    porque: 'Una postura estable y unos gestos que acompañan al contenido transmiten seguridad al tribunal.',
    metas: ['Empiezas y terminas en la posición inicial.', 'Marcas con los dedos todas las enumeraciones.', 'Cero gestos de tocarte el pelo, la ropa o el bolígrafo en 3 minutos.'],
    extra: ['sinsonido', 'ancla'], frase: 'Tu cuerpo también expone. Que diga lo mismo que tus palabras.' },
  { n: 5, t: 'Exposición completa y simulacros', ini: '2027-05-24', fin: '2027-06-20',
    reglas: ['Exposiciones largas cumpliendo a la vez las reglas de las fases 1, 2, 3 y 4.', 'Opción A: tu programación completa con el tiempo de la convocatoria y la contextualización de tu unidad.', 'Opción B: un supuesto práctico oral y un tema completo, de 10 minutos cada uno.', 'Ensaya siempre con cronómetro: terminar antes de tiempo o pasarte también cuenta.'],
    porque: 'El día del examen no improvisas: repites lo que ya has entrenado.',
    metas: ['Terminas dentro del tiempo, con un margen de 1 minuto como máximo.', 'Cumples la meta de cada fase en al menos 3 de los 4 aspectos.'],
    extra: ['sorpresa', 'publico2', 'rutina'], frase: 'El día del examen no improvisas: repites lo que ya has entrenado.' }
];

// Semanas del plan. s = segundos de la grabación; tipo: 'sim' simulacro con las preparadoras, 'ent' entrega de tarea.
export const SEMANAS = [
  { w: 1, ini: '2027-01-11', f: 0, A: ['sim', 'Simulacro inicial con tus preparadoras (5 min). Esta semana entregas la Tarea 2: su vídeo (tu centro, 2 min) va en la tarea.', 300], B: ['sim', 'Simulacro inicial (5 min): preséntate como maestra o maestro de PT y explica cómo trabajas con tu alumnado.', 300] },
  { w: 2, ini: '2027-01-18', f: 0, A: ['ref', 'Refuerzo T2 · La accesibilidad de tu centro: entornos, materiales y apoyos.', 120], B: ['ref', 'El mismo contenido del simulacro, grabado en casa.', 180] },
  { w: 3, ini: '2027-01-25', f: 1, A: ['ref', 'Refuerzo T2 · Familias e instituciones que colaboran.', 120], B: ['ref', 'Integración e inclusión: en qué se diferencian, con un ejemplo de aula.', 180] },
  { w: 4, ini: '2027-02-01', f: 1, A: ['ent', 'ENTREGA TAREA 3 · Tu alumno/a o grupo desde la evaluación psicopedagógica (2-3 min).', 150], B: ['ref', 'El DUA: sus tres principios, con un ejemplo de cada uno.', 180] },
  { w: 5, ini: '2027-02-08', f: 1, A: ['ref', 'Refuerzo T3 · Tus NEE: cada NEE con su barrera y su fortaleza.', 120], B: ['ref', 'Las funciones del maestro o la maestra de PT.', 180] },
  { w: 6, ini: '2027-02-15', f: 1, A: ['ref', 'Refuerzo T3 · Tu aula: el aula de referencia y la de apoyo, o tu AAE o aula de CEE.', 120], B: ['ref', 'El ACNEAE: qué es y qué alumnado incluye según la LOMLOE.', 180] },
  { w: 7, ini: '2027-02-22', f: 2, A: ['ref', 'Refuerzo T1 · Tu programación en una frase (30 s) y tu apertura (1-2 min), sin mirar el papel.', 120], B: ['ref', 'Un tema del temario (1): la introducción. Elige un tema y mantenlo las semanas 7, 8 y 9.', 180] },
  { w: 8, ini: '2027-03-01', f: 2, A: ['ent', 'ENTREGA TAREA 4 · Recorrido por los documentos (1-2 min) y tarea oral 1 completa (6-7 min).', 420], B: ['ref', 'El mismo tema (2): un epígrafe explicado con un ejemplo.', 180] },
  { w: 9, ini: '2027-03-08', f: 2, A: ['ref', 'Refuerzo T4 · Tu horario y tus agrupamientos.', 120], B: ['ref', 'El mismo tema (3): la conclusión y la normativa que lo sostiene.', 180] },
  { w: 10, ini: '2027-03-15', f: 2, A: ['ref', 'Refuerzo T4 · Tarea oral 1 otra vez (6-7 min), con cronómetro y sin cortes.', 420], B: ['ref', 'Un caso: un alumno con TEA en el aula ordinaria y 3 medidas para él.', 180] },
  { w: 11, ini: '2027-03-29', f: 3, A: ['ref', 'Refuerzo T1 · Justificación: por qué este documento, para quién y con qué currículo.', 180], B: ['ref', 'Supuesto práctico oral: lee un caso que te damos y explica 3 medidas.', 180] },
  { w: 12, ini: '2027-04-05', f: 3, A: ['ent', 'ENTREGA TAREA 5 · Tarea oral 2: tu NEE estrella de principio a fin (6-7 min).', 420], B: ['ref', 'La coordinación: cómo trabajas con la tutora o el tutor, el AL, el equipo de orientación y la familia.', 180] },
  { w: 13, ini: '2027-04-12', f: 3, A: ['ref', 'Refuerzo T5 · Un hilo completo: una NEE, su objetivo, su competencia, su criterio y su saber.', 120], B: ['ref', 'Una metodología: aprendizaje cooperativo, TEACCH u otra que conozcas.', 180] },
  { w: 14, ini: '2027-04-19', f: 3, A: ['ref', 'Refuerzo T5 · Tus habilidades, HHEE o HHCA: cuáles y por qué.', 120], B: ['ref', 'Cómo evalúas a un alumno o alumna con NEE.', 180] },
  { w: 15, ini: '2027-04-26', f: 4, A: ['ref', 'Refuerzo T1 · Tres normas y para qué las usas: número, fecha y apartado en el que las citas.', 120], B: ['ref', 'Un material manipulativo: explícalo con el material en la mano.', 180] },
  { w: 16, ini: '2027-05-03', f: 4, A: ['ent', 'ENTREGA TAREA 6 · Tarea oral 3: la defensa de tu metodología (6-7 min).', 420], B: ['ref', 'La pizarra como mapa: dibuja el esquema de un tema mientras lo explicas.', 180] },
  { w: 17, ini: '2027-05-10', f: 4, A: ['ref', 'Refuerzo T6 · Tu actividad DUA paso a paso, con el material en la mano si lo tienes.', 180], B: ['ref', 'Una actividad DUA paso a paso.', 180] },
  { w: 18, ini: '2027-05-17', f: 4, A: ['ref', 'Refuerzo T6 · Un día en tu aula: espacios, tiempos y recursos.', 120], B: ['preg', 'Preguntas sorpresa: otra persona te hace 3 preguntas y respondes en 1 minuto cada una.', 180] },
  { w: 19, ini: '2027-05-24', f: 5, A: ['ent', 'ENTREGA TAREA 7 · Tarea oral 4: la defensa de tu evaluación (6-7 min).', 420], B: ['ref', 'Supuesto práctico oral completo.', 600] },
  { w: 20, ini: '2027-05-31', f: 5, A: ['sim', 'Simulacro 1 con tus preparadoras: tu programación completa (Tareas 1 a 7).', 1800], B: ['sim', 'Simulacro 1 con tus preparadoras: supuesto práctico oral.', 600] },
  { w: 21, ini: '2027-06-07', f: 5, A: ['ref', 'Refuerzo T7 · Un instrumento tuyo y cómo informas a la familia.', 180], B: ['ref', 'Un tema completo explicado, con pizarra.', 600] },
  { w: 22, ini: '2027-06-14', f: 5, A: ['sim', 'Simulacro 2 con tus preparadoras. ENTREGA TAREA 8: contextualiza una unidad, de la 2 a la 11 (4 min).', 240], B: ['sim', 'Simulacro 2 con tus preparadoras: tema o supuesto, a sorteo.', 600] }
];

export const RUTINA = [
  'Elige un día fijo de la semana para la práctica.',
  'Mira qué te toca grabar esa semana.',
  'Prepara la exposición con la duración que marque tu guía (si no marca ninguna, 3 minutos).',
  'Grábate en vídeo de pie, con el móvil a 2 metros, a la altura de tus ojos, y que se te vea de las rodillas hacia arriba. El móvil es el tribunal.',
  'Mira tu vídeo y rellena la hoja de autoevaluación: solo los indicadores de tu fase.',
  'Haz el ejercicio extra de tu fase otro día de la semana (10 minutos).',
  'Sube el vídeo y la hoja a Classroom antes del domingo a las 22:00.'
];

export const ANTES_GRABAR = ['Móvil en horizontal, a 2 metros y a la altura de tus ojos.', 'Que se te vea de las rodillas hacia arriba, con la pizarra detrás si la tarea la pide.', 'Luz de frente, no detrás de ti.', 'Reloj visible y guion permitido por tu convocatoria (solo palabras clave).', 'Sillas delante, como si fueran el tribunal.', 'De pie, en la posición inicial: pies a la altura de los hombros y manos juntas a la cintura.'];

// Rúbrica de la defensa (anexo II). Peso sobre 10. Niveles 4..1.
export const RUBRICA = [
  { n: 'Contexto y caso', p: 2, d: ['Caso y evaluación psicopedagógica claros, unidos a las decisiones', 'Caso claro, poco relacionado', 'Contexto general, caso difuso', 'Sin caso'] },
  { n: 'Relación de elementos', p: 2.5, d: ['Cadena en la pizarra con la NEE estrella', 'Cadena completa sin ejemplo', 'Elementos enumerados', 'Elementos confusos o ausentes'] },
  { n: 'Metodología y DUA', p: 2, d: ['DUA con ejemplos de aula y líneas con todos los agentes', 'DUA explicado en general', 'Principios sin ejemplos', 'Sin metodología de PT'] },
  { n: 'Evaluación', p: 1.5, d: ['Momentos, instrumentos, práctica docente y traslado', 'Falta un elemento', 'Solo instrumentos', 'No se trata'] },
  { n: 'Comunicación', p: 1.5, d: ['Voz, mirada y vocabulario técnico; guion solo de apoyo', 'Buena, con lectura puntual', 'Lectura frecuente o muletillas', 'Lee el guion'] },
  { n: 'Tiempo', p: 0.5, d: ['Cada bloque en su minuto', 'Desvío de 1 o 2 minutos', 'Un bloque sin tratar', 'Fuera de tiempo'] }
];

export const PASADAS = [
  { n: 1, t: 'Imagen (sin sonido)', f: 'Mirada a todo el tribunal · postura · manos · pizarra · veces que miras el guion', modo: 'mute',
    taps: [['mira', 'Miro al tribunal'], ['papel', 'Miro el papel'], ['toque', 'Me toco pelo, ropa o boli'], ['dedos', 'Enumero con los dedos'], ['pizarra', 'Señalo la pizarra']] },
  { n: 2, t: 'Voz (sin imagen)', f: 'Ritmo · pausas entre bloques · volumen · muletillas · vocabulario técnico', modo: 'audio',
    taps: [['mul', 'Muletilla'], ['pausa', 'Buena pausa'], ['rapido', 'Voy demasiado rápido'], ['bajo', 'Se me oye poco']] },
  { n: 3, t: 'Contenido (completo)', f: 'Bloques · minutos de cada uno · NEE estrella en cada bloque · cierre', modo: 'full',
    taps: [['enlace', 'Frase de enlace'], ['nee', 'Nombro la NEE estrella'], ['pagina', 'Remito a una página'], ['error', 'Error de contenido']] }
];

// Anexo VII · Banco para la defensa
export const EXPRESIONES = [
  ['Apertura', ['«Les presento un… para… en…»', '«Todo el documento parte de una idea:…»', '«Voy a mostrarles, en primer lugar,… y, por último,…»']],
  ['Pasar de bloque', ['«Una vez presentado el caso, voy a mostrar cómo sus necesidades se convierten en objetivos.»', '«Con los objetivos claros, la pregunta es cómo los trabajo en el aula.»', '«Queda la parte que cierra el círculo: cómo sé si funciona.»']],
  ['Usar la pizarra', ['«Lo escribo aquí, en el centro, porque todo sale de esta necesidad.»', '«Como ven en esta rama,…»', '«Si unimos las cuatro ramas, aparece el hilo que recorre el plan.»']],
  ['Remitir al documento', ['«Lo tienen desarrollado en la página…»', '«En la tabla de la página… aparece la relación completa.»']],
  ['Nombrar la NEE estrella', ['«Vuelvo a la necesidad de anticipar de mi alumno, porque aquí se concreta así:…»']],
  ['Cierre', ['«En resumen, el plan responde a… con… y lo evalúo con…»', '«Si tuviera que quedarme con una idea, sería esta:…»', '«Muchas gracias por su atención.»']],
  ['Si te quedas en blanco', ['Mira tu mapa en la pizarra, nombra la rama en la que estás y di la primera palabra clave: «Estaba en la metodología; el primer principio es…»']],
  ['Si no sabes una respuesta', ['«No lo tengo previsto en el documento, pero en mi centro lo resolvería así:…»']]
];

export const PAR = 'Método P.A.R.: primero el Principio, después la Aplicación a tu caso y, si hace falta, la Referencia normativa. Nunca al revés.';

export const DIEZ = [
  ['¿Por qué ha elegido este contexto?', 'Justificación', 'Lo que te permite mostrar como PT y su coherencia con el caso: «Me permite mostrar el apoyo dentro del aula, que es…»'],
  ['¿Por qué saca al alumno del aula en esa sesión?', 'Justificación', 'Para qué objetivo, cuánto tiempo y cómo vuelve eso al grupo. La inclusión no prohíbe salir: pide una buena razón.'],
  ['¿Cómo se coordina con la tutora?', 'Coordinación', 'Quién, cuándo y con qué instrumento compartido: «Una sesión semanal, con la agenda de la semana y un registro común».'],
  ['¿Cómo sabe que su programación funciona?', 'Evaluación', 'Tus dos indicadores y qué cambiarías si no se cumplen.'],
  ['¿Qué haría si el alumno no avanza en este objetivo?', 'Variación', 'Revisar barreras, ajustar apoyos y temporalización, coordinarte con orientación, sin cambiar el principio.'],
  ['¿Cómo participan las familias?', 'Concreción', 'Información, colaboración y continuidad en casa, con un ejemplo concreto de tu caso.'],
  ['¿Qué medidas DUA aplica en esta unidad?', 'Concreción', 'Una medida por principio: implicación, representación, acción y expresión, con la actividad concreta.'],
  ['¿Y si el alumno tuviera además una discapacidad motora?', 'Variación', 'Mantén el razonamiento y ajusta la accesibilidad física y los medios de expresión.'],
  ['¿Qué normativa respalda esta decisión?', 'Referencia', 'Principio, aplicación y, al final, la norma estatal y la autonómica: nunca al revés.'],
  ['¿Qué cambiaría de su programación?', 'Reflexión', 'Una mejora real y concreta, apoyada en tu evaluación de la práctica docente.']
];

export const BATERIA = [
  ['A', 'El contexto y el caso', ['¿Por qué ha elegido este centro y esta modalidad de escolarización?', '¿Qué datos del contexto han condicionado más sus decisiones?', '¿Cómo se han identificado las necesidades del alumno? ¿Quién participa en su evaluación psicopedagógica?', '¿Cuál es la principal barrera que encuentra en su aula? ¿Y su principal fortaleza?', '¿Qué cambiaría si el alumno estuviera escolarizado en un centro de Educación Especial?', '¿Cómo se concreta la accesibilidad cognitiva en su centro?']],
  ['B', 'Los elementos curriculares', ['¿De qué necesidad sale este objetivo?', '¿Con qué criterio comprueba que se consigue el objetivo número…?', '¿Por qué trabaja habilidades específicas además del currículo?', '¿Cómo relaciona las competencias clave con las necesidades del alumno?', '¿Por qué toma como referencia el currículo de otra etapa o de otro curso?', '¿Qué diferencia hay entre un objetivo de presencia y uno de aprendizaje?']],
  ['C', 'La metodología y el DUA', ['¿Qué medida DUA de su programación considera más importante y por qué?', '¿En qué se diferencia el DUA de una adaptación curricular?', '¿Por qué ha elegido esta metodología específica?', '¿Cómo organiza el espacio y el tiempo para este alumno?', '¿Qué recursos digitales utiliza y para qué barrera?', '¿Cómo garantiza que el alumno participa en las actividades de su grupo?']],
  ['D', 'La organización de los apoyos', ['¿Por qué presta el apoyo dentro del aula? ¿Por qué, en otras sesiones, fuera?', '¿Con qué criterio decide los agrupamientos?', '¿Cuántas sesiones de apoyo recibe el alumno y por qué esas?', '¿Qué hace usted mientras la tutora explica al grupo?']],
  ['E', 'La coordinación y las familias', ['¿Cómo se coordina con la tutora: cuándo, cada cuánto y con qué instrumento?', '¿Qué papel tienen otros profesionales, como la maestra de Audición y Lenguaje?', '¿Cómo participan las familias? ¿Qué haría si la familia no colabora?', '¿Cómo asesora al profesorado en la aplicación del DUA?', '¿Con qué servicios externos se coordina y para qué?']],
  ['F', 'La evaluación', ['¿Cómo sabe que su programación funciona?', '¿Qué instrumentos usa y por qué esos?', '¿Cómo informa a la familia del progreso de su hijo?', '¿Cómo evalúa a un alumno que no se comunica oralmente?', '¿Qué haría si a mitad de curso el alumno no avanza?', '¿Cómo evalúa su propia práctica docente?']],
  ['G', 'La unidad expuesta', ['¿Por qué ha elegido esta unidad entre las tres?', '¿Cómo se relaciona con el resto de la programación?', '¿Qué haría si esta actividad no funcionara en el aula?', '¿Cómo la adaptaría a otro alumno del grupo con otras necesidades?', '¿Cómo sabe que el alumno ha aprendido lo que se proponía?', '¿Cómo se distribuyen las sesiones de la situación de aprendizaje?']],
  ['H', 'Variaciones e hipótesis', ['¿Y si el alumno tuviera además una discapacidad motora, visual o auditiva?', '¿Y si llegara a mitad de curso un alumno nuevo con necesidades educativas especiales?', '¿Y si se redujeran sus sesiones de apoyo?', '¿Y si tuviera que trabajar en un escenario no presencial?', '¿Qué haría ante una conducta disruptiva durante la sesión?']],
  ['I', 'La normativa', ['¿Qué normativa respalda esta decisión?', '¿Qué cambió la LOMLOE en la respuesta al alumnado con necesidades educativas especiales?', '¿Qué dice la normativa de su comunidad sobre la organización de los apoyos?', '¿Qué aportan las pautas DUA en su versión 3.0?']],
  ['J', 'La reflexión profesional', ['¿Qué cambiaría de su programación?', '¿Qué parte le ha resultado más difícil de diseñar?', '¿Qué aporta la maestra de Pedagogía Terapéutica a un centro?', '¿Cómo entiende la inclusión educativa?']]
];

export const MITOS = [
  ['«Hay que aprenderse la defensa de memoria.»', 'Una defensa memorizada se cae con una interrupción o un despiste.', 'Memoriza los dos primeros minutos y la estructura; lo demás, entiéndelo.'],
  ['«Cuanta más normativa cite, mejor.»', 'Citar mucho suele delatar inseguridad. El tribunal quiere ver cómo justificas decisiones.', 'Responde con el Método P.A.R.: principio, aplicación y, al final, referencia.'],
  ['«El tribunal ya ha leído mi programación, así que basta con resumirla.»', 'La defensa sirve para conocer a la maestra que hay detrás, sus decisiones y sus porqués.', 'Cuenta por qué decidiste cada cosa, con tu caso como hilo.'],
  ['«Leer un poco el guion no se nota.»', 'Se nota, y resta en comunicación.', 'Lleva palabras clave o un mapa mental, nunca frases.'],
  ['«Si el tribunal no me mira o no reacciona, lo estoy haciendo mal.»', 'Es normal que escriban, que no reaccionen o que no te miren todo el tiempo. Están evaluando.', 'No interpretes caras; sigue tu plan.'],
  ['«Si me equivoco, está todo perdido.»', 'Un error corregido con naturalidad apenas pesa. Lo que pesa es bloquearse.', 'Corrige con una frase y sigue.'],
  ['«Hay que llenar todo el tiempo hablando sin parar.»', 'Las pausas ayudan al tribunal a seguirte. Y cerrar bien vale más que llegar justa.', 'Pausa entre bloques y ten preparado tu cierre de emergencia.'],
  ['«La unidad se elige en el momento, según lo que creo que gustará.»', 'La hora de preparación no da para aprender una unidad, solo para ordenarla.', 'Decide antes el orden de preferencia de tus unidades.'],
  ['«Con ensayar el último mes es suficiente.»', 'Hablar bien en público tarda más en salir que escribir. Se entrena con práctica repetida.', 'Ensaya desde el primer apartado que cierres.'],
  ['«Grabarme la voz es suficiente.»', 'El tribunal te ve: mirada, manos, pizarra y guion.', 'Grábate en vídeo y revisa en tres pasadas.'],
  ['«Las preguntas del tribunal son trampas.»', 'Son la ocasión de demostrar que entiendes lo que has escrito.', 'Escucha entera la pregunta, haz una pausa y responde breve.'],
  ['«Los nervios me van a bloquear.»', 'Los nervios son normales y se pueden gestionar. Interpretarlos como energía ayuda.', 'Ritual corto, respiración y un plan para cada imprevisto.']
];

export const DIA_EXAMEN = [
  ['La víspera', ['Repaso solo el mapa mental, los primeros dos minutos, el orden de mis unidades y mi matriz de criterios.', 'Un único ensayo completo, nunca por la noche.', 'Cierre de emergencia memorizado.', 'Ruta, tiempo y margen comprobados. Ropa elegida.', 'A dormir a mi hora.']],
  ['La mochila', ['DNI y citación.', 'Bolígrafos del color exigido, y de repuesto.', 'Reloj analógico.', 'Ejemplar de la programación, si está permitido.', 'Material de la unidad: solo el permitido, en su funda.', 'Rotuladores, si se permite llevarlos.', 'Agua, algo de comer y una chaqueta.']],
  ['La mañana', ['Desayuno de siempre.', 'Llego entre 30 y 45 minutos antes.', 'Me aparto del pasillo y hago mi ritual corto: mapa en 90 segundos y primeros dos minutos.', 'Tres respiraciones lentas antes de entrar.']],
  ['Delante del tribunal', ['Saludo y digo en una frase qué voy a defender.', 'Coloco el reloj a la vista.', 'Uso la pizarra para la cadena de elementos.', 'Nombro el caso en cada bloque.', 'Cierro con la frase final y entrego el guion si se pide.']]
];

export const MATERIAL = ['¿Lo permiten mis bases, para la preparación y para la exposición? (En Murcia: nada electrónico.)', '¿Demuestra algo que puntúa?', '¿Lo saco, lo enseño y lo guardo en menos de un minuto?', '¿Se ve bien desde la mesa del tribunal, a tres o cuatro metros?', '¿Mi exposición sigue funcionando si al final no puedo usarlo?'];

export const TEMAS_MINUTO = ['Cómo llegar a tu colegio', 'Tu receta favorita', 'Tu última película', 'Cómo preparas la mochila', 'Tu lugar favorito de Murcia', 'Cómo organizas tu semana de estudio', 'Un juego de tu infancia', 'Cómo plantar una planta', 'Tu último viaje', 'Cómo hacer un café', 'Tu libro favorito', 'Cómo se juega a tu deporte favorito'];

export const TRABALENGUAS = ['Tres tristes tigres tragaban trigo en un trigal.', 'El perro de San Roque no tiene rabo porque Ramón Ramírez se lo ha cortado.', 'Pablito clavó un clavito. ¿Qué clavito clavó Pablito?', 'Como poco coco como, poco coco compro.', 'Pepe Pecas pica papas con un pico; con un pico pica papas Pepe Pecas.', 'Erre con erre, cigarro; erre con erre, barril. Rápido ruedan los carros cargados de azúcar del ferrocarril.'];

export const MULETILLAS = ['eh', 'ehm', 'em', 'mmm', 'pues', 'bueno', 'entonces', 'vale', 'o sea', 'digamos', 'en plan', 'básicamente', 'este'];
export const ENLACES = ['a continuación', 'seguidamente', 'en primer lugar', 'en segundo lugar', 'en tercer lugar', 'por último', 'para terminar', 'para finalizar', 'en resumen', 'pasaré a', 'paso a', 'voy a explicar', 'explicaré', 'una vez presentado', 'una vez', 'ahora pasaremos', 'ahora pasaré', 'continuando con', 'con los objetivos claros', 'queda la parte', 'en cuanto a', 'respecto a'];
