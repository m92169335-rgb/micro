/* =====================================================================
   IDIOMA · Español / English
   Traduce lo que se ve en pantalla. Las voces siguen en español.
   - L.t(texto): traduce un texto (o lo deja igual si no hay traducción).
   - Un observador traduce solo todo lo que el juego escribe en la página.
   ===================================================================== */
(() => {
  const KEY = 'zop_lang';
  const q = new URLSearchParams(location.search).get('lang');
  let saved = null; try { saved = localStorage.getItem(KEY); } catch (e) { }
  const auto = navigator.webdriver ? 'es' : (/^es\b/i.test(navigator.language || 'es') ? 'es' : 'en');
  const lang = (q === 'en' || q === 'es') ? q : (saved === 'en' || saved === 'es') ? saved : auto;
  const L = window.L = { lang, t: s => s, set(v) { try { localStorage.setItem(KEY, v); } catch (e) { } location.reload(); } };
  document.documentElement.lang = lang;
  if (lang !== 'en') return;

  /* ---------- Diccionario: español → inglés ({0}, {1}… = partes que cambian) ---------- */
  const EN = {
    // Personajes
    "DOÑA CUCA": "DOÑA CUCA", "DON EVARISTO, «EL POETA»": "DON EVARISTO, “THE POET”", "EL CUERVO": "THE CROW",
    "CARGADOR": "LOADER", "COMANDANTE GARZA": "COMMANDER GARZA",
    // Capítulos
    "ACTO 1 · LA GOLONDRINA": "ACT 1 · THE GOLONDRINA", "Prólogo · 1986": "Prologue · 1986",
    "Polvo de plata": "Silver dust", "Fumigación de cuatro parcelas": "Crop-dusting four fields",
    "La carta del banco": "The bank letter", "La carretera": "The highway", "Las cajas": "The crates",
    "Flete de «café» a la Selva Muda": "A “coffee” run to Selva Muda", "La Garganta del Diablo": "The Devil's Gorge",
    "Ruta segura por la Garganta": "A safe route through the Gorge", "ACTO 2 · REY DEL CIELO": "ACT 2 · KING OF THE SKY",
    "Luces apagadas": "Lights out", "Vuelo nocturno sobre el mar": "Night flight over the sea", "Atrapado": "Caught",
    "Fotos desde arriba": "Photos from above", "Fotos para Whitlock": "Photos for Whitlock", "El Cuervo cae": "The Crow goes down",
    "La fiesta": "The party", "La verdad de mamá": "Mom's truth", "ACTO 3 · CAÍDA LIBRE": "ACT 3 · FREE FALL",
    "Whitlock te vende": "Whitlock sells you out", "Fuego en Tepalcate": "Fire in Tepalcate", "La comandante": "The commander",
    "El último vuelo": "The last flight", "FINALES": "ENDINGS", "Regresar": "Go back", "Huir": "Run away", "El duelo": "The duel",
    "RADIO ·": "RADIO ·", "ESTÁS SOBRE": "YOU'RE OVER",
    // Fallas y consejos
    "Caíste al mar.": "You crashed into the sea.", "Te estrellaste.": "You crashed.",
    "Algo salió mal en este capítulo.": "Something went wrong in this chapter.",
    "Es una escena: si se cae, vuelve a intentarlo.": "This is a cutscene: if it breaks, try again.",
    "Despega pasando 90 km/h. Sobre las parcelas vuela derechito y bajito (menos de 20 m): con una sola pasada quedan las cuatro.": "Take off above 90 km/h. Over the fields fly straight and low (under 20 m): one pass covers all four.",
    "Alinéate con la carretera desde lejos, baja el motor a 30 % y deja que la avioneta baje sola. Toca el suelo suave, sin picar.": "Line up with the highway from far away, cut the throttle to 30 % and let the plane sink on its own. Touch down gently, don't dive.",
    "Con carga la Golondrina pesa más: usa toda la pista para despegar y sube despacio.": "Loaded, the Golondrina is heavier: use the whole runway to take off and climb slowly.",
    "En la Garganta ve con el motor a 70 %: giras más fácil. El radar solo te ve si subes arriba de 60 m.": "In the Gorge keep the throttle at 70 %: you turn more easily. Radar only sees you above 60 m.",
    "Sobre el mar vuela bajito y rodea la lancha por fuera del haz de luz. Para bajar en la playa, alinéate con las antorchas.": "Over the sea fly low and circle around the boat's beam. To land on the beach, line up with the torches.",
    "Alinéate con la pista desde lejos y baja el motor a 30 %.": "Line up with the runway from far away and cut the throttle to 30 %.",
    "Pasa bajito y despacio sobre el patio de la hacienda. Para la segunda foto, aléjate y regresa.": "Pass low and slow over the hacienda courtyard. For the second photo, fly away and come back.",
    "La bengala está junto a la pista de la Selva Muda: aterriza en esa pista.": "The flare is next to the Selva Muda runway: land there.",
    "La pista de la hacienda está en una meseta alta: llega con altura y baja el motor ya alineado.": "The hacienda runway sits on a high mesa: arrive high and cut the throttle once you're lined up.",
    "Pégate al fondo del cañón, abajo de 40 m: entre los cerros los helicópteros no te pueden apuntar.": "Hug the canyon floor, below 40 m: between the hills the helicopters can't aim at you.",
    "No des vueltas: sigue el cañón derecho hasta Tepalcate con el motor a fondo.": "Don't circle: follow the canyon straight to Tepalcate at full throttle.",
    "Para despegar de la hacienda usa toda la pista. De regreso, vuela bajito hasta que llegue el Cuervo.": "Use the whole runway to take off from the hacienda. On the way back, stay low until the Crow arrives.",
    "Con el motor fallando, no subas: sigue el cañón con calma, rumbo al poniente.": "With the engine failing, don't climb: follow the canyon calmly, heading west.",
    "Quédate detrás del Poeta, sin pasarlo. Si se aleja, motor a fondo; si te acercas mucho, afloja.": "Stay behind the Poet without passing him. If he pulls away, full throttle; if you get too close, ease off.",
    "Vuela pegado al suelo del cañón: la barra de RADAR se llena cuando subes arriba de 60 m.": "Hug the canyon floor: the RADAR bar fills up when you go above 60 m.",
    "El agua no perdona: sobre el mar vuela un poco más alto, arriba de 15 m.": "The water doesn't forgive: over the sea fly a little higher, above 15 m.",
    "Corta las curvas por dentro y no subas: cada aro que tomas bajito te ahorra segundos.": "Cut the corners on the inside and don't climb: every ring you take low saves seconds.",
    "Baja cuando el tráiler ya pasó: la carretera queda libre unos segundos.": "Come down right after the truck passes: the highway is clear for a few seconds.",
    "Vuela un poco más lento y con calma: la Golondrina perdona casi todo menos picar contra el suelo.": "Fly a bit slower and stay calm: the Golondrina forgives almost anything except diving into the ground.",
    "MISIÓN FALLIDA": "MISSION FAILED", "CONSEJO": "TIP", "CAPÍTULOS": "CHAPTERS",
    "BRONCE": "BRONZE", "PLATA": "SILVER", "ORO": "GOLD",
    "¿SE TE COMPLICÓ?": "HAVING TROUBLE?",
    "Ya van {0} intentos. Puedes saltarte esta misión y seguir con la historia.": "That's {0} tries. You can skip this mission and keep going with the story.",
    "SALTAR MISIÓN": "SKIP MISSION", "REINTENTAR EN MODO FÁCIL": "RETRY ON EASY",
    // Finales
    "¿REGRESAS… O HUYES?": "GO BACK… OR RUN?", "EL ÚLTIMO VUELO": "THE LAST FLIGHT",
    "La Golondrina tose sobre la sierra. Itzel y el Güero van atrás.": "The Golondrina coughs over the sierra. Itzel and Güero ride in the back.",
    "Regresar es entregarse a la comandante Garza. Huir es no volver nunca.": "Going back means turning yourself in to Commander Garza. Running means never coming back.",
    "REGRESAR": "GO BACK", "HUIR": "RUN", "FIN": "THE END", "FINAL · {0}": "ENDING · {0}",
    "ZOPILOTE · Una historia de la Sierra de Abajo": "ZOPILOTE · A story from the Sierra de Abajo",
    "Música: Kevin MacLeod (incompetech.com) · CC BY 4.0": "Music: Kevin MacLeod (incompetech.com) · CC BY 4.0",
    "Voces: ElevenLabs (elevenlabs.io)": "Voices: ElevenLabs (elevenlabs.io)",
    "Cielo y texturas: Poly Haven (polyhaven.com) · CC0": "Sky and textures: Poly Haven (polyhaven.com) · CC0",
    "TÍTULO": "TITLE", "Pago al banco": "Bank payment", "Dinero": "Money", "Deuda con el banco": "Debt to the bank",
    "MEDALLA DE {0}": "{0} MEDAL", "PAGADA": "PAID",
    "Nicanor regresó. Pagó, y volvió a volar.": "Nicanor went back. He paid, and he flew again.",
    "Nicanor huyó. Tuvo todo el cielo… y nadie con quién compartirlo.": "Nicanor ran. He had the whole sky… and no one to share it with.",
    "El Poeta cayó. Y los zopilotes, como siempre, regresaron a casa.": "The Poet fell. And the zopilotes, as always, came home.",
    "DESBLOQUEASTE": "UNLOCKED", "El final secreto: «El duelo».": "The secret ending: “The duel”.",
    "Juega el otro final para descubrir un secreto.": "Play the other ending to discover a secret.",
    "Sin fallar ni una vez.": "Without failing once.", "Fallaste una vez. Repítelo sin fallar para el oro.": "You failed once. Replay it without failing for gold.",
    "Repítelo fallando menos para una mejor medalla.": "Replay it with fewer fails for a better medal.",
    "FIN DEL ACTO 1": "END OF ACT 1", "LA GOLONDRINA": "THE GOLONDRINA",
    "Nicanor ya pagó el banco, ya conoce al Poeta y ya tiene un rival en el cielo.": "Nicanor has paid the bank, met the Poet and made a rival in the sky.",
    "Lo que sigue es subir… y subir cuesta.": "What comes next is climbing… and climbing has a price.",
    "Sigue el Acto 2 ·": "Next, Act 2 ·", "Rey del cielo": "King of the sky", "FIN DEL ACTO 2": "END OF ACT 2", "REY DEL CIELO": "KING OF THE SKY",
    "Nicanor lo tuvo todo: dinero, fiestas y la confianza del Poeta.": "Nicanor had it all: money, parties and the Poet's trust.",
    "Ahora sabe la verdad sobre su papá.": "Now he knows the truth about his father.",
    "Sigue el Acto 3 ·": "Next, Act 3 ·", "Caída libre": "Free fall",
    "SIGUIENTE CAPÍTULO": "NEXT CHAPTER", "VOLAR LIBRE": "FREE FLIGHT", "CAPÍTULO {0}": "CHAPTER {0}", "{0} · COMPLETADO": "{0} · COMPLETE",
    // Radio de música y menús
    "TU MÚSICA · SE QUEDA SOLO EN ESTE CELULAR": "YOUR MUSIC · STAYS ONLY ON THIS PHONE", "ALEATORIO": "SHUFFLE", "REPETIR": "REPEAT",
    "Volumen de la radio{0}": "Radio volume{0}", "+ AGREGAR CANCIONES (MP3 o MP4)": "+ ADD SONGS (MP3 or MP4)",
    "En esta pantalla tus canciones se borran al cerrar el juego.": "On this screen your songs are deleted when you close the game.",
    "Toca una canción para empezar": "Tap a song to start", "Todavía no hay canciones": "No songs yet",
    "LISTO": "DONE", "GUARDANDO…": "SAVING…",
    "ESTE APARATO NO TIENE SENSOR DE MOVIMIENTO": "THIS DEVICE HAS NO MOTION SENSOR", "EL CELULAR NO DIO PERMISO AL SENSOR": "THE PHONE DIDN'T ALLOW THE SENSOR",
    "CELULAR CENTRADO": "PHONE CENTERED", "MODO FÁCIL ACTIVADO": "EASY MODE ON", "HISTORIA": "STORY",
    "DINERO {0} · DEUDA {1} · MEDALLAS DE ORO {2} DE {3}": "MONEY {0} · DEBT {1} · GOLD MEDALS {2} OF {3}",
    "Final secreto · ???": "Secret ending · ???", "Final secreto ·": "Secret ending ·", "Final ·": "Ending ·",
    "VOLVER": "BACK", "MUNDO ABIERTO": "OPEN WORLD", "PAUSA": "PAUSE", "CONTINUAR": "CONTINUE", "MODO FOTO": "PHOTO MODE",
    "AJUSTES": "SETTINGS", "SALIR": "QUIT", "CONTINUAR ·": "CONTINUE ·", "CAP.": "CH.", "CAP. {0}": "CH. {0}", "PRÓLOGO": "PROLOGUE",
    "JUGAR": "PLAY", "BLOQUEADO": "LOCKED", "REINICIAR CAPÍTULO": "RESTART CHAPTER", "ABANDONAR TRABAJO": "ABANDON JOB", "VOLVER A LA PISTA": "BACK TO THE RUNWAY",
    "SE GUARDAN EN TU CELULAR": "SAVED ON YOUR PHONE", "Motor y sonidos{0}": "Engine and sounds{0}", "Voces{0}": "Voices{0}", "Música{0}": "Music{0}",
    "Dificultad{0}": "Difficulty{0}", "Gráficos{0}": "Graphics{0}", "Sensibilidad del dedo{0}": "Finger sensitivity{0}", "Arriba / abajo{0}": "Up / down{0}", "Control{0}": "Controls{0}",
    "BAJO": "LOW", "MEDIO": "MEDIUM", "ALTO": "HIGH", "NORMAL": "NORMAL", "FÁCIL": "EASY", "AUTO": "AUTO", "SUAVE": "GENTLE", "RÁPIDA": "FAST", "INVERTIDO": "INVERTED",
    "DEDO": "FINGER", "Vibración": "Vibration", "SÍ": "YES", "INCLINAR CELULAR": "TILT PHONE", "Si la avioneta se va sola de lado": "If the plane drifts to one side on its own", "CENTRAR AQUÍ": "CENTER HERE",
    "Idioma / Language": "Language / Idioma",
    "Dedo izquierdo: arrastra para subir, bajar y girar · Barra derecha: motor": "Left finger: drag to climb, dive and turn · Right bar: throttle",
    "W / S subir y bajar · A / D girar · ↑ / ↓ motor · Espacio frenar · C cámara": "W / S climb and dive · A / D turn · ↑ / ↓ throttle · Space brake · C camera",
    // Prólogo y capítulo 1
    "NOCHE": "NIGHT", "Nicanor… mijo, si me escuchas… regresa.": "Nicanor… mijo, if you can hear me… come back.",
    "Los zopilotes siempre regresan, amá.": "Zopilotes always come back, Ma.", "TRES AÑOS ANTES": "THREE YEARS EARLIER",
    "CAPÍTULO 1": "CHAPTER 1", "POLVO DE PLATA": "SILVER DUST", "MAÑANA": "MORNING",
    "¡Zopilote! ¿Hoy sí me llevas?": "Zopilote! Are you taking me today?", "Cuando te alcances los pedales, Güero.": "When you can reach the pedals, Güero.",
    "La Golondrina anda tosiendo, Nicanor. Fumigas las cuatro parcelas de don Chema y te bajas, ¿eh? Mañana le abro el motor.": "The Golondrina's been coughing, Nicanor. Dust Don Chema's four fields and come straight down, okay? Tomorrow I'll open up the engine.",
    "Tranquila. Esta avioneta era de mi papá: aguanta más que tú y yo juntos.": "Relax. This plane was my dad's: she's tougher than you and me put together.",
    "Por eso mismo. Ya está viejita.": "That's exactly why. She's getting old.", "Despega desde la pista de Tepalcate.": "Take off from the Tepalcate runway.",
    "PISTA": "RUNWAY", "ABAJO": "DOWN", "ARRIBA": "UP",
    "APRENDE A VOLAR · 1 DE 3": "LEARN TO FLY · 1 OF 3", "APRENDE A VOLAR · 2 DE 3": "LEARN TO FLY · 2 OF 3", "APRENDE A VOLAR · 3 DE 3": "LEARN TO FLY · 3 OF 3",
    "Sube el": "Raise the", "MOTOR": "THROTTLE", ": arrastra la barra de la derecha hasta arriba.": ": drag the right bar all the way up.", ": mantén": ": hold",
    "o": "or", "Agarra vuelo por la pista… espera a": "Build up speed on the runway… wait for",
    "¡Ahora! Inclina el celular": "Now! Tilt the phone", "hacia el frente": "away from you", "hacia ti": "toward you", "para despegar.": "to take off.",
    "¡Ahora! Desliza el dedo izquierdo hacia": "Now! Slide your left finger", "… o deja el motor a fondo:": "… or leave the throttle maxed:", "despega sola": "she takes off by herself",
    "¡Ahora! Mantén": "Now! Hold", "¡ESTÁS VOLANDO!": "YOU'RE FLYING!", "Para girar, gira el celular como": "To turn, rotate the phone like a",
    "volante": "steering wheel", "Para girar, mueve el dedo a los": "To turn, move your finger to the", "lados": "sides", "Para girar usa": "To turn use", "y": "and",
    "Fumiga las 4 parcelas: una pasada bajita (menos de 20 m) a lo largo de las cuatro.": "Dust the 4 fields: one low pass (under 20 m) along all four.",
    "Las parcelas están junto a la pista, del lado del río. Haz pasadas largas y bajitas: cada pasada riega las cuatro.": "The fields are next to the runway, on the river side. Make long, low passes: each pass sprays all four.",
    "¡PARCELA {0} LISTA! +$3,000": "FIELD {0} DONE! +$3,000", "¡PARCELA {0} LISTA!": "FIELD {0} DONE!", "PARCELA": "FIELD",
    "PARCELAS LISTAS {0} DE 4 · ESTA PARCELA {1}%": "FIELDS DONE {0} OF 4 · THIS FIELD {1}%", "PARCELAS LISTAS {0} DE 4": "FIELDS DONE {0} OF 4",
    "Así mero. Se ve la nube desde aquí.": "That's it. I can see the cloud from here.", "Más bajito: a menos de 20 metros": "Lower: under 20 meters",
    "¡Nicanor! ¡Desde aquí oigo cómo truena ese motor! ¡Regrésate ya!": "Nicanor! I can hear that engine sputtering from here! Come back now!",
    "¡El motor está fallando! Aterriza en la pista de Tepalcate.": "The engine is failing! Land on the Tepalcate runway.",
    "Ya voy, ya voy… aguanta, Golondrina.": "Coming, coming… hang on, Golondrina.", "CÓMO ATERRIZAR": "HOW TO LAND",
    "Alinéate con la pista y pasa": "Line up with the runway and fly", "bajito": "low", "encima (menos de 40 m): la Golondrina": "over it (under 40 m): the Golondrina",
    "aterriza y frena sola": "lands and brakes by herself", "¡Eres el mejor piloto del mundo!": "You're the best pilot in the world!",
    "Del mundo no, Güero. Nomás de Tepalcate.": "Not the world, Güero. Just Tepalcate.", "Un día de estos no vas a llegar, Nicanor.": "One of these days you won't make it back, Nicanor.",
    "Los zopilotes siempre regresan.": "Zopilotes always come back.",
    // Capítulo 2
    "CAPÍTULO 2": "CHAPTER 2", "LA CARTA DEL BANCO": "THE BANK LETTER", "BANCO AGRÍCOLA DE LA SIERRA": "SIERRA AGRICULTURAL BANK",
    "Tepalcate, a 14 de marzo de 1983.": "Tepalcate, March 14, 1983.", "Sr. Nicanor Ledesma:": "Mr. Nicanor Ledesma:",
    "Le notificamos que cuenta con": "This is to notify you that you have", "treinta (30) días": "thirty (30) days", "para liquidar su adeudo de": "to pay off your debt of",
    "pesos.": "pesos.", "De lo contrario, el banco procederá al embargo de la aeronave matrícula": "Otherwise, the bank will seize the aircraft with registration",
    ", «La Golondrina».": ", “La Golondrina”.",
    "Banco Agrícola de la Sierra… cuenta con treinta días para pagar cuatrocientos ochenta mil pesos… o el banco embarga la aeronave… La Golondrina.": "Sierra Agricultural Bank… you have thirty days to pay four hundred eighty thousand pesos… or the bank seizes the aircraft… the Golondrina.",
    "Treinta días, amá. Si nos quitan la Golondrina, no tenemos nada.": "Thirty days, Ma. If they take the Golondrina, we have nothing.",
    "¿Qué tiene? ¿Por qué llora?": "What's wrong? Why are you crying?", "Nada, mijo. Es que tu papá… tu papá recibió una carta igualita.": "Nothing, mijo. It's just that your father… your father got a letter just like it.",
    "¿Y qué hizo?": "And what did he do?", "Se fue a volar.": "He went flying.", "Y ya no regresó.": "And he never came back.",
    // Capítulo 3
    "CAPÍTULO 3": "CHAPTER 3", "LA CARRETERA": "THE HIGHWAY", "TORMENTA": "STORM",
    "(radio) Nicanor, ¿me oyes? Se fue la luz en todo Tepalcate y la pista está hecha un lodazal. ¡No bajes aquí!": "(radio) Nicanor, can you hear me? The power's out in all of Tepalcate and the runway is a mud pit. Don't land here!",
    "Nicanor, ¿me oyes? Se fue la luz en todo Tepalcate y la pista está hecha un lodazal. ¡No bajes aquí!": "Nicanor, can you hear me? The power's out in all of Tepalcate and the runway is a mud pit. Don't land here!",
    "Me queda gasolina para diez minutos, Itzel. ¿Dónde quieres que baje, en el río?": "I've got ten minutes of fuel left, Itzel. Where do you want me to land, the river?",
    "La carretera federal. Está derechita junto al pueblo… nomás fíjate en los tráilers.": "The federal highway. It runs straight past town… just watch out for the trucks.",
    "Aterriza en la carretera federal. Cuidado con los tráilers.": "Land on the federal highway. Watch out for the trucks.", "CARRETERA": "HIGHWAY",
    "La tormenta te tumbó. Vuela más despacio y alinéate con la carretera.": "The storm knocked you down. Fly slower and line up with the highway.",
    "Te estampaste contra un tráiler.": "You slammed into a truck.", "La pista estaba hecha lodo y la Golondrina se clavó. Itzel te lo advirtió.": "The runway was mud and the Golondrina nosed in. Itzel warned you.",
    "Te atascaste en el monte. Tenías que bajar en la carretera.": "You got stuck in the brush. You had to land on the highway.",
    "Bravo. Bravísimo.": "Bravo. Bravissimo.", "Su papá también aterrizaba así, Nicanor. Sin miedo y sin permiso.": "Your father used to land like that too, Nicanor. No fear and no permission.",
    "¿Usted conoció a mi papá?": "You knew my father?",
    "«Lo que el viento se lleva, el viento lo regresa.» Venga a verme. Tengo trabajo para un piloto como usted.": "“What the wind takes, the wind brings back.” Come see me. I have work for a pilot like you.",
    "Y no se preocupe por el banco. De eso me encargo yo… si usted quiere.": "And don't worry about the bank. I'll take care of that… if you like.",
    // Capítulo 4
    "CAPÍTULO 4": "CHAPTER 4", "LAS CAJAS": "THE CRATES", "ATARDECER": "SUNSET",
    "Café de la sierra, Nicanor. Del mejor.": "Coffee from the sierra, Nicanor. The finest.", "¿Y por qué no lo mandan en camión?": "So why not send it by truck?",
    "Porque los caminos tienen ojos, y el cielo no. No pregunte, no abra, no se detenga.": "Because roads have eyes, and the sky doesn't. Don't ask, don't open, don't stop.",
    "Lo esperan en la pista de la Selva Muda, cañón abajo. Le pago lo de un año.": "They're expecting you at the Selva Muda runway, down the canyon. I'll pay you a year's worth.",
    "Despega con la carga. Pesa más: vas a necesitar más pista.": "Take off with the cargo. It's heavier: you'll need more runway.",
    "Lleva la carga a la pista de la Selva Muda, cañón abajo.": "Take the cargo to the Selva Muda runway, down the canyon.",
    "Siga el río, Nicanor. La pista está junto al agua.": "Follow the river, Nicanor. The runway is by the water.",
    "Rueda hasta el campamento y frena para que descarguen.": "Taxi to the camp and brake so they can unload.", "CAMPAMENTO": "CAMP", "DESCARGANDO… {0}%": "UNLOADING… {0}%",
    "Ándele, ya váyase. Aquí no se queda nadie.": "Go on, get out of here. Nobody stays here.", "Regresa a Tepalcate.": "Go back to Tepalcate.",
    "Ya pagué el banco, Itzel. La Golondrina es nuestra.": "I paid the bank, Itzel. The Golondrina is ours.", "¿De dónde sacaste tanto dinero?": "Where did you get that much money?",
    "Un flete. Café.": "A cargo run. Coffee.", "Café.": "Coffee.", "…Ajá.": "…Uh-huh.", "Era la primera vez que Nicanor le mentía a Itzel.": "It was the first time Nicanor ever lied to Itzel.",
    // Capítulo 5
    "CAPÍTULO 5": "CHAPTER 5", "LA GARGANTA DEL DIABLO": "THE DEVIL'S GORGE",
    "(radio) Regla de oro, muchacho: en la Garganta del Diablo, pegadito al suelo. Ahí el radar no ve ni a Dios.": "(radio) Golden rule, kid: in the Devil's Gorge, stay glued to the ground. Down there radar can't see God himself.",
    "Regla de oro, muchacho: en la Garganta del Diablo, pegadito al suelo. Ahí el radar no ve ni a Dios.": "Golden rule, kid: in the Devil's Gorge, stay glued to the ground. Down there radar can't see God himself.",
    "Si subes de sesenta metros, el radar te ve. Sigue los aros.": "If you go above sixty meters, radar sees you. Follow the rings.",
    "Despega y entra a la Garganta, rumbo a los aros.": "Take off and enter the Gorge, toward the rings.", "ARO 1": "RING 1",
    "Pasa por los aros a menos de 60 m del suelo.": "Fly through the rings less than 60 m above the ground.", "¡Baja! El radar te está viendo": "Get down! Radar can see you",
    "El radar te detectó. En la Garganta se vuela pegado al suelo.": "Radar spotted you. In the Gorge you fly glued to the ground.", "ARO": "RING", "ARO {0} DE 7": "RING {0} OF 7",
    "¿Tú eres el famoso Zopilote? Yo soy el Cuervo. A ver quién llega primero a la Selva Muda.": "So you're the famous Zopilote? I'm the Crow. Let's see who reaches Selva Muda first.",
    "Carrera: gánale al Cuervo pasando por los aros hasta la Selva Muda.": "Race: beat the Crow through the rings to Selva Muda.", "Vas.": "Go.",
    "ARO {0} DE {1} · {2}": "RING {0} OF {1} · {2}", "ARO {0} DE {1}": "RING {0} OF {1}",
    "EL CUERVO VA ADELANTE": "THE CROW IS AHEAD", "VAS ADELANTE": "YOU'RE AHEAD",
    "Chocaste con el Cuervo.": "You crashed into the Crow.", "El Cuervo llegó primero a la Selva Muda.": "The Crow reached Selva Muda first.",
    "Nada mal, Zopilote. Nada mal.": "Not bad, Zopilote. Not bad.", "Pero el cielo es chico. Nos vamos a volver a ver.": "But the sky is small. We'll meet again.",
    "(radio) Bienvenido a la familia, Nicanor.": "(radio) Welcome to the family, Nicanor.", "Bienvenido a la familia, Nicanor.": "Welcome to the family, Nicanor.",
    "«Bienvenido a la familia». Esa noche, Nicanor no pudo dormir.": "“Welcome to the family.” That night, Nicanor couldn't sleep.",
    "Despega: sube el motor y, pasando 90 km/h, jala hacia ti.": "Take off: raise the throttle and, past 90 km/h, pull back.",
    "Aterriza en {0}.": "Land at {0}.", "¡Te están disparando! Baja al fondo del cañón": "They're shooting at you! Get down to the canyon floor",
    // Capítulo 6
    "ACTO 2 · CAPÍTULO 6": "ACT 2 · CHAPTER 6", "LUCES APAGADAS": "LIGHTS OUT",
    "Esta noche vuela sobre el mar, Nicanor. Sin luces. Si lo ven desde la costa… yo no lo conozco.": "Tonight you fly over the sea, Nicanor. No lights. If they see you from the coast… I don't know you.",
    "¿Y si me ve la Marina?": "And if the Navy sees me?", "Entonces vuele más bajo que las olas.": "Then fly lower than the waves.",
    "Despega sin luces. Esta noche nadie te debe ver.": "Take off with no lights. Tonight nobody can see you.",
    "Sal al mar por la boca del cañón. Vuela bajito.": "Head out to sea through the canyon mouth. Fly low.", "MAR": "SEA",
    "Nicanor, ¿dónde andas? Ya es la tercera noche que no llegas.": "Nicanor, where are you? That's the third night you haven't come home.",
    "Trabajando, Itzel. Duérmete.": "Working, Itzel. Go to sleep.",
    "Ve a la Playa del Faro pegado al agua. Que no te alcance el reflector de la Marina.": "Go to Playa del Faro skimming the water. Don't let the Navy searchlight catch you.",
    "PLAYA": "BEACH", "REFLECTOR": "SEARCHLIGHT", "¡El reflector! Sal de la luz": "The searchlight! Get out of the light",
    "La Marina te vio. Esquiva el reflector y vuela pegado al agua.": "The Navy saw you. Dodge the searchlight and skim the water.", "Muy alto: desde la costa te ven. Baja": "Too high: they can see you from the coast. Go lower",
    "Rueda hasta la palapa y frena para que descarguen.": "Taxi to the palapa and brake so they can unload.", "PALAPA": "PALAPA",
    "Apague el motor, piloto. Aquí el ruido se oye hasta el faro.": "Kill the engine, pilot. Out here the noise carries all the way to the lighthouse.",
    "Treinta mil pesos por una noche. Mi papá nunca vio tanto dinero junto.": "Thirty thousand pesos for one night. My father never saw that much money at once.",
    // Capítulo 7
    "CAPÍTULO 7": "CHAPTER 7", "ATRAPADO": "CAUGHT", "Regresa a Tepalcate y aterriza. Ya casi amanece.": "Go back to Tepalcate and land. It's almost dawn.",
    "Manos donde las vea, Ledesma. Bájese despacito.": "Hands where I can see them, Ledesma. Step down slowly.", "Comandante, nomás vengo de fumigar.": "Commander, I'm just back from crop-dusting.",
    "¿De noche? ¿Sobre el mar? Qué plagas tan raras hay en el agua.": "At night? Over the sea? Strange pests they've got in the water.",
    "Tranquila, comandante. Déjeme hablar con el muchacho.": "Easy, commander. Let me talk to the kid.",
    "Nicanor, ¿verdad? Yo trabajo para gente que quiere lo mismo que usted: que el Poeta caiga.": "Nicanor, right? I work for people who want the same thing you do: for the Poet to fall.",
    "Yo no quiero que caiga nadie. Yo quiero pagar mis deudas.": "I don't want anybody to fall. I want to pay my debts.",
    "Perfecto. Yo también le pago. Usted lleva unas cajas a la sierra… y me trae fotos de la hacienda del Poeta.": "Perfect. I'll pay you too. You fly some crates into the sierra… and bring me photos of the Poet's hacienda.",
    "O se va a la cárcel hoy mismo. Usted escoge, piloto.": "Or you go to jail today. Your choice, pilot.", "…¿Dónde firmo?": "…Where do I sign?",
    "Aquí no se firma nada, amigo. Eso es lo bonito.": "Nobody signs anything here, amigo. That's the beauty of it.",
    "Desde esa noche, Nicanor trabajó para los dos bandos.": "From that night on, Nicanor worked for both sides.",
    // Capítulo 8
    "CAPÍTULO 8": "CHAPTER 8", "FOTOS DESDE ARRIBA": "PHOTOS FROM ABOVE",
    "Pase dos veces sobre la Hacienda El Silencio. Una para la cámara… y otra para que parezca que se perdió.": "Pass over Hacienda El Silencio twice. Once for the camera… and once so it looks like you got lost.",
    "Si el Poeta me ve tomando fotos, ya no voy a necesitar avioneta.": "If the Poet sees me taking photos, I won't need a plane anymore.",
    "Por eso no lo va a ver. Usted es el mejor, ¿no?": "That's why he won't see you. You're the best, aren't you?",
    "Pasa sobre la Hacienda El Silencio, a menos de 150 m de altura: la cámara dispara sola.": "Fly over Hacienda El Silencio, below 150 m: the camera fires by itself.",
    "Aléjate y vuelve a pasar: la segunda foto.": "Fly away and pass again: the second photo.", "FOTO {0} DE 2": "PHOTO {0} OF 2", "HACIENDA": "HACIENDA", "📷 FOTO {0} DE 2": "📷 PHOTO {0} OF 2",
    "Nicanor… qué sorpresa verlo por aquí. ¿Se le perdió algo?": "Nicanor… what a surprise to see you around here. Lose something?",
    "Nomás probando el motor, don Evaristo. Itzel le cambió unas piezas.": "Just testing the engine, Don Evaristo. Itzel swapped out some parts.",
    "Qué bueno. Una máquina que falla… es una máquina que hay que tirar.": "Good. A machine that fails… is a machine you throw away.",
    "Ya lo sabe… o nomás está jugando conmigo.": "He already knows… or he's just playing with me.",
    // Capítulo 9
    "CAPÍTULO 9": "CHAPTER 9", "EL CUERVO CAE": "THE CROW GOES DOWN",
    "Zopilote… me dieron. Se me está apagando el motor.": "Zopilote… I'm hit. My engine's dying.",
    "Voy a caer en la Selva Muda. Si me oyes… no vengas. No vale la pena.": "I'm going down in Selva Muda. If you hear me… don't come. It's not worth it.",
    "Cállate y prende una bengala, Cuervo.": "Shut up and light a flare, Crow.", "Busca la luz roja de la bengala en la Selva Muda.": "Look for the red light of the flare in Selva Muda.",
    "BENGALA": "FLARE", "¿Por qué viniste?": "Why did you come?", "Porque el cielo es chico. Tú lo dijiste.": "Because the sky is small. You said so.",
    "Te debo una, Zopilote. Y yo siempre pago.": "I owe you one, Zopilote. And I always pay.",
    // Capítulo 10
    "CAPÍTULO 10": "CHAPTER 10", "LA FIESTA": "THE PARTY", "Lo esperamos, Nicanor. Esta noche la fiesta es para usted.": "We're expecting you, Nicanor. Tonight the party is for you.",
    "Aterriza en la pista de la Hacienda El Silencio. Ya empezó la fiesta.": "Land on the Hacienda El Silencio runway. The party has started.",
    "Señores… un brindis por el mejor piloto de la sierra. Por Nicanor.": "Gentlemen… a toast to the best pilot in the sierra. To Nicanor.",
    "El que nace para volar, no se arrastra. ¡Salud!": "Those born to fly don't crawl. Cheers!", "Dicen que eres igualito a tu papá, Zopilote.": "They say you're just like your father, Zopilote.",
    "¿Tú conociste a mi papá?": "You knew my father?", "Todos aquí lo conocieron. Volaba para el Poeta. De vigía.": "Everybody here knew him. He flew for the Poet. As a lookout.",
    "Eso es mentira.": "That's a lie.", "Pregúntale a tu mamá por qué nunca quiso que volaras.": "Ask your mom why she never wanted you to fly.",
    // Capítulo 11
    "CAPÍTULO 11": "CHAPTER 11", "LA VERDAD DE MAMÁ": "MOM'S TRUTH", "Amá… ¿mi papá trabajaba para el Poeta?": "Ma… did my father work for the Poet?",
    "¿Quién te dijo eso?": "Who told you that?", "No importa quién. Dígame la verdad.": "It doesn't matter who. Tell me the truth.",
    "Sí, mijo. Volaba para él. Por la deuda… igual que tú.": "Yes, mijo. He flew for him. Because of the debt… just like you.",
    "Un día quiso salirse. Fue a ver a la policía.": "One day he wanted out. He went to the police.", "Y esa misma semana, el Poeta le pidió un último vuelo.": "And that same week, the Poet asked him for one last flight.",
    "…Y no regresó.": "…And he never came back.", "La Golondrina regresó sola, en un camión, toda quemada. Tu papá no.": "The Golondrina came back alone, on a truck, all burned up. Your father didn't.",
    "El hombre que me trata como hijo… mató a mi papá.": "The man who treats me like a son… killed my father.",
    "Por eso lloré con la carta, Nicanor. Porque ya sabía cómo iba a terminar.": "That's why I cried over the letter, Nicanor. Because I already knew how it would end.",
    "FIN DEL ACTO DOS": "END OF ACT TWO",
    // Capítulo 12
    "ACTO 3 · CAPÍTULO 12": "ACT 3 · CHAPTER 12", "WHITLOCK TE VENDE": "WHITLOCK SELLS YOU OUT", "Nicanor, escúcheme bien. Los planes cambiaron.": "Nicanor, listen carefully. The plans have changed.",
    "Mis jefes hicieron un trato con el Poeta. Armas… a cambio de silencio.": "My bosses made a deal with the Poet. Guns… in exchange for silence.",
    "¿Y mis fotos?": "And my photos?", "Ya las tiene él. Lo siento, amigo. No es personal… son negocios.": "He has them now. Sorry, amigo. It's not personal… it's business.",
    "Nicanor. Le di casa, dinero y familia. Y usted me tomó fotos.": "Nicanor. I gave you a home, money and a family. And you took pictures of me.",
    "Al pájaro que muerde la mano… se le cortan las alas.": "A bird that bites the hand… gets its wings clipped.", "Usted me quitó a mi papá primero.": "You took my father from me first.",
    "Entonces ya sabe cómo termina esto.": "Then you know how this ends.",
    "¡Helicópteros! Piérdelos: vuela pegado al fondo del cañón, rumbo a Tepalcate.": "Helicopters! Lose them: hug the canyon floor, heading for Tepalcate.",
    "DAÑO": "DAMAGE", "HELICÓPTEROS A {0} M": "HELICOPTERS {0} M AWAY",
    "Los helicópteros te derribaron. Vuela abajo de 40 m: entre los cerros no te pueden apuntar.": "The helicopters shot you down. Fly below 40 m: between the hills they can't aim at you.",
    "Los helicópteros se regresaron. Pero el Poeta ya sabía dónde vivía Nicanor.": "The helicopters turned back. But the Poet already knew where Nicanor lived.",
    // Capítulo 13
    "CAPÍTULO 13": "CHAPTER 13", "FUEGO EN TEPALCATE": "FIRE IN TEPALCATE", "¡Zopilote! ¡Están quemando el hangar! ¡Itzel está adentro!": "Zopilote! They're burning the hangar! Itzel's inside!",
    "¡Aguanta, Güero! ¡Ya voy!": "Hang on, Güero! I'm coming!", "¡Aterriza en Tepalcate antes de que se caiga el hangar!": "Land in Tepalcate before the hangar collapses!",
    "QUEDAN {0} SEGUNDOS": "{0} SECONDS LEFT", "Llegaste tarde: el hangar se vino abajo.": "You were too late: the hangar came down.",
    "Nicanor… no veo nada… el humo…": "Nicanor… I can't see anything… the smoke…", "¡Itzel! ¡Dame la mano!": "Itzel! Give me your hand!",
    "Te lo dije… un día no ibas a llegar.": "I told you… one day you wouldn't make it.", "Pero llegué.": "But I made it.", "Sí. Llegaste.": "Yes. You made it.",
    // Capítulo 14
    "CAPÍTULO 14": "CHAPTER 14", "LA COMANDANTE": "THE COMMANDER", "NUBLADO": "OVERCAST",
    "Tranquilo, Ledesma. Si quisiera arrestarlo, ya estaría esposado.": "Relax, Ledesma. If I wanted to arrest you, you'd already be in cuffs.",
    "¿Entonces qué quiere?": "Then what do you want?", "Que testifique. Usted declara contra el Poeta… y yo protejo a su familia.": "I want you to testify. You testify against the Poet… and I protect your family.",
    "¿Y por qué le voy a creer?": "And why should I believe you?", "Porque su papá también vino a verme, Ledesma.": "Because your father came to see me too, Ledesma.",
    "Llegó tarde. No deje que a usted le pase lo mismo.": "He came too late. Don't let the same thing happen to you.",
    // Capítulo 15
    "CAPÍTULO 15": "CHAPTER 15", "Nicanor… tengo aquí a un niño que dice que usted es el mejor piloto del mundo.": "Nicanor… I have a boy here who says you're the best pilot in the world.",
    "¡Zopilote! ¡No vengas! ¡Es una trampa!": "Zopilote! Don't come! It's a trap!",
    "Venga solo a la Hacienda El Silencio. Si no viene… el niño aprende a volar sin avioneta.": "Come alone to Hacienda El Silencio. If you don't… the boy learns to fly without a plane.",
    "Si le toca un pelo, Poeta, no va a haber cielo donde esconderse.": "Touch one hair on his head, Poet, and there won't be a sky big enough to hide in.",
    "Ve solo a la Hacienda El Silencio y aterriza en su pista.": "Go alone to Hacienda El Silencio and land on its runway.",
    "¡Sabía que ibas a venir! ¡Sabía!": "I knew you'd come! I knew it!", "Agárrate fuerte, Güero. Hoy sí te llevo.": "Hold on tight, Güero. Today I'm taking you.",
    "¡Despega ya, con el Güero a bordo!": "Take off now, with Güero on board!", "¡Te persiguen! Vuela bajito y regresa a Tepalcate.": "They're chasing you! Fly low and get back to Tepalcate.",
    "¡Zopilote! ¡Traes dos helicópteros atrás! ¡Yo me encargo!": "Zopilote! You've got two helicopters on your tail! I'll handle them!",
    "Te dije que yo siempre pago.": "I told you I always pay.",
    "Los helicópteros te derribaron. Vuela abajo de 40 m para que no te apunten.": "The helicopters shot you down. Fly below 40 m so they can't aim at you.",
    // Capítulo 16
    "CAPÍTULO 16": "CHAPTER 16", "La Golondrina es la única que nadie anda buscando. Está vieja… pero yo la arreglé.": "The Golondrina is the only plane nobody's looking for. She's old… but I fixed her up.",
    "Yo me quedo, mijo. Esta es mi casa. Llévatelos a ellos.": "I'm staying, mijo. This is my home. Take them with you.", "Amá, no la voy a dejar aquí.": "Ma, I'm not leaving you here.",
    "Tú vuela. Yo te espero con la radio prendida… como esperaba a tu papá.": "You fly. I'll wait for you with the radio on… like I used to wait for your father.",
    "ESA NOCHE": "THAT NIGHT", "Llévalos al mar: sigue el cañón hacia el poniente.": "Take them to the sea: follow the canyon west.", "EL MAR": "THE SEA",
    "Nicanor… el motor está tosiendo otra vez.": "Nicanor… the engine is coughing again.", "Ya sé. Aguanta, Golondrina… una más.": "I know. Hang on, Golondrina… one more.",
    "¿Vamos a llegar?": "Are we going to make it?", "Siempre llegamos, Güero.": "We always make it, Güero.", "¿Regresas… o huyes?": "Go back… or run?",
    // Créditos
    "Una historia de la Sierra de Abajo · 1983": "A story from the Sierra de Abajo · 1983", "Un juego de": "A game by", "Estudio de videojuegos": "Video game studio",
    "el Zopilote": "the Zopilote", "la mecánica": "the mechanic", "la mamá": "the mother", "El Poeta": "The Poet", "el patrón": "the boss",
    "el hermanito": "the little brother", "El Cuervo": "The Crow", "el rival": "the rival", "la ley": "the law", "el gringo": "the gringo",
    "Voces": "Voices", "Reparto": "Cast", "Generadas con ElevenLabs": "Generated with ElevenLabs", "Música": "Music",
    "Licencia Creative Commons: By Attribution 4.0": "Creative Commons License: By Attribution 4.0", "Cielo y texturas": "Sky and textures", "Motor 3D": "3D engine",
    "Hecho con la ayuda de": "Made with the help of", "Para los pilotos de la sierra": "For the pilots of the sierra", "que salieron al amanecer": "who took off at dawn",
    "y no regresaron.": "and never came back.", "GRACIAS POR JUGAR": "THANKS FOR PLAYING", "Los zopilotes siempre regresan": "Zopilotes always come back",
    "SALTAR ›": "SKIP ›", "SALTAR \u203A": "SKIP \u203A",
    // Finales
    "FINAL": "ENDING", "Nicanor Ledesma, ¿jura decir la verdad?": "Nicanor Ledesma, do you swear to tell the truth?", "Sí. Toda.": "Yes. All of it.",
    "El Poeta cayó en marzo. Nicanor, en abril.": "The Poet fell in March. Nicanor, in April.", "SEIS AÑOS DESPUÉS": "SIX YEARS LATER",
    "Te traje algo. Es la foto de mi escuela de pilotos.": "I brought you something. It's the picture from my flight school.",
    "¿Ves al de la primera fila, el del uniforme? Ya no deja que le digan Güero.": "See the one in the front row, in the uniform? He won't let anyone call him Güero anymore.",
    "Ahora se llama Nicanor. Él solito se cambió el nombre.": "Now his name is Nicanor. He changed it himself.", "…Los zopilotes siempre regresan.": "…Zopilotes always come back.",
    "Isla Ultramar. Nadie lo buscó nunca.": "Isla Ultramar. Nobody ever came looking for him.",
    "Amá… ¿me escucha? Aquí estoy bien. Hace calor… y hay mucho cielo.": "Ma… can you hear me? I'm fine here. It's hot… and there's lots of sky.",
    "¿Amá?": "Ma?", "Cada noche, Nicanor prendía la radio. Y nadie contestaba.": "Every night, Nicanor turned on the radio. And nobody answered.",
    "FINAL SECRETO": "SECRET ENDING", "EL DUELO": "THE DUEL", "Usted y yo, Nicanor. Como debió ser desde el principio.": "You and me, Nicanor. As it should have been from the start.",
    "Lo que el viento se lleva…": "What the wind takes…", "…el viento lo regresa. Y hoy el viento soy yo.": "…the wind brings back. And today, I am the wind.",
    "Acorrala al Poeta: quédate detrás de él, a menos de 150 m.": "Corner the Poet: stay behind him, within 150 m.", "ACORRALADO": "CORNERED",
    "EL POETA": "THE POET", "LO TIENES": "YOU'VE GOT HIM", "SE TE ESCAPA": "HE'S GETTING AWAY", "ACÉRCATE POR DETRÁS": "GET IN BEHIND HIM",
    "SE ALCANZA": "CLOSING IN", "SE PERDIÓ": "LOST HIM",
    "Zopilote, yo te cubro. ¡Acábalo!": "Zopilote, I've got your back. Finish him!", "El Poeta se escapó por la Garganta.": "The Poet escaped through the Gorge.",
    "El Poeta salió de la Garganta y se escapó.": "The Poet left the Gorge and got away.", "Chocaste con el Poeta.": "You crashed into the Poet.",
    "Esa tarde, sobre la Garganta del Diablo, el Poeta voló por última vez.": "That afternoon, over the Devil's Gorge, the Poet flew for the last time.",
    "¿Mijo? ¿Me escuchas?": "Mijo? Can you hear me?", "Ya voy, amá. Ya voy para la casa.": "I'm coming, Ma. I'm coming home.",
    // Hangar y trabajos
    "ROJA CLÁSICA": "CLASSIC RED", "AZUL CIELO": "SKY BLUE", "VERDE SIERRA": "SIERRA GREEN", "NEGRA DE NOCHE": "NIGHT BLACK", "DORADA": "GOLD",
    "MOTOR REFORZADO": "UPGRADED ENGINE", "Más empuje: despegas en menos pista y vuelas más rápido.": "More thrust: shorter takeoffs and higher speed.",
    "TREN REFORZADO": "REINFORCED LANDING GEAR", "Aguanta aterrizajes duros sin romperse.": "Survives hard landings without breaking.",
    "Playa del Faro": "Playa del Faro", "Fumigar las parcelas de don Chema": "Dust Don Chema's fields", "Una pasada bajita sobre las cuatro parcelas, y regresas.": "One low pass over the four fields, then come back.",
    "Correo a la Selva Muda": "Mail to Selva Muda", "Entrega antes de que se acabe el tiempo.": "Deliver before time runs out.",
    "Turistas a la Garganta del Diablo": "Tourists to the Devil's Gorge", "Pasa por los 8 aros del cañón: quieren fotos.": "Fly through the canyon's 8 rings: they want photos.",
    "Correo a la Playa del Faro": "Mail to Playa del Faro", "Cartas para los pescadores. Hay prisa.": "Letters for the fishermen. It's urgent.",
    "Medicinas a Tepalcate": "Medicine to Tepalcate", "Doña Cuca las espera para el pueblo.": "Doña Cuca is waiting for them for the town.",
    "Flete: cajas a la Playa del Faro": "Cargo: crates to Playa del Faro", "Abajo de 60 m todo el camino: arriba te ve el radar.": "Below 60 m the whole way: above that, radar sees you.",
    "Pescado fresco a Tepalcate": "Fresh fish to Tepalcate", "Llega antes de que se eche a perder.": "Get there before it spoils.",
    "Flete: cajas a la Selva Muda": "Cargo: crates to Selva Muda", "Pegado al cañón, abajo de 60 m.": "Hug the canyon, below 60 m.",
    "Vuelo de prueba del mecánico": "Mechanic's test flight", "Sube a 150 m para probar el motor arreglado… y regresa como puedas.": "Climb to 150 m to test the repaired engine… and get back however you can.",
    "Víveres en paracaídas": "Supply drop", "Suelta 3 cajas sobre el humo del rancho. Paga según qué tan cerca caigan.": "Drop 3 crates on the ranch smoke. Pays by how close they land.",
    "Carga caliente a la Playa del Faro": "Hot cargo to Playa del Faro", "Te va a seguir un helicóptero federal: piérdelo antes de aterrizar.": "A federal helicopter will follow you: lose it before landing.",
    "Medicinas de noche a El Silencio": "Night medicine run to El Silencio", "Ya oscureció. Solo hay fogatas para marcar la pista.": "It's dark now. Only bonfires mark the runway.",
    "Encargo del Poeta": "The Poet's errand", "Cajas a la Playa del Faro. Bajo el radar y sin preguntar.": "Crates to Playa del Faro. Under the radar, no questions asked.",
    "TRABAJOS ·": "JOBS ·", "TRABAJOS · {0}": "JOBS · {0}", "TRABAJOS": "JOBS", "DINERO": "MONEY", "Toca TRABAJOS para ver qué hay en esta pista.": "Tap JOBS to see what's available at this runway.",
    "Pasa bajito sobre cualquier pista con el motor a la mitad: aterriza sola. Ahí verás los trabajos.": "Fly low over any runway at half throttle: she lands by herself. You'll see the jobs there.",
    "· ZOPILOTES DORADOS": "· GOLDEN ZOPILOTES", "ZOPILOTES DORADOS {0} DE {1}": "GOLDEN ZOPILOTES {0} OF {1}", "TRABAJOS · DINERO {0}": "JOBS · MONEY {0}", "DINERO {0}": "MONEY {0}",
    "Aquí todavía nadie te conoce. Sigue la historia y te van a dar trabajo.": "Nobody knows you here yet. Keep playing the story and they'll give you work.",
    "SEGUIR VOLANDO": "KEEP FLYING", "HANGAR": "HANGAR", "{0} · DINERO {1}": "{0} · MONEY {1}", "AVIONETAS": "PLANES",
    "La de tu papá. Ligera y fácil de girar.": "Your father's. Light and easy to turn.", "EL CÓNDOR": "THE CÓNDOR",
    "Grande y rápido: carga más y paga 50% más en entregas y fletes. Pesa más y gira más lento.": "Big and fast: carries more and pays 50% more on deliveries and cargo runs. Heavier and turns slower.",
    "MEJORAS": "UPGRADES", "PINTURA": "PAINT", "¡EL CÓNDOR ES TUYO!": "THE CÓNDOR IS YOURS!", "USAR": "USE", "INSTALADO": "INSTALLED", "PUESTA": "ON",
    "Algo salió mal.": "Something went wrong.", "¡TRABAJO TERMINADO! +{0}": "JOB COMPLETE! +{0}", "TRABAJO FALLIDO": "JOB FAILED", "REINTENTAR": "RETRY",
    "Lleva la entrega a {0} y aterriza ahí.": "Take the delivery to {0} and land there.", "QUEDAN": "LEFT", "SEGUNDOS": "SECONDS",
    "Se acabó el tiempo. Vuela directo, con el motor arriba de 80 %.": "Time's up. Fly straight, with the throttle above 80 %.",
    "Lleva las cajas a {0}. Abajo de 60 m: arriba te ve el radar.": "Take the crates to {0}. Below 60 m: above that, radar sees you.",
    "¡Te ve el radar! Baja de 60 m": "Radar sees you! Get below 60 m", "El radar te vio. Vuela pegado al suelo, abajo de 60 m.": "Radar saw you. Fly close to the ground, below 60 m.",
    "Listo. Regresa y aterriza en Tepalcate.": "Done. Go back and land in Tepalcate.",
    "Paseo de turistas: pasa por los 8 aros de la Garganta, en orden.": "Tourist ride: fly through the Gorge's 8 rings, in order.",
    "¡Les encantó! Regresa a Tepalcate y aterriza suavecito.": "They loved it! Go back to Tepalcate and land gently.",
    "Despega y sube a 150 m sobre el suelo para probar el motor.": "Take off and climb to 150 m above the ground to test the engine.", "ALTURA": "ALTITUDE",
    "¡EL MOTOR TOSE!": "THE ENGINE IS COUGHING!", "¡Falla el motor! Baja la nariz para no perder velocidad y aterriza en la pista más cercana.": "Engine failure! Lower the nose to keep your speed and land on the nearest runway.",
    "Vuela al humo del rancho y suelta las 3 cajas: botón SOLTAR CAJA (o la barra espaciadora). Bajito y despacio caen más cerca. El humo te dice para dónde las lleva el viento.": "Fly to the ranch smoke and drop the 3 crates: DROP CRATE button (or the space bar). Low and slow, they land closer. The smoke shows you which way the wind carries them.",
    "RANCHO": "RANCH", "SOLTAR CAJA ·": "DROP CRATE ·", "SOLTAR CAJA · {0}": "DROP CRATE · {0}", "EN EL MAR": "IN THE SEA", "AL MAR": "IN THE SEA",
    "¡EN EL BLANCO!": "BULLSEYE!", "¡CERCA!": "CLOSE!", "CAJA {0}: {1} · {2}": "CRATE {0}: {1} · {2}",
    "CAJAS POR SOLTAR {0} · EN EL SUELO {1} DE 3{2}": "CRATES LEFT {0} · ON THE GROUND {1} OF 3{2}", "· ÚLTIMA A": "· LAST ONE",
    "Ninguna caja cayó cerca. Suéltala un poquito ANTES de pasar sobre la X: la caja sigue avanzando al caer.": "No crate landed close. Drop it a little BEFORE you pass over the X: the crate keeps moving forward as it falls.",
    "Lleva la carga a {0}. Si te sigue la patrulla, piérdela antes de aterrizar.": "Take the cargo to {0}. If the patrol follows you, lose it before landing.",
    "PERDIENDO AL HELICÓPTERO": "LOSING THE HELICOPTER", "¡UN HELICÓPTERO FEDERAL TE SIGUE!": "A FEDERAL HELICOPTER IS FOLLOWING YOU!",
    "¡Te sigue un helicóptero! Vuela bajito (menos de 40 m) o aléjate para perderlo. No aterrices con él encima.": "A helicopter is following you! Fly low (under 40 m) or get away to lose it. Don't land with it overhead.",
    "¡LO PERDISTE!": "YOU LOST IT!", "Ya no te ven. Aterriza en {0}.": "They can't see you anymore. Land at {0}.",
    "Aterrizaste con el helicóptero encima. Piérdelo primero: vuela bajito o métete al cañón.": "You landed with the helicopter overhead. Lose it first: fly low or duck into the canyon.",
    "Ya es de noche. Lleva las medicinas a {0}: busca las fogatas y aterriza entre ellas.": "It's night now. Take the medicine to {0}: find the bonfires and land between them.",
    "PERDIENDO A LA PATRULLA": "LOSING THE PATROL", "¡Te sigue una patrulla federal! Vuela bajito (menos de 60 m) para perderla.": "A federal patrol is following you! Fly low (under 60 m) to lose it.",
    "¡LA PERDISTE! +$4,000": "YOU LOST IT! +$4,000", "LA PATRULLA SE CANSÓ DE SEGUIRTE": "THE PATROL GAVE UP ON YOU", "¡PATRULLA!": "PATROL!",
    "Se soltó una tormenta: aguanta el viento o aterriza en una pista.": "A storm broke out: ride out the wind or land on a runway.",
    "YA PASÓ LA TORMENTA": "THE STORM HAS PASSED", "¡SE VIENE UNA TORMENTA!": "A STORM IS COMING!", "PASA EL TIEMPO ·": "TIME PASSES ·",
    "cañón": "canyon", "río": "river",
    "¡LOS 20 ZOPILOTES DORADOS! +$50,000 · PINTURA DORADA GRATIS EN EL HANGAR": "ALL 20 GOLDEN ZOPILOTES! +$50,000 · FREE GOLD PAINT IN THE HANGAR",
    "ZOPILOTE DORADO {0} DE 20 +$1,000": "GOLDEN ZOPILOTE {0} OF 20 +$1,000", "BONO DE ATERRIZAJE +{0}": "LANDING BONUS +{0}",
    // Vuelo y HUD
    "Sube el motor para despegar": "Raise the throttle to take off", "¡ARRIBA! ATERRIZAJE CANCELADO": "PULL UP! LANDING CANCELED",
    "MÁS BAJITO: {0} M · BAJA A MENOS DE 40": "LOWER: {0} M · GET BELOW 40", "ATERRIZAJE AUTOMÁTICO": "AUTO-LANDING", "ATERRIZAJE AUTOMÁTICO · FRENANDO": "AUTO-LANDING · BRAKING",
    "Regresa a la sierra": "Head back to the sierra", "¡EN EL CAÑÓN!": "IN THE CANYON!", "¡RASANTE!": "LOW PASS!", "¡RASPASTE EL CAÑÓN!": "YOU SCRAPED THE CANYON!",
    "¡VUELO RASANTE!": "LOW-LEVEL FLIGHT!", "· ¡RÉCORD!": "· RECORD!", "¡Caíste al mar! Volviendo a la pista…": "You crashed into the sea! Back to the runway…",
    "¡Te estrellaste! Volviendo a la pista…": "You crashed! Back to the runway…", "Aterrizaje de seda": "Silky landing", "Baja más suave": "Come down softer",
    "Toca en el centro de la pista": "Touch down in the middle of the runway", "Llega derechito con la pista": "Come in straight with the runway",
    "ATERRIZASTE": "LANDED", "BUEN ATERRIZAJE": "GOOD LANDING", "ATERRIZAJE PERFECTO": "PERFECT LANDING",
    "VIENTO": "WIND", "GAS": "FUEL", "CARGANDO GASOLINA · {0}": "REFUELING · {0}", "TANQUE LLENO": "TANK FULL", "GASOLINA BAJA · ATERRIZA EN CUALQUIER PISTA PARA CARGAR": "LOW FUEL · LAND ON ANY RUNWAY TO REFUEL", "¡SIN GASOLINA! PLANEA HASTA UNA PISTA": "OUT OF FUEL! GLIDE TO A RUNWAY", "VIENTO {0} KM/H": "WIND {0} KM/H", "CABINA": "COCKPIT", "CÁMARA DE ATRÁS": "CHASE CAMERA", "VELOCIDAD": "SPEED", "M SOBRE EL SUELO": "M ABOVE GROUND", "PÉRDIDA": "STALL", "VOLANDO": "FLYING",
    "ARRASTRA PARA GIRAR · PELLIZCA PARA ACERCAR": "DRAG TO ROTATE · PINCH TO ZOOM", "Mantén presionada la foto para guardarla en tu celular": "Press and hold the photo to save it to your phone",
    "OTRA FOTO": "ANOTHER PHOTO", "COMPARTIR": "SHARE", "DESCARGAR": "DOWNLOAD", "OBJETIVO": "OBJECTIVE", "CÁMARA": "CAMERA", "HORA": "TIME",
    "✓ PARTIDA GUARDADA": "✓ GAME SAVED", "FRENO": "BRAKE", "TOCA PARA SEGUIR ›": "TAP TO CONTINUE ›", "SIERRA DE ABAJO · 1983": "SIERRA DE ABAJO · 1983",
    "CARGANDO LA SIERRA…": "LOADING THE SIERRA…",
    "Música: \"Del Rio Bravo\", \"Sancho Panza gets a Latte\" y \"Smoking Gun\" · Kevin MacLeod (incompetech.com) · CC BY 4.0 · Voces: ElevenLabs (elevenlabs.io) · Cielo y texturas: Poly Haven (CC0)": "Music: \"Del Rio Bravo\", \"Sancho Panza gets a Latte\" and \"Smoking Gun\" · Kevin MacLeod (incompetech.com) · CC BY 4.0 · Voices: ElevenLabs (elevenlabs.io) · Sky and textures: Poly Haven (CC0)",
    "TOCA PARA EMPEZAR": "TAP TO START", "ESTUDIO DE VIDEOJUEGOS": "VIDEO GAME STUDIO", "PRESENTA": "PRESENTS",
    // Cabina (instrumentos)
    "GIRO": "TURN", "RUMBO": "HDG", "GAS IZQ": "FUEL L", "GAS DER": "FUEL R", "ACEITE °": "OIL °", "ACEITE PSI": "OIL PSI",
    "MASTER BOMBA LUCES NAV FARO": "MASTER PUMP LIGHTS NAV BEACON", "XB-ZOP · MANIOBRAS PROHIBIDAS": "XB-ZOP · NO AEROBATICS",
  };

  /* ---------- Motor de traducción ---------- */
  const exact = new Map(), pats = [];
  const esc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  for (const [k, v] of Object.entries(EN)) {
    if (k.includes('{0}')) {
      const order = []; const re = esc(k).replace(/\\\{(\d)\\\}/g, (_, n) => { order.push(+n); return '(.*?)'; });
      pats.push([new RegExp('^' + re + '$'), v, order]);
    } else exact.set(k, v);
    // "Texto{0}" donde {0} es HTML: el texto solo también se traduce
    if (k.endsWith('{0}') && !k.slice(0, -3).includes('{') && v.endsWith('{0}')) exact.set(k.slice(0, -3), v.slice(0, -3));
  }
  pats.sort((a, b) => b[0].source.replace(/\(\.\*\?\)/g, '').length - a[0].source.replace(/\(\.\*\?\)/g, '').length);
  // Los mismos textos en MAYÚSCULAS (el juego a veces los pone así)
  const upper = new Map(); for (const [k, v] of exact) { const K = k.toUpperCase(); if (!exact.has(K)) upper.set(K, v.toUpperCase()); }
  const cache = new Map();
  function tr(s, depth = 0) {
    if (!s || depth > 3) return s;
    const v = exact.get(s) ?? upper.get(s); if (v !== undefined) return v;
    for (const [re, out, order] of pats) {
      const m = s.match(re); if (!m) continue;
      const parts = {}; order.forEach((n, i) => parts[n] = tr(m[i + 1], depth + 1));
      return out.replace(/\{(\d)\}/g, (_, n) => parts[n] ?? '');
    }
    // "A · B": traduce cada parte
    if (/\s·\s/.test(s)) { const p = s.split(/(\s+·\s+)/), q2 = p.map((x, i) => i % 2 ? x : tr(x, depth + 1)); if (q2.some((x, i) => x !== p[i])) return q2.join(''); }
    // "(radio) texto"
    const r = s.match(/^\(radio\)\s*(.*)$/); if (r) return '(radio) ' + tr(r[1], depth + 1);
    return s;
  }
  function t(s) {
    if (typeof s !== 'string') return s;
    let c = cache.get(s); if (c !== undefined) return c;
    const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/); c = m[2] ? m[1] + tr(m[2]) + m[3] : s;
    if (cache.size > 4000) cache.clear(); cache.set(s, c); return c;
  }
  L.t = t;

  /* ---------- Traduce solo todo lo que aparece en la página ---------- */
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA']);
  const skipNode = n => { const p = n.parentNode; return !p || SKIP.has(p.nodeName) || p.id === 'dlgT'; };
  function fixText(n) { if (skipNode(n)) return; const v = n.data, w = t(v); if (w !== v) n.data = w; }
  function walk(root) {
    if (root.nodeType === 3) return fixText(root);
    if (root.nodeType !== 1 || SKIP.has(root.nodeName)) return;
    const it = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = it.nextNode())) fixText(n);
  }
  const mo = new MutationObserver(list => {
    for (const m of list) {
      if (m.type === 'characterData') fixText(m.target);
      else for (const n of m.addedNodes) walk(n);
    }
  });
  const start = () => { walk(document.body); mo.observe(document.body, { childList: true, characterData: true, subtree: true }); };
  if (document.body) start(); else document.addEventListener('DOMContentLoaded', start);
})();
