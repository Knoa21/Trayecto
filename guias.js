// Guías de repaso de Trayecto, una por tema. Cada sección: h (título), t (explicación), ej (ejemplos [inglés, español]).
window.GUIAS = {
  "past-simple": {
    title: "Past simple",
    intro: "Se usa para acciones terminadas en un momento del pasado que ya se cerró: ayer, la semana pasada, en 2019, hace dos días. Si el momento está cerrado, va past simple, aunque en español a veces digamos \"he hecho\".",
    sections: [
      { h: "Cómo se forma", t: "Verbos regulares: agrega -ed (work → worked, live → lived, study → studied, stop → stopped). Los irregulares tienen forma propia y hay que aprenderlos: go → went, see → saw, have → had, get → got, make → made, take → took, buy → bought, think → thought, leave → left.", ej: [["I worked late yesterday.", "Trabajé hasta tarde ayer."], ["We went to the beach last summer.", "Fuimos a la playa el verano pasado."]] },
      { h: "Negación y preguntas con did", t: "Para negar o preguntar se usa did / didn't, y el verbo vuelve a su forma base. Nunca se usa did con el verbo en pasado: es \"didn't go\", no \"didn't went\".", ej: [["I didn't see the email.", "No vi el correo."], ["Did you call him?", "¿Lo llamaste?"], ["When did you start?", "¿Cuándo empezaste?"]] },
      { h: "Palabras que lo delatan", t: "yesterday, last (week, month, year), ago, in + año, when I was…, that day. Si una de estas aparece, casi siempre va past simple.", ej: [["I met her two years ago.", "La conocí hace dos años."], ["She called me last night.", "Me llamó anoche."]] },
      { h: "Errores típicos de hispanohablantes", t: "1) Usar present perfect con un momento terminado: \"I have seen him yesterday\" está mal; es \"I saw him yesterday\". 2) Poner el verbo en pasado después de did: \"Did you went?\" está mal; es \"Did you go?\". 3) Olvidar el pasado en la narración: si cuentas una historia, todos los verbos van en pasado.", ej: [["I saw him yesterday. (no: I have seen him yesterday)", "Lo vi ayer."], ["Did you go? (no: Did you went?)", "¿Fuiste?"]] }
    ]
  },
  "present-perfect": {
    title: "Present perfect",
    intro: "Conecta el pasado con el presente. Se usa cuando no importa cuándo pasó algo, cuando algo sigue hasta hoy o cuando su resultado importa ahora. Se forma con have / has + participio.",
    sections: [
      { h: "Cómo se forma", t: "I / you / we / they + have; he / she / it + has; después va el participio (worked, been, seen, done, written, gone). Contracciones: I've, she's, we've. Negación: haven't / hasn't. Pregunta: Have you…? / Has she…?", ej: [["I've finished the report.", "Terminé el informe (y ya está listo)."], ["She hasn't arrived yet.", "Todavía no llega."]] },
      { h: "1. Experiencias de vida (sin decir cuándo)", t: "Con ever (alguna vez) y never (nunca). Si dices cuándo, cambia a past simple.", ej: [["Have you ever been to London?", "¿Has estado alguna vez en Londres?"], ["I've never tried sushi.", "Nunca he probado sushi."], ["I went to London in 2019.", "Fui a Londres en 2019 (con fecha: past simple)."]] },
      { h: "2. Algo que empezó antes y sigue hoy: for y since", t: "Aquí el español usa \"llevo\" o el presente (\"vivo aquí hace 5 años\"), pero el inglés usa present perfect. For va con duración (for five years, for two weeks). Since va con el punto de inicio (since 2015, since Monday, since I was a kid).", ej: [["I've worked here for five years.", "Llevo cinco años trabajando aquí."], ["We've known each other since 2015.", "Nos conocemos desde 2015."], ["How long have you lived in Santiago?", "¿Hace cuánto vives en Santiago?"]] },
      { h: "3. Resultado ahora, y las palabras just, already, yet", t: "just = recién; already = ya (en afirmaciones); yet = todavía / ya (al final, en negaciones y preguntas).", ej: [["I've just eaten.", "Acabo de comer."], ["I've already sent it.", "Ya lo envié."], ["Have you finished yet?", "¿Ya terminaste?"]] },
      { h: "Errores típicos de hispanohablantes", t: "1) \"I live here for five years\" está mal: si sigue hasta hoy, es \"I've lived here for five years\". 2) \"I have seen it yesterday\" está mal: con un momento terminado va past simple. 3) Confundir since y for: since + inicio, for + duración.", ej: [["I've lived here for five years. (no: I live here for five years)", "Vivo aquí hace cinco años."]] }
    ]
  },
  "conditionals": {
    title: "Condicionales",
    intro: "Hay cuatro tipos según qué tan real o posible es la situación. La regla de oro: después de if casi nunca va will ni would.",
    sections: [
      { h: "Condicional 0: verdades generales", t: "If + presente, presente. Para cosas que siempre pasan.", ej: [["If you heat ice, it melts.", "Si calientas hielo, se derrite."]] },
      { h: "Condicional 1: algo posible en el futuro", t: "If + presente, will + verbo. Aunque hables del futuro, después de if va presente.", ej: [["If it rains, we'll stay home.", "Si llueve, nos quedaremos en casa."], ["I'll call you if I have news.", "Te llamo si tengo noticias."]] },
      { h: "Condicional 2: situación imaginaria", t: "If + pasado, would + verbo. Es imaginario o poco probable. Con to be se usa were para todas las personas: If I were you…", ej: [["If I had more time, I would study every day.", "Si tuviera más tiempo, estudiaría todos los días."], ["If I were you, I'd ask for a raise.", "Yo que tú, pediría un aumento."]] },
      { h: "Condicional 3: el pasado que no ocurrió", t: "If + had + participio, would have + participio. Para arrepentimientos o cosas que ya no se pueden cambiar.", ej: [["If I had studied, I would have passed.", "Si hubiera estudiado, habría aprobado."], ["I'd have called you if I'd known.", "Te habría llamado si hubiera sabido."]] },
      { h: "Errores típicos de hispanohablantes", t: "1) Poner will después de if: \"If it will rain\" está mal. 2) Poner would en las dos partes: \"If I would have money, I would buy it\" está mal; es \"If I had money…\". 3) Al hablar rápido, 'd puede ser had o would: \"If I'd known\" = had; \"I'd have called\" = would.", ej: [["If I had money, I would buy it. (no: If I would have money)", "Si tuviera dinero, lo compraría."]] }
    ]
  },
  "prepositions": {
    title: "Preposiciones",
    intro: "No siempre se traducen palabra por palabra. Lo mejor es aprender combinaciones fijas: tiempo y lugar con in / on / at, y verbos o adjetivos que van con una preposición específica.",
    sections: [
      { h: "Tiempo: in, on, at", t: "at = hora exacta y momentos (at 9 a.m., at night, at the weekend en inglés británico). on = días y fechas (on Monday, on May 5th, on my birthday). in = meses, años, estaciones y partes del día (in July, in 2020, in summer, in the morning).", ej: [["The meeting is on Monday at 9.", "La reunión es el lunes a las 9."], ["I was born in 1990.", "Nací en 1990."]] },
      { h: "Lugar: in, on, at", t: "in = dentro de un espacio (in the car, in Santiago, in the box). on = sobre una superficie (on the table, on the wall, on the bus). at = un punto o lugar concreto (at the office, at the airport, at home).", ej: [["The keys are on the table.", "Las llaves están en la mesa."], ["I'm at the office.", "Estoy en la oficina."]] },
      { h: "Combinaciones fijas que más fallan", t: "depend on (no \"of\"), good at, interested in, married to, afraid of, wait for, arrive at / in (nunca \"arrive to\"), listen to, think about / of, responsible for.", ej: [["It depends on the weather.", "Depende del clima."], ["She's good at math.", "Es buena para las matemáticas."], ["I'm waiting for the bus.", "Estoy esperando la micro."]] },
      { h: "Errores típicos de hispanohablantes", t: "1) \"depend of\" por calco del español. 2) \"arrive to\": es arrive at (lugar concreto) o arrive in (ciudad o país). 3) \"married with\": es married to. 4) Olvidar for en wait for.", ej: [["We arrived at the airport. (no: arrived to)", "Llegamos al aeropuerto."]] }
    ]
  },
  "reported": {
    title: "Estilo indirecto (reported speech)",
    intro: "Sirve para contar lo que otra persona dijo. Normalmente los tiempos verbales retroceden un paso hacia el pasado.",
    sections: [
      { h: "El tiempo retrocede un paso", t: "presente → pasado (is → was); present perfect → past perfect (has seen → had seen); pasado → past perfect (saw → had seen); will → would; can → could.", ej: [["\"I'm tired.\" → He said he was tired.", "Dijo que estaba cansado."], ["\"I'll call you.\" → She said she would call me.", "Dijo que me llamaría."]] },
      { h: "Say o tell", t: "tell lleva a la persona inmediatamente después: tell me, told him. say no lleva persona, o la lleva con to: she said (to me) that…", ej: [["She told me that she was busy.", "Me dijo que estaba ocupada."], ["She said that she was busy.", "Dijo que estaba ocupada."]] },
      { h: "Preguntas contadas", t: "No llevan auxiliar ni orden de pregunta: el sujeto va antes del verbo. Las preguntas de sí o no usan if o whether.", ej: [["He asked me where I lived. (no: where did I live)", "Me preguntó dónde vivía."], ["They asked if I could work on Saturday.", "Me preguntaron si podía trabajar el sábado."]] },
      { h: "Errores típicos de hispanohablantes", t: "1) \"She said me\": es she told me o she said to me. 2) Mantener el orden de pregunta: \"He asked where did I live\" está mal. 3) Olvidar retroceder el tiempo: \"He said he will come\" se escucha, pero lo correcto es \"he would come\".", ej: [["She told me she would come. (no: She said me)", "Me dijo que vendría."]] }
    ]
  },
  "phrasal": {
    title: "Phrasal verbs",
    intro: "Son verbos más una partícula (up, off, out, on…) que cambian el significado. Se usan muchísimo al hablar, así que conocerlos mejora tanto tu inglés como tu comprensión.",
    sections: [
      { h: "Los más útiles del día a día", t: "look up = buscar un dato; look for = buscar algo perdido; look after = cuidar; find out = averiguar; give up = rendirse o dejar algo; get on (with) = llevarse bien; get over = superar; call off = cancelar; put off = posponer; take up = empezar un hobby; take off = despegar o quitarse ropa; run out of = quedarse sin; come up = surgir; turn on / off = encender / apagar.", ej: [["Let me look it up.", "Déjame buscarlo."], ["We ran out of coffee.", "Se nos acabó el café."], ["They called off the meeting.", "Cancelaron la reunión."]] },
      { h: "Dónde va el objeto", t: "Con muchos phrasal verbs el objeto puede ir al medio o al final: turn off the lights / turn the lights off. Pero si el objeto es un pronombre (it, them, him), va siempre al medio: turn it off, nunca \"turn off it\".", ej: [["Turn it off, please.", "Apágalo, por favor."], ["Can you pick me up?", "¿Me puedes pasar a buscar?"]] },
      { h: "Cómo aprenderlos", t: "No los memorices en listas sueltas. Apréndelos con una frase completa de tu vida, como \"I have to pick up my kids\". En el dictado y en las series vas a escuchar muchos: anótalos.", ej: [["I'll get back to you tomorrow.", "Te respondo mañana."]] },
      { h: "Errores típicos de hispanohablantes", t: "1) Usar el verbo formal en una conversación casual (\"postpone\" en vez de \"put off\"): no es error, pero suena rígido. 2) Poner el pronombre al final: \"pick up me\" está mal. 3) Confundir look for, look up y look after.", ej: [["I'm looking for my keys.", "Estoy buscando mis llaves."]] }
    ]
  },
  "verb-patterns": {
    title: "Verbo + -ing o to + verbo",
    intro: "Cuando dos verbos van juntos, el segundo puede ir con -ing o con to. Depende del primer verbo, y hay que aprender los más comunes.",
    sections: [
      { h: "Van con -ing", t: "enjoy, avoid, finish, mind, suggest, keep, consider, practice, miss, can't stand, look forward to, be used to. También después de cualquier preposición (good at swimming, interested in learning).", ej: [["I enjoy listening to podcasts.", "Disfruto escuchar podcasts."], ["Would you mind closing the door?", "¿Te molestaría cerrar la puerta?"], ["I'm looking forward to seeing you.", "Tengo ganas de verte."]] },
      { h: "Van con to", t: "want, need, decide, plan, hope, promise, agree, refuse, learn, would like, would love.", ej: [["We decided to buy a car.", "Decidimos comprar un auto."], ["I'd like to book a table.", "Me gustaría reservar una mesa."]] },
      { h: "Cambian el significado", t: "stop + -ing = dejar de hacer algo; stop + to = parar para hacer otra cosa. remember + -ing = recordar algo que pasó; remember + to = acordarse de hacer algo. try + -ing = probar algo; try + to = intentar.", ej: [["He stopped smoking.", "Dejó de fumar."], ["He stopped to smoke.", "Se detuvo para fumar."], ["Remember to call her.", "Acuérdate de llamarla."]] },
      { h: "Errores típicos de hispanohablantes", t: "1) \"I'm looking forward to see you\": el to es preposición, así que va -ing. 2) \"I enjoy to read\": es enjoy reading. 3) \"I'm used to wake up early\": es used to waking.", ej: [["I'm not used to waking up early.", "No estoy acostumbrado a levantarme temprano."]] }
    ]
  },
  "questions": {
    title: "Preguntas y auxiliares",
    intro: "En inglés casi todas las preguntas necesitan un auxiliar (do, does, did, have, be, can, will) antes del sujeto. Es la mayor diferencia con el español, donde basta con la entonación.",
    sections: [
      { h: "El orden de la pregunta", t: "(Palabra interrogativa) + auxiliar + sujeto + verbo. Presente: do / does (does con he / she / it, y el verbo pierde la -s). Pasado: did. Con to be y modales, se invierten directamente.", ej: [["Where does your brother work?", "¿Dónde trabaja tu hermano?"], ["Did you see it?", "¿Lo viste?"], ["Can you help me?", "¿Me puedes ayudar?"]] },
      { h: "Cuando who o what es el sujeto", t: "Si preguntas por quién hizo algo, no se usa auxiliar.", ej: [["Who broke the window?", "¿Quién rompió la ventana?"], ["What happened?", "¿Qué pasó?"]] },
      { h: "Preguntas cola", t: "Se repite el auxiliar con el signo contrario: positivo → cola negativa; negativo → cola positiva. Son como \"¿no?\" o \"¿cierto?\".", ej: [["You're from Chile, aren't you?", "Eres de Chile, ¿no?"], ["She didn't call, did she?", "No llamó, ¿cierto?"]] },
      { h: "Preguntas indirectas (más educadas)", t: "Después de Could you tell me… o Do you know…, el orden vuelve a ser de afirmación.", ej: [["Could you tell me where the station is?", "¿Me podría decir dónde está la estación?"]] },
      { h: "Errores típicos de hispanohablantes", t: "1) Olvidar el auxiliar: \"Where you work?\" está mal. 2) \"Does he works?\": con does el verbo va sin -s. 3) \"Who did break it?\" cuando who es el sujeto.", ej: [["Where do you work? (no: Where you work?)", "¿Dónde trabajas?"]] }
    ]
  },
  "comparatives": {
    title: "Comparativos y superlativos",
    intro: "Sirven para comparar dos cosas (comparativo) o destacar una entre varias (superlativo). La forma depende del largo del adjetivo.",
    sections: [
      { h: "Adjetivos cortos (1 sílaba, o 2 terminadas en -y)", t: "Comparativo: -er + than. Superlativo: the + -est. Si termina en -y, cambia a -i (easy → easier → the easiest). Consonante-vocal-consonante: se dobla (big → bigger).", ej: [["This phone is cheaper than mine.", "Este teléfono es más barato que el mío."], ["It's the easiest exercise.", "Es el ejercicio más fácil."]] },
      { h: "Adjetivos largos", t: "Comparativo: more + adjetivo + than. Superlativo: the most + adjetivo.", ej: [["This is more expensive than that.", "Esto es más caro que eso."], ["It's the most beautiful city I've visited.", "Es la ciudad más linda que he visitado."]] },
      { h: "Irregulares", t: "good → better → the best; bad → worse → the worst; far → further → the furthest; much / many → more → the most.", ej: [["My English is getting better.", "Mi inglés está mejorando."]] },
      { h: "Igualdad y otras estructuras", t: "as + adjetivo + as = tan… como; not as… as = no tan… como; the more…, the better = cuanto más…, mejor.", ej: [["He's as tall as his father.", "Es tan alto como su papá."], ["The more you practice, the better you get.", "Mientras más practicas, mejor te pones."]] },
      { h: "Errores típicos de hispanohablantes", t: "1) \"more cheap\" o \"more good\": son cheaper y better. 2) \"than\" en la igualdad: es as tall as, no as tall than. 3) Olvidar the en el superlativo.", ej: [["She's better than me. (no: more good)", "Es mejor que yo."]] }
    ]
  },
  "quantifiers": {
    title: "Cantidades y artículos",
    intro: "Lo clave es saber si un sustantivo es contable (se puede contar: apples, seats) o incontable (no tiene plural: money, information, advice, time, water).",
    sections: [
      { h: "Much, many, a lot of", t: "many = contables (many people). much = incontables, sobre todo en preguntas y negaciones (much money). a lot of sirve para los dos.", ej: [["How much money do you need?", "¿Cuánta plata necesitas?"], ["There aren't many seats.", "No hay muchos asientos."]] },
      { h: "A few, a little", t: "a few = unos pocos (contables). a little = un poco (incontables).", ej: [["I have a few questions.", "Tengo algunas preguntas."], ["I need a little time.", "Necesito un poco de tiempo."]] },
      { h: "Some y any", t: "some = en afirmaciones, y en ofrecimientos o peticiones. any = en negaciones y preguntas.", ej: [["Would you like some coffee?", "¿Quieres café?"], ["There isn't any milk left.", "No queda leche."]] },
      { h: "Artículos a, an, the", t: "Las profesiones llevan a / an (She's an engineer). an va antes de sonido vocal (an hour, an idea). Para hablar en general no se usa the: People love bread, no \"The people love bread\".", ej: [["She's an engineer.", "Ella es ingeniera."], ["Life is short.", "La vida es corta."]] },
      { h: "Errores típicos de hispanohablantes", t: "1) \"informations\" o \"advices\": son incontables, nunca llevan -s. 2) \"She is engineer\": falta el artículo. 3) Poner the al hablar en general.", ej: [["Can you give me some advice? (no: an advice)", "¿Me das un consejo?"]] }
    ]
  },
  "listening": {
    title: "Oído: entender el inglés rápido",
    intro: "En el inglés hablado las palabras se unen, se acortan y algunas casi desaparecen. No es que hablen mal: es la forma natural. Conocer estos cambios te ayuda a pasar del 30% al 70% sin subtítulos.",
    sections: [
      { h: "Contracciones", t: "I'm, you're, he's, we've, they'd, I'll, won't, can't, should've, could've, would've. Ojo: 's puede ser is o has (she's been = she has been); 'd puede ser had o would (I'd known = I had known; I'd go = I would go).", ej: [["She's been working there for ages.", "Ella lleva muchísimo tiempo trabajando ahí."], ["We should've left earlier.", "Deberíamos habernos ido antes."]] },
      { h: "Formas informales", t: "gonna = going to; wanna = want to; gotta = got to (have to); kinda = kind of; lemme = let me; dunno = don't know; y'all = you all.", ej: [["What are you gonna do?", "¿Qué vas a hacer?"], ["I gotta go.", "Me tengo que ir."]] },
      { h: "Palabras que se unen", t: "Cuando una palabra termina en consonante y la siguiente empieza con vocal, suenan como una sola: \"look at it\" suena \"lookadit\"; \"get out\" suena \"geddout\". Las palabras cortas (to, for, and, of, a) casi no se escuchan: \"cup of tea\" suena \"cuppa tea\".", ej: [["Check it out.", "Míralo."], ["A lot of people.", "Mucha gente."]] },
      { h: "Cómo practicar", t: "1) Escucha la frase entera sin leer. 2) Escribe lo que entendiste. 3) Revisa qué palabras se te escaparon: casi siempre son las cortas. 4) Repite la frase en voz alta imitando el ritmo. Con series, usa subtítulos en inglés, no en español.", ej: [["I didn't get what she was saying.", "No entendí lo que estaba diciendo."]] }
    ]
  }
};
