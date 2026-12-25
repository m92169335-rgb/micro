-- La Camada: tres guardias que hacen su ronda por los pasillos, ven con un cono y persiguen. El servidor piensa; cada pantalla los dibuja.
local Guardias = {}
Guardias.__index = Guardias
local VE, ANGULO, OYE, ATRAPA = 38, math.cos(math.rad(34)), 17, 4.4
local PASO, TROTE = 8, 18.5 -- el jugador camina a 16 y corre a 26

function Guardias.nuevo(mapa, ignora: { Instance }, alAtrapar: (Player) -> ())
	local g = setmetatable({ mapa = mapa, l = {}, alAtrapar = alAtrapar }, Guardias)
	g.rayo = RaycastParams.new()
	g.rayo.FilterType = Enum.RaycastFilterType.Exclude
	g.rayo.FilterDescendantsInstances = ignora
	for i, ronda in mapa.rondas do
		local a = ronda[1]
		table.insert(g.l, { i = i, ronda = ronda, k = 1, nodo = { a[1], a[2] }, p = g:_lugar(a), yaw = 0, estado = 0, sospecha = 0, espera = 0, ruta = {} })
	end
	return g
end
function Guardias:_lugar(n): Vector3
	return Vector3.new(self.mapa.nodos.xs[n[1]], 3, self.mapa.nodos.zs[n[2]])
end
function Guardias:_cerca(p: Vector3)
	local mejor, d = { 1, 1 }, math.huge
	for i, x in self.mapa.nodos.xs do
		for j, z in self.mapa.nodos.zs do
			local q = (p - Vector3.new(x, 3, z)).Magnitude
			if q < d then
				d = q
				mejor = { i, j }
			end
		end
	end
	return mejor
end
function Guardias:_libre(a: Vector3, b: Vector3): boolean
	return workspace:Raycast(a, b - a, self.rayo) == nil
end
--- Camina hacia un punto. Regresa true al llegar.
local function anda(e, a: Vector3, dt: number, v: number): boolean
	local d = Vector3.new(a.X - e.p.X, 0, a.Z - e.p.Z)
	local m = d.Magnitude
	if m < 0.05 then
		return true
	end
	e.yaw = math.atan2(-d.X, -d.Z)
	e.p += d / m * math.min(m, v * dt)
	return m <= v * dt
end
--- Por los pasillos, esquina por esquina, hasta el nodo n.
function Guardias:_ve(e, n, dt: number, v: number): boolean
	local a = self:_lugar(e.nodo)
	if (Vector3.new(a.X, e.p.Y, a.Z) - e.p).Magnitude > 0.1 then
		anda(e, a, dt, v)
		return false
	end
	if e.nodo[1] ~= n[1] then
		e.nodo = { e.nodo[1] + math.sign(n[1] - e.nodo[1]), e.nodo[2] }
	elseif e.nodo[2] ~= n[2] then
		e.nodo = { e.nodo[1], e.nodo[2] + math.sign(n[2] - e.nodo[2]) }
	else
		return true
	end
	return false
end
--- jugadores: { { quien = Player, p = Vector3, v = Vector3 } }, solo los que estan en el almacen.
function Guardias:paso(dt: number, jugadores)
	for _, e in self.l do
		local ojo = e.p + Vector3.new(0, 3, 0)
		local frente = Vector3.new(-math.sin(e.yaw), 0, -math.cos(e.yaw))
		local visto, cerca = nil, math.huge
		e.ciego = math.max(0, (e.ciego or 0) - dt)
		for _, j in if e.ciego > 0 then {} else jugadores do
			local d = j.p - e.p
			local plano = Vector3.new(d.X, 0, d.Z)
			local m = plano.Magnitude
			local oye = m < OYE and Vector3.new(j.v.X, 0, j.v.Z).Magnitude > 20
			local ve = m < VE and (m < 7 or plano.Unit:Dot(frente) > ANGULO or e.estado == 2)
			if (oye or ve) and m < cerca and self:_libre(ojo, j.p + Vector3.new(0, 1, 0)) then
				visto = j
				cerca = m
			end
		end
		if visto then
			e.sospecha = math.min(1, e.sospecha + dt * (if cerca < 14 then 1.6 else 0.7))
			e.ultimo = visto.p
			e.perdido = 0
			e.quien = visto.quien
		else
			e.sospecha = math.max(0, e.sospecha - dt * 0.35)
			e.perdido = (e.perdido or 0) + dt
		end
		if e.sospecha >= 1 then
			e.estado = 2
		elseif e.estado == 2 and e.perdido > 2.5 then
			e.estado = 0
			e.sospecha = 0
			e.nodo = self:_cerca(e.p)
		elseif e.estado ~= 2 then
			e.estado = if e.sospecha > 0.05 then 1 else 0
		end
		if e.estado == 2 then
			if visto then
				anda(e, visto.p, dt, TROTE)
				e.nodo = self:_cerca(e.p)
				if cerca < ATRAPA then
					e.estado = 0
					e.sospecha = 0
					e.quien = nil
					e.ciego = 4 -- da tiempo de volver a empezar
					self.alAtrapar(visto.quien)
				end
			elseif self:_libre(e.p, Vector3.new(e.ultimo.X, 3, e.ultimo.Z)) then
				anda(e, e.ultimo, dt, TROTE)
				e.nodo = self:_cerca(e.p)
			end
		elseif e.estado == 1 and visto then
			local d = visto.p - e.p
			e.yaw = math.atan2(-d.X, -d.Z) -- se detiene y voltea: es tu aviso
		elseif e.espera > 0 then
			e.espera -= dt
		elseif self:_ve(e, e.ronda[e.k], dt, PASO) then
			e.k = e.k % #e.ronda + 1
			e.espera = 1.1
		end
	end
end
--- Lo que viaja a las pantallas: x, z, giro, estado, a quien ve.
function Guardias:foto()
	local f = {}
	for i, e in self.l do
		f[i] = { e.p.X, e.p.Z, e.yaw, e.estado, if e.estado > 0 and e.quien then e.quien.UserId else 0 }
	end
	return f
end
return Guardias
