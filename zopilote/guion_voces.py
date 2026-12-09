# Guion de voces de Zopilote: genera guion_elevenlabs.md y voces/voces.json.
# Después de copiar audios nuevos a voces/, vuelve a correr: python3 guion_voces.py
L = []  # (capítulo, personaje, texto)
def ch(c, *lines):
    for who, t in lines: L.append((c, who, t))
N,CU,IT,PO,GU,CV,CA,GA,WH,NA='nicanor','cuca','itzel','poeta','guero','cuervo','cargador','garza','whitlock','narrador'
ch('pro',(CU,'Nicanor… mijo, si me escuchas… regresa.'),(N,'Los zopilotes siempre regresan, amá.'),(NA,'Sierra de Abajo. Tres años antes.'))
ch('c1',(NA,'Acto uno. La Golondrina. Capítulo uno: Polvo de plata.'),(GU,'¡Zopilote! ¿Hoy sí me llevas?'),(N,'Cuando te alcances los pedales, Güero.'),
 (IT,'La Golondrina anda tosiendo, Nicanor. Fumigas las cuatro parcelas de don Chema y te bajas, ¿eh? Mañana le abro el motor.'),
 (N,'Tranquila. Esta avioneta era de mi papá: aguanta más que tú y yo juntos.'),(IT,'Por eso mismo. Ya está viejita.'),
 (IT,'Las parcelas están junto a la pista, del lado del río. Haz pasadas largas y bajitas: cada pasada riega las cuatro.'),
 (IT,'Así mero. Se ve la nube desde aquí.'),(IT,'¡Nicanor! ¡Desde aquí oigo cómo truena ese motor! ¡Regrésate ya!'),(N,'Ya voy, ya voy… aguanta, Golondrina.'),
 (GU,'¡Eres el mejor piloto del mundo!'),(N,'Del mundo no, Güero. Nomás de Tepalcate.'),(IT,'Un día de estos no vas a llegar, Nicanor.'),(N,'Los zopilotes siempre regresan.'))
ch('c2',(NA,'Capítulo dos: La carta del banco.'),
 (N,'Banco Agrícola de la Sierra… cuenta con treinta días para pagar cuatrocientos ochenta mil pesos… o el banco embarga la aeronave… La Golondrina.'),
 (N,'Treinta días, amá. Si nos quitan la Golondrina, no tenemos nada.'),(N,'¿Qué tiene? ¿Por qué llora?'),
 (CU,'Nada, mijo. Es que tu papá… tu papá recibió una carta igualita.'),(N,'¿Y qué hizo?'),(CU,'Se fue a volar.'),(CU,'Y ya no regresó.'))
ch('c3',(NA,'Capítulo tres: La carretera.'),(IT,'Nicanor, ¿me oyes? Se fue la luz en todo Tepalcate y la pista está hecha un lodazal. ¡No bajes aquí!'),
 (N,'Me queda gasolina para diez minutos, Itzel. ¿Dónde quieres que baje, en el río?'),(IT,'La carretera federal. Está derechita junto al pueblo… nomás fíjate en los tráilers.'),
 (PO,'Bravo. Bravísimo.'),(PO,'Su papá también aterrizaba así, Nicanor. Sin miedo… y sin permiso.'),(N,'¿Usted conoció a mi papá?'),
 (PO,'Lo que el viento se lleva, el viento lo regresa. Venga a verme. Tengo trabajo para un piloto como usted.'),
 (PO,'Y no se preocupe por el banco. De eso me encargo yo… si usted quiere.'))
ch('c4',(NA,'Capítulo cuatro: Las cajas.'),(PO,'Café de la sierra, Nicanor. Del mejor.'),(N,'¿Y por qué no lo mandan en camión?'),
 (PO,'Porque los caminos tienen ojos… y el cielo no. No pregunte, no abra, no se detenga.'),(PO,'Lo esperan en la pista de la Selva Muda, cañón abajo. Le pago lo de un año.'),
 (PO,'Siga el río, Nicanor. La pista está junto al agua.'),(CA,'Ándele, ya váyase. Aquí no se queda nadie.'),
 (N,'Ya pagué el banco, Itzel. La Golondrina es nuestra.'),(IT,'¿De dónde sacaste tanto dinero?'),(N,'Un flete… Café.'),(IT,'Café.'),(IT,'…Ajá.'),
 (NA,'Era la primera vez que Nicanor le mentía a Itzel.'))
