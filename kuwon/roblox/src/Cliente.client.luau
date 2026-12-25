-- Lo que pasa en tu pantalla: mueve las maquinas y a la Camada, cuida tu agua y te dice a donde ir.
local Players = game:GetService("Players")
local RS = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local CAS = game:GetService("ContextActionService")
local PPS = game:GetService("ProximityPromptService")
local Localizacion = game:GetService("LocalizationService")
local yo = Players.LocalPlayer
local Mapa = require(RS:WaitForChild("Comun"):WaitForChild("Mapa"))
local Mover = require(RS.Comun:WaitForChild("Mover"))
local T = require(RS.Comun:WaitForChild("Textos"))(Localizacion.RobloxLocaleId)
local Red = RS:WaitForChild("Red")
local Moviles = workspace:WaitForChild("Moviles")
local Mundo = workspace:WaitForChild("Mundo")

local jugando, agua, corre, seca = false, 1, false, false
local I = require(script.Parent:WaitForChild("Interfaz"))(yo, T, {
	despierta = function()
		jugando = true
	end,
	otra = function()
		Red.OtraVez:FireServer()
	end,
	baila = function()
		local h = yo.Character and yo.Character:FindFirstChildOfClass("Humanoid")
		local a = h and h:FindFirstChildOfClass("Animator")
		if a then
			local baile = Instance.new("Animation")
			baile.AnimationId = "rbxassetid://507771019" -- el baile de siempre de Roblox
			local pista = a:LoadAnimation(baile)
			pista.Priority = Enum.AnimationPriority.Action
			pista:Play()
			task.delay(6, function()
				pista:Stop(0.4)
			end)
		end
	end,
})
local function suena(id: string, vol: number, tono: number?)
	local s = Instance.new("Sound")
	s.SoundId = "rbxasset://sounds/" .. id
	s.Volume = vol
	s.PlaybackSpeed = tono or 1
	s.Parent = workspace
	s:Play()
	task.delay(3, s.Destroy, s)
end

-- ---------- correr gasta agua
CAS:BindAction("Correr", function(_, estado)
	corre = estado == Enum.UserInputState.Begin
	return Enum.ContextActionResult.Pass
end, true, Enum.KeyCode.LeftShift, Enum.KeyCode.ButtonL3, Enum.KeyCode.ButtonX)
CAS:SetTitle("Correr", T.correr)
CAS:SetPosition("Correr", UDim2.new(1, -168, 1, -76))

-- los letreros de "Tomar" en tu idioma
PPS.PromptShown:Connect(function(p)
	if p.Parent and p.Parent.Name == "Nucleo" then
		p.ActionText = T.tomar
		p.ObjectText = T.celda
	elseif p.Parent and p.Parent.Name == "Reactor" then
		p.ActionText = if yo:GetAttribute("Celda") then T.poner else T.necesitas
		p.ObjectText = T.reactor
	end
end)

-- ---------- las maquinas
local peligros = {}
for i, q in Mapa.peligros do
	local o: any = { q = q }
	if q.tipo == "muerde" then
		o.I, o.Ia = Moviles:WaitForChild(q.n .. "I"), Moviles:WaitForChild(q.n .. "I_a")
		o.D, o.Da = Moviles:WaitForChild(q.n .. "D"), Moviles:WaitForChild(q.n .. "D_a")
	else
		o.p = Moviles:WaitForChild(q.n)
		if q.tipo == "prensa" or q.tipo == "charola" then
			o.a = Moviles:WaitForChild(q.n .. "_a")
		end
		if q.tipo == "prensa" then
			o.b = Moviles:WaitForChild(q.n .. "_b")
		end
	end
	peligros[i] = o
