local TRAZA = false
-- Un robot que juega: mira segundo y medio adelante y elige lo que no lo mata. Asi se sabe si el nivel se puede pasar.
local Mapa, Mover = MODULO("Mapa"), MODULO("Mover")
local Players = game:GetService("Players")
dato[game:GetService("LocalizationService")].p.RobloxLocaleId = "es-mx"
local w = workspace_
arranca("Servidor", nil)
local function jugador(id) local j = objeto("Player") dato[j].p.Name = "J" .. id dato[j].p.UserId = id Instance.new("PlayerGui", j) j.Parent = Players Players.PlayerAdded:lanza(nil, j) arranca("Cliente", j) return j end
-- pisos quietos
local pisos = {}
for _, g in { w.Mundo, w.Moviles } do for _, o in g:GetChildren() do local p = dato[o].p
	if p.CanCollide and not string.find(p.Name, "Peligro") and p.CFrame.Y + p.Size.Y / 2 < 1.5 and p.CFrame.Y + p.Size.Y / 2 > -3 then table.insert(pisos, { x = p.CFrame.X, z = p.CFrame.Z, sx = p.Size.X / 2 + .6, sz = p.Size.Z / 2 + .6, y = p.CFrame.Y + p.Size.Y / 2, v = 0, n = p.Name }) end end end
for _, b in Mapa.bandas do for _, q in pisos do if q.n == b.n then q.v = -b.v end end end
local porZ = {} for _, q in pisos do for k = math.floor((q.z - q.sz) / 8), math.floor((q.z + q.sz) / 8) do porZ[k] = porZ[k] or {} table.insert(porZ[k], q) end end
local NADA = {}
local MAR = 0 -- al planear, deja un margen en las orillas
local function piso(x, z, y, t)
	local m, vx, vz = nil, 0, 0
	for _, q in porZ[math.floor(z / 8)] or NADA do if math.abs(x - q.x) < q.sx - MAR and math.abs(z - q.z) < q.sz - MAR and q.y < y + 1 and (not m or q.y > m) then m, vx, vz = q.y, 0, q.v end end
	for _, q in Mapa.peligros do if q.tipo == "charola" and y > -.6 and math.abs(z - q.z) < 7 - MAR then local X, V = Mover.charola(q, t) if math.abs(x - X) < 9.5 - MAR then m, vx, vz = 0, V, 0 end end end
	return m, vx, vz
end
-- un paso de fisica: { x, y (pies), z, vy } con mando (mx, mz, salta)
local function paso(s, mx, mz, salta, v, t, dt)
	local f, px, pz = piso(s.x, s.z, s.y, t)
	local n = { x = s.x + (mx * v) * dt, z = s.z + (mz * v) * dt, y = s.y, vy = s.vy, vx = mx * v, vz = mz * v }
	if f and s.y <= f + .05 and s.vy <= 0 then n.y = f n.x += px * dt n.z += pz * dt n.vy = if salta then 50 else 0 if salta then n.y += 50 * dt end
	else n.vy = s.vy - 196.2 * dt n.y = s.y + n.vy * dt local g = piso(n.x, n.z, s.y, t) if g and s.y >= g - .3 and n.y <= g and n.vy <= 0 then n.y = g n.vy = 0 end end
	return n
end
local function muere(s, t) if s.y < -4 then return true end if s.z > -120 or (s.z < -345 and s.z > -575) or s.z < -800 then return false end local p = Vector3.new(s.x, s.y + 3, s.z) for _, q in Mapa.peligros do if math.abs(q.z - s.z) < 14 and Mover.toca(q, t, p) then return true end end return false end
local function poste(s) for _, q in Mapa.peligros do if q.tipo == "brazo" and math.abs(s.x) < 2.3 and math.abs(s.z - q.z) < 2.3 then return true end end return false end
local OPC = {} for _, m in { { 0, -1 }, { 0, 0 }, { 0, 1 }, { .7, -.7 }, { -.7, -.7 }, { 1, 0 }, { -1, 0 } } do for _, sal in { false, true } do for _, k in if sal then { .4, .9 } else { .2, .5, 1.2 } do table.insert(OPC, { m[1], m[2], sal, k }) end end end
local function piensa(s, t, v)
	local mejor, val = OPC[7], -1e9 MAR = .9 if not piso(s.x, s.z, s.y, t) then MAR = 0 end
	for _, o in OPC do local q, T, vive = s, t, true
		for i = 1, 26 do local va = i * .05 <= o[4] q = paso(q, if va then o[1] else 0, if va then o[2] else 0, o[3] and i == 1, v, T, .05) T += .05 if muere(q, T) or poste(q) then vive = false break end end
		local n = (if vive then 1000 else 0) - q.z * 1 - math.abs(q.x) * .25 - (if o[3] then .4 else 0) - (if piso(q.x, q.z, q.y, T) then 0 else 300)
		if n > val then val = n mejor = o end end
	MAR = 0 return mejor, val