ch('c5',(NA,'Capítulo cinco: La Garganta del Diablo.'),(PO,'Regla de oro, muchacho: en la Garganta del Diablo, pegadito al suelo. Ahí el radar no ve ni a Dios.'),
 (PO,'Si subes de sesenta metros, el radar te ve. Sigue los aros.'),(CV,'¿Tú eres el famoso Zopilote? Yo soy el Cuervo. A ver quién llega primero a la Selva Muda.'),
 (N,'Vas.'),(CV,'Nada mal, Zopilote. Nada mal.'),(CV,'Pero el cielo es chico. Nos vamos a volver a ver.'),(PO,'Bienvenido a la familia, Nicanor.'),
 (NA,'Bienvenido a la familia. Esa noche, Nicanor no pudo dormir.'))
ch('c6',(NA,'Acto dos. Rey del cielo. Capítulo seis: Luces apagadas.'),(PO,'Esta noche vuela sobre el mar, Nicanor. Sin luces. Si lo ven desde la costa… yo no lo conozco.'),
 (N,'¿Y si me ve la Marina?'),(PO,'Entonces vuele más bajo que las olas.'),(IT,'Nicanor, ¿dónde andas? Ya es la tercera noche que no llegas.'),(N,'Trabajando, Itzel. Duérmete.'),
 (CA,'Apague el motor, piloto. Aquí el ruido se oye hasta el faro.'),(N,'Treinta mil pesos por una noche. Mi papá nunca vio tanto dinero junto.'))
ch('c7',(NA,'Capítulo siete: Atrapado.'),(GA,'Manos donde las vea, Ledesma. Bájese despacito.'),(N,'Comandante, nomás vengo de fumigar.'),
 (GA,'¿De noche? ¿Sobre el mar? Qué plagas tan raras hay en el agua.'),(WH,'Tranquila, comandante. Déjeme hablar con el muchacho.'),
 (WH,'Nicanor, ¿verdad? Yo trabajo para gente que quiere lo mismo que usted: que el Poeta caiga.'),(N,'Yo no quiero que caiga nadie. Yo quiero pagar mis deudas.'),
 (WH,'Perfecto. Yo también le pago. Usted lleva unas cajas a la sierra… y me trae fotos de la hacienda del Poeta.'),
 (GA,'O se va a la cárcel hoy mismo. Usted escoge, piloto.'),(N,'…¿Dónde firmo?'),(WH,'Aquí no se firma nada, amigo. Eso es lo bonito.'),
 (NA,'Desde esa noche, Nicanor trabajó para los dos bandos.'))
ch('c8',(NA,'Capítulo ocho: Fotos desde arriba.'),(WH,'Pase dos veces sobre la Hacienda El Silencio. Una para la cámara… y otra para que parezca que se perdió.'),
 (N,'Si el Poeta me ve tomando fotos, ya no voy a necesitar avioneta.'),(WH,'Por eso no lo va a ver. Usted es el mejor, ¿no?'),
 (PO,'Nicanor… qué sorpresa verlo por aquí. ¿Se le perdió algo?'),(N,'Nomás probando el motor, don Evaristo. Itzel le cambió unas piezas.'),
 (PO,'Qué bueno. Una máquina que falla… es una máquina que hay que tirar.'),(N,'Ya lo sabe… o nomás está jugando conmigo.'))
ch('c9',(NA,'Capítulo nueve: El Cuervo cae.'),(CV,'Zopilote… me dieron. Se me está apagando el motor.'),
 (CV,'Voy a caer en la Selva Muda. Si me oyes… no vengas. No vale la pena.'),(N,'Cállate y prende una bengala, Cuervo.'),
 (CV,'¿Por qué viniste?'),(N,'Porque el cielo es chico. Tú lo dijiste.'),(CV,'Te debo una, Zopilote. Y yo siempre pago.'))
ch('c10',(NA,'Capítulo diez: La fiesta.'),(PO,'Señores… un brindis por el mejor piloto de la sierra. Por Nicanor.'),
 (PO,'El que nace para volar, no se arrastra. ¡Salud!'),(CV,'Dicen que eres igualito a tu papá, Zopilote.'),(N,'¿Tú conociste a mi papá?'),
 (CV,'Todos aquí lo conocieron. Volaba para el Poeta. De vigía.'),(N,'Eso es mentira.'),(CV,'Pregúntale a tu mamá por qué nunca quiso que volaras.'))