end
local function mueve(t: number, p: Vector3?)
	for _, o in peligros do
		local q = o.q
		if p and math.abs(p.Z - q.z) > 260 then
			continue
		end
		if q.tipo == "prensa" then
			local k = Mover.prensa(q, t)
			local y = q.y - q.baja * k
			o.p.CFrame = CFrame.new(q.x, y, q.z)
			o.a.CFrame = CFrame.new(q.x, y - 4.3, q.z)
			o.b.CFrame = CFrame.new(q.x, y + 11, q.z)
			if k == 1 and not o.abajo and p and (p - o.p.Position).Magnitude < 60 then
				suena("collide.wav", 0.5, 0.5)
			end
			o.abajo = k == 1
		elseif q.tipo == "charola" then
			local x, v = Mover.charola(q, t)
			o.p.CFrame = CFrame.new(x, q.y, q.z)
			o.a.CFrame = CFrame.new(x, q.y + 0.55, q.z)
			o.p.AssemblyLinearVelocity = Vector3.new(v, 0, 0) -- asi te lleva con ella
		elseif q.tipo == "brazo" then
			o.p.CFrame = CFrame.new(q.x, q.y, q.z) * CFrame.Angles(0, Mover.brazo(q, t), 0)
		elseif q.tipo == "muerde" then
			local x = q.abre - (q.abre - q.sx / 2) * Mover.muerde(q, t)
			o.I.CFrame = CFrame.new(q.x - x, q.y, q.z)
			o.D.CFrame = CFrame.new(q.x + x, q.y, q.z)
			o.Ia.CFrame = CFrame.new(q.x - x + 7, q.y, q.z)
			o.Da.CFrame = CFrame.new(q.x + x - 7, q.y, q.z)
		else
			o.p.CFrame = CFrame.new(q.x, Mover.laser(q, t), q.z)
		end
	end
end
local rayas = {}
for i, b in Mapa.bandas do
	local banda = Mundo:WaitForChild(b.n) :: BasePart
	banda.AssemblyLinearVelocity = Vector3.new(0, 0, -b.v)
	local z0, z1 = banda.Position.Z + banda.Size.Z / 2 - 1, banda.Position.Z - banda.Size.Z / 2 + 1
	for _, p in Mundo:GetChildren() do
		if p.Name == "Raya" .. (i - 1) then
			table.insert(rayas, { p = p, v = b.v, z0 = z0, largo = z0 - z1, d = z0 - p.Position.Z, x = p.Position.X, y = p.Position.Y })
		end
	end
end

-- ---------- la Camada
local camada = {}
Red.Camada.OnClientEvent:Connect(function(foto)
	for i, f in foto do
		local e = camada[i]
		if not e then
			local m = RS.Arte.Guardia:Clone()
			m.Name = "Guardia" .. i
			e = { m = m, cf = CFrame.new(f[1], 0, f[2]), paso = 0, partes = {}, ojos = {} }
			for _, p in m:GetChildren() do
				table.insert(e.partes, { p = p, cf = p.CFrame, pata = tonumber(string.match(p.Name, "^Pata(%d)")) })
				if p.Material == Enum.Material.Neon and p.Name ~= "Ojo" then
					table.insert(e.ojos, p)
				end
			end
			m.Parent = workspace
			camada[i] = e
		end
		e.x, e.z, e.yaw, e.quien = f[1], f[2], f[3], f[5]
		if e.estado ~= f[4] then
			e.estado = f[4]
			local c = if f[4] == 2 then Color3.fromRGB(255, 40, 24) elseif f[4] == 1 then Color3.fromRGB(255, 190, 40) else Color3.fromRGB(150, 255, 90)
			for _, p in e.ojos do
				p.Color = c
				local l = p:FindFirstChildOfClass("PointLight")
				if l then
					l.Color = c
				end
			end
			if f[4] > 0 and f[5] == yo.UserId then
				suena("electronicpingshort.wav", 0.6, if f[4] == 2 then 1.6 else 1)
			end
		end
	end
end)
local function camadaPaso(dt: number): number
	local riesgo = 0
	for _, e in camada do
		local meta = CFrame.new(e.x, 0, e.z) * CFrame.Angles(0, e.yaw, 0)
		local antes = e.cf.Position
		e.cf = e.cf:Lerp(meta, 1 - math.exp(-dt * 11))
		local v = (e.cf.Position - antes).Magnitude / math.max(dt, 1e-3)
		e.paso += dt * math.min(v, 22) * 0.62
		local sube = math.abs(math.sin(e.paso * 2)) * math.min(v, 20) * 0.012
		local anda = math.min(v / 8, 1)
		for _, q in e.partes do
			if q.pata then
				local fase = if q.pata == 1 or q.pata == 4 then 0 else math.pi
				local giro = math.sin(e.paso * 2 + fase) * 0.5 * anda
				local cadera = CFrame.new(q.cf.X, 4.4, q.cf.Z)
				q.p.CFrame = e.cf * cadera * CFrame.Angles(giro, 0, 0) * cadera:Inverse() * q.cf
			else
				q.p.CFrame = e.cf * CFrame.new(0, sube, 0) * q.cf
			end
		end
		if e.quien == yo.UserId then
			riesgo = math.max(riesgo, if e.estado == 2 then 1 else 0.45)
		end
	end
	return riesgo
end

-- ---------- lo que te pasa
local caido = 0
local function cae()
	if os.clock() > caido then
		caido = os.clock() + 1.6
		Red.Caer:FireServer()
	end