end
local J = jugador(11)
local otro = if MODO == "dos" then jugador(12) else nil
local eventos = { atrapado = 0, caiste = 0 }
CLIENTE = J w.Parent = nil CLIENTE = nil
game:GetService("ReplicatedStorage").Red.Regresa.OnClientEvent:Connect(function() end)
do local s = dato[game:GetService("ReplicatedStorage").Red.Regresa] CLIENTE = J s.se.OnClientEvent:Connect(function(por) eventos[por] += 1 print(string.format("  %.0fs %s en z %.0f", AHORA - 1000, por, J.Character.HumanoidRootPart.Position.Z)) end) CLIENTE = nil end
local ganado = nil
CLIENTE = J dato[game:GetService("ReplicatedStorage").Red.Final].se.OnClientEvent:Connect(function(t, m, f) ganado = { t, m, f } end) CLIENTE = nil
-- aprieta "Despertar"
for i = 1, 20 do avanza(1 / 30) end
local function botones(o, l) for _, h in o:GetChildren() do if h:IsA("TextButton") then table.insert(l, h) end botones(h, l) end return l end
local B = botones(J.PlayerGui, {})
print("botones", #B, B[1].Text) B[1].Activated:lanza(nil)
local cuerpo = function() return J.Character.HumanoidRootPart end
local function pide(o) local r, d = o.Position - cuerpo().Position, nil if r.Magnitude > 12 then return false end o.Pide.Triggered:lanza(nil, J) return true end
local corriendo, desde = false, 0
local s, plan, ruta, dentro, bloqueos, enAire = nil, OPC[4], nil, 0, {}, 0
local xs, zs = Mapa.nodos.xs, Mapa.nodos.zs
local function nodo(x, z) local m, d = nil, 1e9 for i, a in xs do for j, b in zs do local q = math.abs(x - a) + math.abs(z - b) if q < d then d = q m = { i, j } end end end return m end
local function camino(x, z, X, Z) local a, b = nodo(x, z), nodo(X, Z) local r = { { xs[a[1]], zs[a[2]] } } while a[2] ~= b[2] do a[2] += math.sign(b[2] - a[2]) table.insert(r, { xs[a[1]], zs[a[2]] }) end while a[1] ~= b[1] do a[1] += math.sign(b[1] - a[1]) table.insert(r, { xs[a[1]], zs[a[2]] }) end table.insert(r, { X, Z }) return r end
-- por los pasillos, rodeando a los guardias
local function guardias() local l = {} for i = 1, 3 do local m = w:FindFirstChild("Guardia" .. i) if m then table.insert(l, m.Cuerpo.Position) end end return l end
local function rodea(x, z, X, Z)
	local a, b, G = nodo(x, z), nodo(X, Z), guardias() local D, de, vis = { [a[1] * 10 + a[2]] = 0 }, {}, {}
	while true do local k, d = nil, 1e9 for q, v in D do if not vis[q] and v < d then k = q d = v end end if not k or k == b[1] * 10 + b[2] then break end vis[k] = true local i, j = k // 10, k % 10
		for _, o in { { 1, 0 }, { -1, 0 }, { 0, 1 }, { 0, -1 } } do local I, Jj = i + o[1], j + o[2] if xs[I] and zs[Jj] then local mxx, mzz, c = (xs[i] + xs[I]) / 2, (zs[j] + zs[Jj]) / 2, 46 for _, g in G do local q = math.sqrt((g.X - mxx) ^ 2 + (g.Z - mzz) ^ 2) if q < 46 then c += 260 - q * 4 end end local q = I * 10 + Jj if d + c < (D[q] or 1e9) then D[q] = d + c de[q] = k end end end end
	local r, k = { { X, Z } }, b[1] * 10 + b[2] while k do table.insert(r, 1, { xs[k // 10], zs[k % 10] }) k = de[k] end return r
end
if MODO == "tunel" then -- empieza en el tunel, para probarlo aparte
	J.Character:PivotTo(CFrame.new(0, 4, -570)) for i = 1, 10 do avanza(1 / 30) end
end
if MODO == "charolas" then J.Character:PivotTo(CFrame.new(0, 4, -186)) for i = 1, 10 do avanza(1 / 30) end end
local dt, n, zmin, tAtoro = 1 / 30, 0, 0, 0
local hasta = if MODO == "quieto" then 40 elseif MODO == "tunel" or MODO == "charolas" then 90 else 420
while AHORA - 1000 < hasta and not ganado do
	n += 1 local r = cuerpo() local p = r.Position local t = AHORA local H = J.Character.Humanoid
	if not s or (Vector3.new(s.x, s.y + 3, s.z) - p).Magnitude > 3 then s = { x = p.X, y = p.Y - 3, z = p.Z, vy = 0 } plan = nil ruta = nil end -- lo movio el servidor
	local mx, mz, sal, v = 0, 0, false, H.WalkSpeed
	if MODO == "quieto" then local e = Mapa.rondas[1][2] s = { x = xs[e[1]] - 6, y = 0, z = zs[e[2]], vy = 0 }
	elseif s.z < -345 and s.z > -556 and (w:GetAttribute("Alarma") or 0) == 0 then
		if not ruta then local X, Z, que
			if J:GetAttribute("Celda") then X, Z, que = 6, -548, w.Mundo.Reactor else for _, m in w:GetChildren() do if m.Name == "Celda" then local q = m.Nucleo.Position if not X or (q - p).Magnitude < (Vector3.new(X, 3, Z) - p).Magnitude then X, Z, que = q.X - math.sign(q.X) * (if math.abs(q.X) > 40 then 6 else 0), q.Z + (if math.abs(q.X) > 40 then 0 else 6), m.Nucleo end end end end
			if X then ruta = rodea(s.x, s.z, X, Z) ruta.que = que ruta.X = X ruta.Z = Z end end
		if ruta then local q = ruta[1] local a, b = q[1] - s.x, q[2] - s.z local d = math.sqrt(a * a + b * b)
			if d < 1 then table.remove(ruta, 1) if #ruta == 0 then if not pide(ruta.que) then print("no alcanza a tocar", ruta.que.Name, (ruta.que.Position - p).Magnitude) end ruta = nil elseif #ruta > 1 then local v = ruta ruta = rodea(s.x, s.z, v.X, v.Z) table.remove(ruta, 1) ruta.que = v.que ruta.X = v.X ruta.Z = v.Z end else mx, mz = a / d, b / d end end
	elseif s.z < -345 and s.z > -558 then ruta = nil local a, b if math.abs(s.x) > 2 and s.z < -548 or math.abs(s.x) <= 2 then a, b = -s.x, -570 - s.z else a, b = -s.x, -544 - s.z if math.abs(s.z + 544) < 1 then b = 0 end end if math.abs(s.x) > 2 then b = -544 - s.z if math.abs(b) > 1 then a = 0 end end local d = math.max(.01, math.sqrt(a * a + b * b)) mx, mz = a / d, b / d
	else
		if s.y <= .1 and (n % 4 == 0 or not plan) then plan = piensa(s, t, v) desde = t end
		if plan then sal = plan[3] and s.y <= .1 if t - desde <= plan[4] then mx, mz = plan[1], plan[2] end end end
	do local huye = false if s.z < -345 and s.z > -556 then for _, g in guardias() do if (g - p).Magnitude < 30 then huye = true end end end if huye ~= corriendo then corriendo = huye CLIENTE = J ACCION("Correr", if huye then Enum.UserInputState.Begin else Enum.UserInputState.End) CLIENTE = nil end end
	dato[H].p.MoveDirection = Vector3.new(mx, 0, mz)
	if TRAZA then print(string.format('%.2f z%.1f y%.1f vy%.0f mz%.1f v%.0f %s val%.0f', t, s.z, s.y, s.vy, mz, v, tostring(sal), select(2, piensa(s, t, v)))) end
	s = paso(s, mx, mz, sal, v, t, dt)
	-- choca con algo solido?
	if n % 5 == 0 then for _, c in solidas() do local q = c.p local m = q.CFrame.m if string.find(q.Name, "Peligro") then continue end if math.abs(m[1] - s.x) < q.Size.X / 2 + .4 and math.abs(m[3] - s.z) < q.Size.Z / 2 + .4 and m[2] - q.Size.Y / 2 < s.y + 4.5 and m[2] + q.Size.Y / 2 > s.y + 2.2 and m[4] > .99 then local k = `{q.Name} {math.floor(m[1])},{math.floor(m[2])},{math.floor(m[3])}` bloqueos[k] = (bloqueos[k] or 0) + 1 end end end
	local c = CFrame.new(s.x, s.y + 3, s.z) J.Character:PivotTo(c) dato[r].p.AssemblyLinearVelocity = Vector3.new(mx * v, s.vy, mz * v)
	if s.z < zmin - 40 then zmin = s.z print(string.format("  %.0fs llega a z %.0f", AHORA - 1000, s.z)) end
	avanza(dt)
end
print(MODO, "gano", ganado and string.format("%.1f s, mejor %.1f, fugas %d", unpack(ganado)), "caidas", eventos.caiste, "atrapadas", eventos.atrapado, "z", s.z)
for k, q in bloqueos do print("  ATRAVIESA", k, q) end
if ganado then
	for i = 1, 60 do avanza(dt) end
	for _, b in B do if b.Text == "Bailar" then b.Activated:lanza(nil) end end
	for _, b in B do if b.Text == "Escapar otra vez" then CLIENTE = J b.Activated:lanza(nil) CLIENTE = nil end end
	for i = 1, 30 do avanza(dt) end print("otra vez en z", cuerpo().Position.Z, "guardado", TIENDA.j11 and TIENDA.j11.fugas)
	for i = 1, 30 * 90 do avanza(dt) end print("puerta cerrada otra vez", w.Moviles.Porton.CanCollide, "celdas en el piso", #(function() local l = {} for _, m in w:GetChildren() do if m.Name == "Celda" then table.insert(l, m) end end return l end)())
	-- morir y salir
	J.Character.Humanoid.Died:lanza(nil) for i = 1, 90 do avanza(dt) end print("renace", J.Character:FindFirstChild("Casco") ~= nil) Players.PlayerRemoving:lanza(nil, J)
end
local k = 0 for _ in FALLAS do k += 1 end print(k == 0 and "SIN FALLAS" or "FALLAS " .. k)