ch('c11',(NA,'Capítulo once: La verdad de mamá.'),(N,'Amá… ¿mi papá trabajaba para el Poeta?'),(CU,'¿Quién te dijo eso?'),
 (N,'No importa quién. Dígame la verdad.'),(CU,'Sí, mijo. Volaba para él. Por la deuda… igual que tú.'),(CU,'Un día quiso salirse. Fue a ver a la policía.'),
 (CU,'Y esa misma semana, el Poeta le pidió un último vuelo.'),(N,'…Y no regresó.'),(CU,'La Golondrina regresó sola, en un camión, toda quemada. Tu papá no.'),
 (N,'El hombre que me trata como hijo… mató a mi papá.'),(CU,'Por eso lloré con la carta, Nicanor. Porque ya sabía cómo iba a terminar.'),(NA,'Fin del acto dos.'))
ch('c12',(NA,'Acto tres. Caída libre. Capítulo doce: Whitlock te vende.'),(WH,'Nicanor, escúcheme bien. Los planes cambiaron.'),
 (WH,'Mis jefes hicieron un trato con el Poeta. Armas… a cambio de silencio.'),(N,'¿Y mis fotos?'),
 (WH,'Ya las tiene él. Lo siento, amigo. No es personal… son negocios.'),(PO,'Nicanor. Le di casa, dinero y familia. Y usted me tomó fotos.'),
 (PO,'Al pájaro que muerde la mano… se le cortan las alas.'),(N,'Usted me quitó a mi papá primero.'),(PO,'Entonces ya sabe cómo termina esto.'))
ch('c13',(NA,'Capítulo trece: Fuego en Tepalcate.'),(GU,'¡Zopilote! ¡Están quemando el hangar! ¡Itzel está adentro!'),(N,'¡Aguanta, Güero! ¡Ya voy!'),
 (IT,'Nicanor… no veo nada… el humo…'),(N,'¡Itzel! ¡Dame la mano!'),(IT,'Te lo dije… un día no ibas a llegar.'),(N,'Pero llegué.'),(IT,'Sí. Llegaste.'))
ch('c14',(NA,'Capítulo catorce: La comandante.'),(GA,'Tranquilo, Ledesma. Si quisiera arrestarlo, ya estaría esposado.'),(N,'¿Entonces qué quiere?'),
 (GA,'Que testifique. Usted declara contra el Poeta… y yo protejo a su familia.'),(N,'¿Y por qué le voy a creer?'),
 (GA,'Porque su papá también vino a verme, Ledesma.'),(GA,'Llegó tarde. No deje que a usted le pase lo mismo.'))
ch('c15',(NA,'Capítulo quince: Güero Chiquito.'),(PO,'Nicanor… tengo aquí a un niño que dice que usted es el mejor piloto del mundo.'),
 (GU,'¡Zopilote! ¡No vengas! ¡Es una trampa!'),(PO,'Venga solo a la Hacienda El Silencio. Si no viene… el niño aprende a volar sin avioneta.'),
 (N,'Si le toca un pelo, Poeta, no va a haber cielo donde esconderse.'),(CV,'¡Zopilote! ¡Traes dos helicópteros atrás! ¡Yo me encargo!'),
 (CV,'Te dije que yo siempre pago.'),(GU,'¡Sabía que ibas a venir! ¡Sabía!'),(N,'Agárrate fuerte, Güero. Hoy sí te llevo.'))
ch('c16',(NA,'Capítulo dieciséis: El último vuelo.'),(IT,'La Golondrina es la única que nadie anda buscando. Está vieja… pero yo la arreglé.'),
 (CU,'Yo me quedo, mijo. Esta es mi casa. Llévatelos a ellos.'),(N,'Amá, no la voy a dejar aquí.'),
 (CU,'Tú vuela. Yo te espero con la radio prendida… como esperaba a tu papá.'),(IT,'Nicanor… el motor está tosiendo otra vez.'),
 (N,'Ya sé. Aguanta, Golondrina… una más.'),(GU,'¿Vamos a llegar?'),(N,'Siempre llegamos, Güero.'),(NA,'¿Regresas… o huyes?'))
ch('finA',(NA,'Final: Regresar.'),(GA,'Nicanor Ledesma, ¿jura decir la verdad?'),(N,'Sí. Toda.'),(NA,'El Poeta cayó en marzo. Nicanor, en abril.'),
 (NA,'Seis años después.'),(IT,'Te traje algo. Es la foto de mi escuela de pilotos.'),(IT,'¿Ves al de la primera fila, el del uniforme? Ya no deja que le digan Güero.'),
 (IT,'Ahora se llama Nicanor. Él solito se cambió el nombre.'),(N,'…Los zopilotes siempre regresan.'))