end
Red.Regresa.OnClientEvent:Connect(function(por)
	caido = os.clock() + 1.6
	suena(if por == "atrapado" then "electronicpingshort.wav" else "hit.wav", 0.7, 0.6)
	I.parpadea(T[por])
end)
Red.Final.OnClientEvent:Connect(function(t, mejor)
	I.final(t, mejor)
	suena("victory.wav", 0.6)
end)
local dichas = {}
local function meta(z: number): string
	local alarma = workspace:GetAttribute("Alarma") or 0
	if z > -120 then
		return T.o1
	elseif z > -340 then
		return T.o2
	elseif z > -560 then
		if alarma > 0 then
			return string.format(T.o4, math.max(0, math.ceil(alarma - workspace:GetServerTimeNow())))
		elseif yo:GetAttribute("Celda") then
			return T.o3b
		end
		return string.format(T.o3, workspace:GetAttribute("Celdas") or 0)
	elseif z > -800 then
		return T.o5
	end
	return T.o6
end

local porton, barras = Moviles:WaitForChild("Porton"), {}
for i = 1, 5 do
	barras[i] = Moviles:WaitForChild("Porton_" .. i)
end
local rojas = {}
for _, p in Mundo:GetChildren() do
	if p.Name == "LuzAlarma" then
		table.insert(rojas, p)
	end
end
local abierto, riesgo, reloj = 0, 0, 0
RunService.Heartbeat:Connect(function(dt)
	local t = workspace:GetServerTimeNow() % 86400
	local c = yo.Character
	local r = c and c:FindFirstChild("HumanoidRootPart") :: BasePart?
	local h = c and c:FindFirstChildOfClass("Humanoid")
	local p = r and r.Position
	mueve(t, p)
	riesgo += (camadaPaso(dt) - riesgo) * (1 - math.exp(-dt * 8))
	I.peligro(if riesgo < 0.02 then 0 else riesgo)
	for _, q in rayas do
		q.p.CFrame = CFrame.new(q.x, q.y, q.z0 - (q.d + q.v * t) % q.largo)
	end
	-- el porton sube
	local quiere = if (workspace:GetAttribute("Alarma") or 0) > 0 then 1 else 0
	if abierto ~= quiere then
		abierto = if quiere > abierto then math.min(1, abierto + dt * 0.7) else math.max(0, abierto - dt * 1.4)
		local y = 10 + 19.4 * abierto
		porton.CFrame = CFrame.new(0, y, -560)
		for i, b in barras do
			b.CFrame = CFrame.new((i - 3) * 4.2, y, -558.8)
		end
	end
	if not (p and h and r) then
		return
	end
	-- el agua
	local anda = Vector3.new(r.AssemblyLinearVelocity.X, 0, r.AssemblyLinearVelocity.Z).Magnitude > 4
	local si = corre and jugando and not seca and h.MoveDirection.Magnitude > 0.1
	if si and anda then
		agua = math.max(0, agua - dt / 9)
	else
		agua = math.min(1, agua + dt / 26)
	end
	for _, f in Mapa.fuentes do
		if (Vector3.new(f.x, p.Y, f.z) - p).Magnitude < 9 then
			agua = math.min(1, agua + dt / 1.2)
		end
	end
	if agua <= 0 then
		seca = true -- hay que juntar un poco antes de volver a correr
	elseif agua > 0.18 then
		seca = false
	end
	h.WalkSpeed = if not jugando then 0 elseif si then 26 else 16
	I.agua(agua)
	-- los golpes
	if jugando and os.clock() > caido then
		if p.Y < -13 then
			cae()
		else
			for _, o in peligros do
				if math.abs(p.Z - o.q.z) < 16 and Mover.toca(o.q, t, p) then
					cae()
					break
				end
			end
		end
	end
	-- cinco veces por segundo: tu meta, lo que piensa y la alarma
	reloj += dt
	if reloj > 0.2 then
		reloj = 0
		I.meta(meta(p.Z))
		if jugando then
			for i, f in Mapa.frases do
				if not dichas[i] and p.Z < f.z then
					dichas[i] = true
					I.dice(T[f.c])
				end
			end
		end
		local prende = math.sin(t * 5) > 0
		for _, q in rojas do
			q.Color = if prende then Color3.fromRGB(255, 46, 30) else Color3.fromRGB(90, 14, 8)
			local l = q:FindFirstChildOfClass("PointLight")
			if l then
				l.Brightness = if prende then 2.4 else 0.8
			end
		end
	end
end)
