-- Todo lo que se lee en el juego, en español e inglés.
local T = {
	es = {
		titulo = "ESCAPA DE LA FÁBRICA", anio = "Beijing, año 28,976", despertar = "Despertar", correr = "Correr", agua = "AGUA",
		f1 = "¿Dónde estoy? Todos están dormidos menos yo.", f2 = "Línea 07. Aquí nos fabrican. Tengo que salir.",
		f3 = "Las prensas no se detienen. Espera el momento y cruza.", f4 = "Guardias. Si corres, te oyen. Si te ven, corre.",
		f5 = "¡La alarma! No te detengas.", f6 = "El cielo. Nunca lo había visto.",
		o1 = "Sigue las flechas y sal de la línea", o2 = "Cruza las prensas", o3 = "Lleva 3 celdas al reactor: %d de 3", o3b = "Lleva la celda al reactor",
		o4 = "¡La salida está abierta! %d s", o5 = "¡Corre hasta el final del túnel!", o6 = "Llega al círculo",
		tomar = "Tomar celda", poner = "Poner celda", reactor = "Reactor", celda = "Celda de agua", necesitas = "Te falta una celda",
		atrapado = "Te atraparon", caiste = "Otra vez", visto = "TE VEN",
		final = "¡ESCAPASTE!", tiempo = "Tu tiempo: %s", mejor = "Tu mejor tiempo: %s", fugas = "Fugas", kirguistan = "El camión va a Kirguistán. Nadie te busca ahí.", otra = "Escapar otra vez", bailar = "Bailar",
	},
	en = {
		titulo = "ESCAPE THE FACTORY", anio = "Beijing, year 28,976", despertar = "Wake up", correr = "Run", agua = "WATER",
		f1 = "Where am I? Everyone is asleep but me.", f2 = "Line 07. This is where they build us. I have to get out.",
		f3 = "The presses never stop. Wait for your moment, then cross.", f4 = "Guards. If you run, they hear you. If they see you, run.",
		f5 = "The alarm! Don't stop.", f6 = "The sky. I had never seen it.",
		o1 = "Follow the arrows and leave the line", o2 = "Get past the presses", o3 = "Bring 3 cells to the reactor: %d of 3", o3b = "Bring the cell to the reactor",
		o4 = "The exit is open! %d s", o5 = "Run to the end of the tunnel!", o6 = "Reach the circle",
		tomar = "Take cell", poner = "Insert cell", reactor = "Reactor", celda = "Water cell", necesitas = "You need a cell",
		atrapado = "They caught you", caiste = "Try again", visto = "THEY SEE YOU",
		final = "YOU ESCAPED!", tiempo = "Your time: %s", mejor = "Your best time: %s", fugas = "Escapes", kirguistan = "The truck is going to Kyrgyzstan. Nobody will look for you there.", otra = "Escape again", bailar = "Dance",
	},
}
return function(idioma: string?)
	return if string.sub(idioma or "es", 1, 2) == "es" then T.es else T.en
end