ch('finB',(NA,'Final: Huir.'),(NA,'Isla Ultramar. Nadie lo buscó nunca.'),(N,'Amá… ¿me escucha? Aquí estoy bien. Hace calor… y hay mucho cielo.'),
 (N,'¿Amá?'),(NA,'Cada noche, Nicanor prendía la radio. Y nadie contestaba.'))
ch('finS',(NA,'Final secreto: El duelo.'),(PO,'Usted y yo, Nicanor. Como debió ser desde el principio.'),(PO,'Lo que el viento se lleva…'),
 (N,'…el viento lo regresa. Y hoy el viento soy yo.'),(CV,'Zopilote, yo te cubro. ¡Acábalo!'),
 (NA,'Esa tarde, sobre la Garganta del Diablo, el Poeta voló por última vez.'),(CU,'¿Mijo? ¿Me escuchas?'),(N,'Ya voy, amá. Ya voy para la casa.'),(NA,'Zopilote. Fin.'))

VOZ = {
 N:('NICANOR "ZOPILOTE"','Hombre mexicano de 28 años, piloto de la sierra del norte de México. Voz media grave, cálida, segura y un poco ronca. Habla relajado, con humor seco. Acento norteño suave.'),
 IT:('ITZEL','Mujer mexicana de 26 años, mecánica. Voz clara, firme y directa, con carácter. Regaña con cariño. Acento norteño.'),
 PO:('DON EVARISTO "EL POETA"','Hombre mexicano de 60 años, elegante y educado. Voz grave, lenta y aterciopelada, muy calmada. Habla como recitando poesía. Amable pero da miedo. Nunca grita.'),
 CU:('DOÑA CUCA','Mujer mexicana de 62 años, de pueblo. Voz suave, cansada y cariñosa, un poco quebrada. Habla despacio, con tristeza. Acento norteño.'),
 CV:('EL CUERVO','Hombre mexicano de 32 años, piloto rival. Voz grave, fría y burlona, segura y retadora. Habla sin prisa. Acento norteño.'),
 GU:('GÜERO CHIQUITO','Niño mexicano de 9 años. Voz aguda, alegre y emocionada. Habla rápido. Acento de pueblo del norte de México.'),
 GA:('COMANDANTE OFELIA GARZA','Mujer mexicana de 45 años, policía. Voz firme, seca y seria, con autoridad. Habla corto y directo, sin miedo.'),
 WH:('MR. WHITLOCK','Hombre estadounidense de 50 años que habla español con acento gringo. Voz suave, educada y amable, pero falsa. Sonríe al hablar.'),
 CA:('CARGADOR','Hombre mexicano de 45 años, trabajador del campo. Voz áspera y nerviosa. Habla rápido y bajito.'),
 NA:('NARRADOR','Hombre mexicano de 55 años. Voz grave y pausada, como de película de los años ochenta. Serio y misterioso.'),
}
ORDER=[N,IT,PO,CU,CV,GU,GA,WH,CA,NA]
# numerar por capítulo
cnt={};ids=[]
for c,w,t in L:
    cnt[c]=cnt.get(c,0)+1; ids.append((f'{c}_{cnt[c]:02d}_{w}',c,w,t))
out=['# ZOPILOTE — Voces para ElevenLabs','','Todo el juego: 3 actos y 3 finales · %d audios' % len(ids),'',
'1. Crea la voz del personaje pegando su descripción en Voice Design.','2. Copia cada línea y genérala.','3. Guarda el audio con el nombre que tiene arriba.','']
for w in ORDER:
    name,desc=VOZ[w]; mine=[x for x in ids if x[2]==w]
    out+=['---','',f'## {name} · {len(mine)} audios','','**Voz:**','```',desc,'```','']
    for i,c,_,t in mine: out+=[f'`{i}`','```',t,'```','']
import os, json
HERE = os.path.dirname(os.path.abspath(__file__))
open(os.path.join(HERE, 'guion_elevenlabs.md'), 'w').write('\n'.join(out))
# Mapa para el juego: qué dice cada audio y cuáles ya existen en voces/
os.makedirs(os.path.join(HERE, 'voces'), exist_ok=True)
hay = sorted(i for i, *_ in ids if os.path.exists(os.path.join(HERE, 'voces', i + '.mp3')))
json.dump({'lineas': {i: t for i, c, w, t in ids}, 'hay': hay}, open(os.path.join(HERE, 'voces', 'voces.json'), 'w'), ensure_ascii=False, indent=0)
print('audios en voces/:', len(hay), hay)
for w in ORDER: print(w,sum(1 for x in ids if x[2]==w))
print('total',len(ids))
