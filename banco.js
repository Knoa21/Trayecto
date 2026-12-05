// Banco de ejercicios de Trayecto. Cada ejercicio: area, c (contexto), p (frase), o (opciones), a (índice correcto), why (explicación).
window.BANCO = {
  areas: {
    "past-simple": "Past simple con tiempo terminado",
    "present-perfect": "Present perfect (experiencia, since / for)",
    "conditionals": "Condicionales",
    "prepositions": "Preposiciones",
    "reported": "Estilo indirecto (he said that…)",
    "phrasal": "Phrasal verbs comunes",
    "verb-patterns": "Verbo + -ing o to + verbo",
    "questions": "Preguntas y auxiliares",
    "comparatives": "Comparativos y superlativos",
    "quantifiers": "Cantidades y artículos",
    "listening": "Oído: inglés hablado rápido"
  },

  placement: [
    { area: "past-simple", p: "I ___ to Buenos Aires last year.", o: ["have gone", "went", "was go"], a: 1 },
    { area: "present-perfect", p: "She ___ here since 2020.", o: ["works", "is working", "has worked"], a: 2 },
    { area: "conditionals", p: "If I ___ more time, I would study every day.", o: ["had", "have", "would have"], a: 0 },
    { area: "prepositions", p: "We are very interested ___ the new project.", o: ["on", "in", "at"], a: 1 },
    { area: "reported", p: "He told me that he ___ tired.", o: ["was", "is", "were"], a: 0 },
    { area: "phrasal", p: "Can we ___ the meeting until Friday?", o: ["put on", "put up", "put off"], a: 2 },
    { area: "verb-patterns", p: "I am not used to ___ up so early.", o: ["waking", "wake", "woke"], a: 0 },
    { area: "questions", p: "___ you ever been to London?", o: ["Did", "Were", "Have"], a: 2 },
    { area: "comparatives", p: "This is the ___ movie I have ever seen.", o: ["best", "more good", "better"], a: 0 },
    { area: "quantifiers", p: "There isn’t ___ milk left.", o: ["many", "some", "any"], a: 2 },
    { area: "listening", key: "p1", audio: "I'd have called you if I'd known you were in town.", p: "¿Qué dijo?", o: ["Te llamé porque estabas en la ciudad.", "Te habría llamado si hubiera sabido que estabas en la ciudad.", "Te voy a llamar cuando llegues a la ciudad."], a: 1 },
    { area: "listening", key: "p2", audio: "We're gonna have to push the deadline back a couple of days.", p: "¿Qué dijo?", o: ["Vamos a tener que atrasar el plazo un par de días.", "Terminamos un par de días antes del plazo.", "Hay que adelantar la entrega un par de días."], a: 0 },
    { area: "listening", key: "p3", audio: "She's been working there for ages, hasn't she?", p: "¿Qué dijo?", o: ["Ella trabajó ahí hace años, pero ya no.", "Ella empezó a trabajar ahí hace poco, ¿cierto?", "Ella lleva muchísimo tiempo trabajando ahí, ¿no?"], a: 2 }
  ],

  // Versiones de la prueba de nivel. La app elige una que no hayas hecho, para no repetir frases ni audios.
  // "key" es el nombre del audio grabado en audios/<key>.mp3.
  placementSets: [
    { id: "v1" },
    { id: "v2", items: [
      { area: "past-simple", p: "She ___ her phone at the office yesterday.", o: ["has left", "left", "leaves"], a: 1 },
      { area: "present-perfect", p: "I ___ never ___ to Japan.", o: ["have / been", "did / go", "was / gone"], a: 0 },
      { area: "conditionals", p: "If you ___ now, you'll catch the train.", o: ["will leave", "left", "leave"], a: 2 },
      { area: "prepositions", p: "I'm not very good ___ remembering names.", o: ["in", "at", "on"], a: 1 },
      { area: "reported", p: "She told me she ___ busy that day.", o: ["was", "is", "will"], a: 0 },
      { area: "phrasal", p: "Could you ___ my dog while I'm away?", o: ["look up", "look into", "look after"], a: 2 },
      { area: "verb-patterns", p: "Remember ___ the lights before you leave.", o: ["to turn off", "turning off", "turn off"], a: 0 },
      { area: "questions", p: "What time ___ the meeting start?", o: ["is", "does", "do"], a: 1 },
      { area: "comparatives", p: "Today is ___ than yesterday.", o: ["hotter", "more hot", "hottest"], a: 0 },
      { area: "quantifiers", p: "We don't have ___ time left.", o: ["many", "a few", "much"], a: 2 },
      { area: "listening", key: "t2-1", audio: "Would you mind if I opened the window?", p: "¿Qué dijo?", o: ["¿Te molesta si abro la ventana?", "¿Puedes abrir la ventana, por favor?", "¿Abriste la ventana hace un rato?"], a: 0 },
      { area: "listening", key: "t2-2", audio: "I'm not sure I'll be able to make it tonight.", p: "¿Qué dijo?", o: ["Seguro que esta noche lo termino.", "No estoy seguro de poder ir esta noche.", "No sé si lo hice bien anoche."], a: 1 },
      { area: "listening", key: "t2-3", audio: "They'd already left by the time we got there.", p: "¿Qué dijo?", o: ["Se fueron justo cuando llegamos.", "Iban a irse antes de que llegáramos.", "Ya se habían ido cuando llegamos."], a: 2 }
    ] },
    { id: "v3", items: [
      { area: "past-simple", p: "How long ago ___ you move here?", o: ["have", "did", "were"], a: 1 },
      { area: "present-perfect", p: "She ___ three emails so far this morning.", o: ["has written", "wrote", "writes"], a: 0 },
      { area: "conditionals", p: "I would travel more if I ___ more money.", o: ["have", "would have", "had"], a: 2 },
      { area: "prepositions", p: "The meeting starts ___ 3 p.m.", o: ["at", "on", "in"], a: 0 },
      { area: "reported", p: "He asked me if I ___ some coffee.", o: ["want", "wanted", "did want"], a: 1 },
      { area: "phrasal", p: "I'm trying to ___ eating sugar.", o: ["give in", "give away", "cut down on"], a: 2 },
      { area: "verb-patterns", p: "Would you mind ___ the door?", o: ["closing", "to close", "close"], a: 0 },
      { area: "questions", p: "___ she like her new job?", o: ["Is", "Does", "Do"], a: 1 },
      { area: "comparatives", p: "This is the ___ exercise of all.", o: ["easier", "most easy", "easiest"], a: 2 },
      { area: "quantifiers", p: "I bought ___ apples at the market.", o: ["a few", "a little", "much"], a: 0 },
      { area: "listening", key: "t3-1", audio: "I could've sworn I left my keys right here.", p: "¿Qué dijo?", o: ["Siempre dejo mis llaves aquí.", "Juraría que dejé mis llaves aquí mismo.", "¿Puedes dejar las llaves aquí?"], a: 1 },
      { area: "listening", key: "t3-2", audio: "Let's grab a bite before the movie starts.", p: "¿Qué dijo?", o: ["Comamos algo antes de que empiece la película.", "Compremos las entradas antes de la película.", "Veamos la película después de comer."], a: 0 },
      { area: "listening", key: "t3-3", audio: "You should've seen the look on his face.", p: "¿Qué dijo?", o: ["Deberías mirarlo a la cara.", "Vi su cara y me asusté.", "Tendrías que haber visto la cara que puso."], a: 2 }
    ] },
    { id: "v4", items: [
      { area: "past-simple", p: "We ___ dinner at a great place last Friday.", o: ["have had", "had", "have"], a: 1 },
      { area: "present-perfect", p: "Have you finished the report ___?", o: ["yet", "already", "still"], a: 0 },
      { area: "conditionals", p: "If I had known, I ___ you.", o: ["would tell", "told", "would have told"], a: 2 },
      { area: "prepositions", p: "She's afraid ___ spiders.", o: ["of", "from", "to"], a: 0 },
      { area: "reported", p: "They said they ___ call us later.", o: ["will", "would", "are"], a: 1 },
      { area: "phrasal", p: "The plane ___ on time.", o: ["took up", "took over", "took off"], a: 2 },
      { area: "verb-patterns", p: "I promised ___ on time.", o: ["to be", "being", "be"], a: 0 },
      { area: "questions", p: "Who ___ you that?", o: ["did tell", "told", "does told"], a: 1 },
      { area: "comparatives", p: "My brother is not as tall ___ me.", o: ["than", "that", "as"], a: 2 },
      { area: "quantifiers", p: "Is there ___ sugar in the kitchen?", o: ["any", "many", "a few"], a: 0 },
      { area: "listening", key: "t4-1", audio: "I'm gonna have to call you back in a bit.", p: "¿Qué dijo?", o: ["Te voy a tener que llamar de vuelta en un rato.", "Llámame cuando tengas un rato.", "Te llamé hace un rato."], a: 0 },
      { area: "listening", key: "t4-2", audio: "It's been ages since we last caught up.", p: "¿Qué dijo?", o: ["Nos vemos en un rato para ponernos al día.", "Hace siglos que no nos poníamos al día.", "Llegamos tarde la última vez."], a: 1 },
      { area: "listening", key: "t4-3", audio: "If I were you, I wouldn't worry too much about it.", p: "¿Qué dijo?", o: ["Si estuviera ahí, te ayudaría.", "Yo también estoy muy preocupado.", "Si fuera tú, no me preocuparía tanto."], a: 2 }
    ] }
  ],

  grammar: [
    // Past simple
    { area: "past-simple", c: "Le cuentas a un colega qué pasó en la reunión.", p: "I ___ the client yesterday afternoon.", o: ["have met", "met", "have been meeting"], a: 1, why: "\"Yesterday afternoon\" es un momento terminado, así que va past simple: I met. El present perfect no se usa con fechas u horas que ya pasaron." },
    { area: "past-simple", c: "Hablas de tus vacaciones.", p: "We ___ to the beach three times last summer.", o: ["went", "have gone", "go"], a: 0, why: "\"Last summer\" ya terminó. Aunque sean varias veces, si el periodo está cerrado va past simple." },
    { area: "past-simple", c: "Preguntas por algo puntual.", p: "When ___ you start this job?", o: ["have", "did", "were"], a: 1, why: "\"When\" pregunta por un momento concreto del pasado. Por eso va past simple con did: When did you start?" },
    { area: "past-simple", c: "Algo que no pasó ayer.", p: "I ___ the email yesterday, sorry.", o: ["didn't send", "haven't sent", "not sent"], a: 0, why: "Con \"yesterday\" va past simple. La negación es didn't + verbo base: didn't send." },
    { area: "past-simple", c: "Cuentas una historia.", p: "She ___ the door and ___ in.", o: ["opens / walks", "has opened / has walked", "opened / walked"], a: 2, why: "Al narrar una secuencia de hechos del pasado, cada acción va en past simple." },
    { area: "past-simple", c: "Hace cuánto tiempo.", p: "I ___ him two weeks ago.", o: ["saw", "have seen", "had see"], a: 0, why: "\"Ago\" siempre va con past simple: two weeks ago, I saw him." },

    // Present perfect
    { area: "present-perfect", c: "Hablas de tu experiencia, sin decir cuándo.", p: "___ you ever ___ sushi?", o: ["Did / eat", "Have / eaten", "Do / eat"], a: 1, why: "Con \"ever\" preguntas por la experiencia de toda tu vida, sin un momento concreto. Por eso va present perfect: Have you ever eaten…?" },
    { area: "present-perfect", c: "Algo que empezó en el pasado y sigue hoy.", p: "I ___ at this company for five years.", o: ["work", "worked", "have worked"], a: 2, why: "Sigues trabajando ahí y \"for five years\" mide hasta hoy. En español dirías \"llevo cinco años\"; en inglés es present perfect." },
    { area: "present-perfect", c: "Un resultado que importa ahora.", p: "Oh no, I ___ my keys!", o: ["lost", "have lost", "was losing"], a: 1, why: "No dices cuándo, y lo importante es el resultado de ahora (no tienes las llaves). Por eso va present perfect." },
    { area: "present-perfect", c: "Since o for.", p: "We've known each other ___ 2015.", o: ["for", "since", "from"], a: 1, why: "Since va con el punto de inicio (2015, Monday, I was a kid). For va con la duración (ten years, two days)." },
    { area: "present-perfect", c: "Algo que todavía no pasa.", p: "I haven't finished the report ___.", o: ["already", "yet", "still"], a: 1, why: "\"Yet\" va al final en negaciones y preguntas: I haven't finished yet. \"Already\" se usa en afirmaciones." },
    { area: "present-perfect", c: "Hace cuánto que…", p: "How long ___ you lived in Santiago?", o: ["have", "did", "are"], a: 0, why: "Sigues viviendo ahí, así que la pregunta es present perfect: How long have you lived…?" },

    // Conditionals
    { area: "conditionals", c: "Una situación imaginaria.", p: "If I ___ you, I'd ask for a raise.", o: ["am", "were", "would be"], a: 1, why: "En el segundo condicional se usa \"were\" para todas las personas: If I were you…" },
    { area: "conditionals", c: "Algo probable en el futuro.", p: "If it rains tomorrow, we ___ at home.", o: ["will stay", "would stay", "stayed"], a: 0, why: "Primer condicional, para algo posible: if + presente, will + verbo. Nunca va will después de if." },
    { area: "conditionals", c: "Un arrepentimiento.", p: "If I had studied more, I ___ the exam.", o: ["would pass", "will pass", "would have passed"], a: 2, why: "Tercer condicional, para el pasado que no ocurrió: if + had + participio, would have + participio." },
    { area: "conditionals", c: "No pongas will después de if.", p: "I'll call you if I ___ any news.", o: ["will have", "have", "would have"], a: 1, why: "Después de if va presente, aunque hables del futuro: if I have any news." },
    { area: "conditionals", c: "Una verdad general.", p: "If you heat ice, it ___.", o: ["melts", "will melt", "would melt"], a: 0, why: "Condicional cero, para hechos que siempre se cumplen: presente en las dos partes." },

    // Prepositions
    { area: "prepositions", c: "Hablas de horarios.", p: "The meeting is ___ Monday ___ 9 a.m.", o: ["in / on", "on / at", "at / in"], a: 1, why: "On va con días (on Monday). At va con horas exactas (at 9 a.m.). In va con meses y años." },
    { area: "prepositions", c: "Habilidades.", p: "She's really good ___ solving problems.", o: ["in", "at", "on"], a: 1, why: "Se dice \"good at\" algo, nunca \"good in\". Es una combinación fija." },
    { area: "prepositions", c: "Depender de algo.", p: "It depends ___ the weather.", o: ["of", "on", "from"], a: 1, why: "\"Depend on\", no \"depend of\" como en español. Es de los errores más comunes de hispanohablantes." },
    { area: "prepositions", c: "Llegar a un lugar.", p: "We arrived ___ the airport at noon.", o: ["to", "at", "in"], a: 1, why: "Arrive at para lugares concretos (airport, office) y arrive in para ciudades o países. Nunca \"arrive to\"." },
    { area: "prepositions", c: "Casarse con alguien.", p: "He's married ___ a doctor.", o: ["with", "to", "of"], a: 1, why: "Se dice \"married to\" alguien, no \"married with\"." },
    { area: "prepositions", c: "Esperar algo.", p: "I'm waiting ___ the bus.", o: ["for", "to", "the"], a: 0, why: "\"Wait for\" algo o alguien. Sin \"for\" la frase está incompleta." },

    // Reported speech
    { area: "reported", c: "Cuentas lo que te dijeron.", p: "She said she ___ come to the party.", o: ["will", "would", "can"], a: 1, why: "En estilo indirecto el tiempo retrocede un paso: will pasa a would." },
    { area: "reported", c: "Una pregunta contada.", p: "He asked me where I ___.", o: ["lived", "did I live", "do I live"], a: 0, why: "En una pregunta indirecta el orden es como en una afirmación, sin auxiliar: where I lived." },
    { area: "reported", c: "Say o tell.", p: "She ___ me that she was busy.", o: ["said", "told", "spoke"], a: 1, why: "Tell lleva a la persona después (told me). Say no: she said that she was busy." },
    { area: "reported", c: "Algo que ya había pasado.", p: "He said he ___ the movie before.", o: ["has seen", "had seen", "saw"], a: 1, why: "El present perfect retrocede a past perfect: \"I have seen\" pasa a \"he had seen\"." },
    { area: "reported", c: "Una pregunta de sí o no.", p: "They asked ___ I could work on Saturday.", o: ["that", "if", "do"], a: 1, why: "Las preguntas de sí o no se cuentan con if (o whether): they asked if I could…" },

    // Phrasal verbs
    { area: "phrasal", c: "Buscar información.", p: "I'll ___ the address on Google.", o: ["look up", "look after", "look for"], a: 0, why: "Look up = buscar un dato (en internet o un diccionario). Look for = buscar algo perdido. Look after = cuidar." },
    { area: "phrasal", c: "Rendirse.", p: "Don't ___! You're almost there.", o: ["give up", "give in", "give out"], a: 0, why: "Give up = rendirse o dejar de intentar. Es de los phrasal verbs más usados." },
    { area: "phrasal", c: "Descubrir algo.", p: "I need to ___ what went wrong.", o: ["find out", "find up", "find off"], a: 0, why: "Find out = averiguar o descubrir información." },
    { area: "phrasal", c: "Llevarse bien.", p: "Do you ___ with your boss?", o: ["get on", "get by", "get over"], a: 0, why: "Get on (with) = llevarse bien. Get over = superar algo. Get by = arreglárselas." },
    { area: "phrasal", c: "Cancelar algo.", p: "They ___ the concert because of the storm.", o: ["called off", "called up", "called out"], a: 0, why: "Call off = cancelar. Call up = llamar por teléfono." },
    { area: "phrasal", c: "Empezar un hábito.", p: "I've ___ running in the mornings.", o: ["taken up", "taken off", "taken over"], a: 0, why: "Take up = empezar una actividad o hobby. Take off = despegar o quitarse ropa." },

    // Verb patterns
    { area: "verb-patterns", c: "Disfrutar algo.", p: "I enjoy ___ to podcasts on the bus.", o: ["listen", "to listen", "listening"], a: 2, why: "Después de enjoy va el verbo con -ing: enjoy listening." },
    { area: "verb-patterns", c: "Decidir algo.", p: "We decided ___ a new car.", o: ["buying", "to buy", "buy"], a: 1, why: "Después de decide va to + verbo: decided to buy." },
    { area: "verb-patterns", c: "Esperar con ganas.", p: "I'm looking forward to ___ you.", o: ["see", "seeing", "saw"], a: 1, why: "En \"look forward to\", el to es preposición, así que va -ing: looking forward to seeing you." },
    { area: "verb-patterns", c: "Dejar un hábito.", p: "He stopped ___ two years ago.", o: ["smoking", "to smoke", "smoke"], a: 0, why: "Stop + -ing = dejar de hacer algo. Stop + to = parar para hacer otra cosa." },
    { area: "verb-patterns", c: "Evitar algo.", p: "Try to avoid ___ during rush hour.", o: ["to drive", "driving", "drive"], a: 1, why: "Después de avoid va -ing: avoid driving." },
    { area: "verb-patterns", c: "Querer algo.", p: "I'd like ___ a table for two, please.", o: ["booking", "to book", "book"], a: 1, why: "Would like va con to + verbo: I'd like to book." },

    // Questions
    { area: "questions", c: "Preguntas en presente.", p: "Where ___ your brother work?", o: ["do", "does", "is"], a: 1, why: "Con he, she o it se usa does en la pregunta, y el verbo queda sin -s: Where does he work?" },
    { area: "questions", c: "Pregunta por el sujeto.", p: "Who ___ the window?", o: ["did break", "broke", "did broke"], a: 1, why: "Cuando \"who\" es el sujeto, no se usa did: Who broke the window?" },
    { area: "questions", c: "Pregunta cola.", p: "You're from Chile, ___?", o: ["isn't it", "aren't you", "don't you"], a: 1, why: "La pregunta cola repite el auxiliar en negativo con el mismo sujeto: You are…, aren't you?" },
    { area: "questions", c: "Frecuencia.", p: "How often ___ you go to the gym?", o: ["are", "do", "have"], a: 1, why: "Es presente simple, así que se usa do: How often do you go?" },
    { area: "questions", c: "Pregunta indirecta educada.", p: "Could you tell me where the station ___?", o: ["is", "is it", "does"], a: 0, why: "En una pregunta indirecta el orden es de afirmación: where the station is." },

    // Comparatives
    { area: "comparatives", c: "Comparas dos cosas.", p: "This phone is ___ than mine.", o: ["more cheap", "cheaper", "cheapest"], a: 1, why: "Los adjetivos cortos agregan -er: cheap, cheaper. More se usa con los largos (more expensive)." },
    { area: "comparatives", c: "Bueno y malo son irregulares.", p: "My English is getting ___.", o: ["gooder", "more good", "better"], a: 2, why: "Good, better, the best. Bad, worse, the worst." },
    { area: "comparatives", c: "Igualdad.", p: "He's ___ tall ___ his father.", o: ["as / as", "so / than", "more / as"], a: 0, why: "Para decir \"tan… como\" se usa as + adjetivo + as." },
    { area: "comparatives", c: "Superlativo largo.", p: "It's the ___ city I've visited.", o: ["most beautiful", "beautifulest", "more beautiful"], a: 0, why: "Adjetivos largos: the most + adjetivo." },
    { area: "comparatives", c: "Cuanto más… más…", p: "The more you practice, the ___ you get.", o: ["good", "better", "best"], a: 1, why: "La estructura es the + comparativo, the + comparativo: the more…, the better." },

    // Quantifiers and articles
    { area: "quantifiers", c: "Contable o incontable.", p: "How ___ money do you need?", o: ["many", "much", "lot"], a: 1, why: "Money es incontable, así que va much. Many se usa con cosas contables (many coins)." },
    { area: "quantifiers", c: "Artículo antes de una profesión.", p: "She's ___ engineer.", o: ["a", "an", "—"], a: 1, why: "En inglés las profesiones llevan artículo, y antes de sonido vocal va an: an engineer." },
    { area: "quantifiers", c: "Hablar en general.", p: "___ people in Chile love bread.", o: ["The", "—", "A"], a: 1, why: "Para hablar en general no se pone the: People love bread. En español sí diríamos \"la gente\"." },
    { area: "quantifiers", c: "Pocos o poco.", p: "There are only ___ seats left.", o: ["a little", "a few", "much"], a: 1, why: "A few va con contables (seats). A little va con incontables (a little time)." },
    { area: "quantifiers", c: "Ofrecer algo.", p: "Would you like ___ coffee?", o: ["any", "some", "many"], a: 1, why: "En ofrecimientos y peticiones se usa some, aunque sea pregunta." },
    { area: "quantifiers", c: "Información es incontable.", p: "Thanks for ___ information.", o: ["the", "an", "a"], a: 0, why: "Information es incontable, nunca lleva a o an ni plural (no \"informations\")." }
  ],

  dictation: [
    "I've been meaning to tell you about it.",
    "What are you gonna do about it?",
    "We should've left a bit earlier.",
    "Do you want me to give you a hand?",
    "I didn't get what she was saying.",
    "Let me know if anything comes up.",
    "It's not a big deal, don't worry about it.",
    "I'm running a little late, sorry.",
    "Have you had a chance to look at it?",
    "I'd rather stay home tonight.",
    "We ran out of coffee this morning.",
    "Could you speak up a little?",
    "That's exactly what I was thinking.",
    "I'll get back to you by the end of the day.",
    "He's been working from home lately.",
    "You can't have it both ways.",
    "I wish I'd known that before.",
    "Let's call it a day.",
    "There's no way we'll finish on time.",
    "I used to live near here when I was a kid."
  ],

  // Significado en español de cada frase del dictado, en el mismo orden.
  dictationEs: [
    "Hace tiempo que quería contarte sobre eso.",
    "¿Qué vas a hacer al respecto?",
    "Deberíamos habernos ido un poco antes.",
    "¿Quieres que te eche una mano?",
    "No entendí lo que estaba diciendo.",
    "Avísame si surge algo.",
    "No es para tanto, no te preocupes.",
    "Voy un poco atrasado, perdón.",
    "¿Alcanzaste a revisarlo?",
    "Prefiero quedarme en casa esta noche.",
    "Se nos acabó el café esta mañana.",
    "¿Podrías hablar un poco más fuerte?",
    "Eso es exactamente lo que estaba pensando.",
    "Te respondo antes de que termine el día.",
    "Últimamente ha estado trabajando desde casa.",
    "No se puede tener todo.",
    "Ojalá lo hubiera sabido antes.",
    "Dejémoslo hasta aquí por hoy.",
    "Es imposible que terminemos a tiempo.",
    "Yo vivía cerca de aquí cuando era niño."
  ],

  scenes: [
    { title: "Entrevista de trabajo", who: "Sarah, gerente de recursos humanos en Toronto, amable pero exigente" },
    { title: "Problema con un proveedor", who: "Mike, vendedor de repuestos industriales, algo impaciente" },
    { title: "Charla después del trabajo", who: "Jake, colega de Texas que habla rápido y usa slang" },
    { title: "Viaje: hotel con un problema", who: "Emma, recepcionista en Londres, acento británico" },
    { title: "Una discusión amable", who: "Dan, amigo que opina distinto sobre trabajar desde casa" },
    { title: "Planes de fin de semana", who: "Lucy, vecina de Australia que acaba de llegar a Santiago" }
  ]
};
