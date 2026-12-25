-- Donde esta cada maquina en el segundo t. Todos los jugadores calculan lo mismo, asi que nada viaja por internet.
local Mover = {}
local TAU = 2 * math.pi

local function suave(k: number): number
	k = math.clamp(k, 0, 1)
	return k * k * (3 - 2 * k)
end

--- Cuanto ha bajado la prensa: 0 arriba, 1 abajo.
function Mover.prensa(q, t: number): number
	local u = (t / q.ciclo + q.fase) % 1
	if u < 0.1 then
		return (u / 0.1) ^ 2
	elseif u < 0.3 then
		return 1
	end
	return 1 - suave((u - 0.3) / 0.25)
end
--- Lado y velocidad de la charola.
function Mover.charola(q, t: number): (number, number)
	local a = TAU * (t / q.ciclo + q.fase)
	return q.x + q.ancho * math.sin(a), q.ancho * math.cos(a) * TAU / q.ciclo
end
function Mover.brazo(q, t: number): number
	return q.dir * TAU * (t / q.ciclo + q.fase)
end
--- Cuanto se cerro la puerta: 0 abierta, 1 cerrada.
function Mover.muerde(q, t: number): number
	local u = (t / q.ciclo + q.fase) % 1
	if u < 0.12 then
		return (u / 0.12) ^ 2
	elseif u < 0.3 then
		return 1
	end
	return 1 - suave((u - 0.3) / 0.2)
end
function Mover.laser(q, t: number): number
	return q.y + q.sube * math.sin(TAU * (t / q.ciclo + q.fase))
end

--- Si la maquina q toca a alguien parado en p (p es el centro del cuerpo, a 3 studs del piso).
function Mover.toca(q, t: number, p: Vector3): boolean
	local dx, dz = p.X - q.x, p.Z - q.z
	if q.tipo == "prensa" then
		local abajo = q.y - q.baja * Mover.prensa(q, t) - q.sy / 2
		return math.abs(dx) < q.sx / 2 + 0.5 and math.abs(dz) < q.sz / 2 and abajo < p.Y + 1.2 and p.Y < q.y
	elseif q.tipo == "brazo" then
		local a = Mover.brazo(q, t)
		local c, s = math.cos(a), math.sin(a)
		local largo, lado = dx * c - dz * s, dx * s + dz * c
		return math.abs(largo) < q.largo / 2 + 0.4 and math.abs(lado) < 1.3 and p.Y - 3 < q.y + 0.4
	elseif q.tipo == "muerde" then
		local orilla = (q.abre - q.sx / 2) * (1 - Mover.muerde(q, t))
		return math.abs(dz) < q.sz / 2 + 0.4 and orilla < 1.5 and math.abs(dx) < q.sx and p.Y < q.y + q.sy / 2
	elseif q.tipo == "laser" then
		local y = Mover.laser(q, t)
		return math.abs(dz) < 0.9 and math.abs(dx) < 17 and y > p.Y - 2.9 and y < p.Y + 2.2
	end
	return false
end
return Mover
