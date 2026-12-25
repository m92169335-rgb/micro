-- El servidor: viste a los jugadores, guarda su avance, mueve a la Camada y abre la salida.
local Players = game:GetService("Players")
local RS = game:GetService("ReplicatedStorage")
local RunService = game:GetService("RunService")
local DataStoreService = game:GetService("DataStoreService")
local Mapa = require(RS.Comun.Mapa)
local Vestir = require(script.Parent.Vestir)
local Guardias = require(script.Parent.Guardias)
local Red = RS.Red
local SALIDA = 85 -- segundos que la puerta se queda abierta
local META = -884
Players.CharacterAutoLoads = false

local cuerpo = Instance.new("HumanoidDescription")
for _, k in { "HeadColor", "TorsoColor", "LeftArmColor", "RightArmColor", "LeftLegColor", "RightLegColor" } do
	(cuerpo :: any)[k] = Color3.fromRGB(236, 230, 218)
end

-- ---------- lo guardado
local bueno, tienda = pcall(function()
	return DataStoreService:GetDataStore("KUWON_fabrica_1")
end)
type Ficha = { punto: number, inicio: number, celda: number?, espera: number, fugas: number, mejor: number, leido: boolean, final: boolean }
local fichas: { [Player]: Ficha } = {}
local function lee(j: Player, f: Ficha)
	if not bueno then
		return
	end
	local ok, d = pcall(function()
		return tienda:GetAsync("j" .. j.UserId)
	end)
	if ok then -- si no se pudo leer, no se escribe encima
		f.leido = true
		if d then
			f.fugas += d.fugas or 0
			f.mejor = if f.mejor > 0 and (d.mejor or 0) > 0 then math.min(f.mejor, d.mejor) else math.max(f.mejor, d.mejor or 0)
		end
	end
end
local function guarda(j: Player)
	local f = fichas[j]
	if not (bueno and f and f.leido and f.fugas > 0) then
		return
	end
	pcall(function()
		tienda:SetAsync("j" .. j.UserId, { fugas = f.fugas, mejor = f.mejor })
	end)
end

-- ---------- cuerpos
local function raiz(j: Player): BasePart?
	local c = j.Character
	return c and c:FindFirstChild("HumanoidRootPart") :: BasePart?
end
local function lleva(j: Player)
	local f, c = fichas[j], j.Character
	if f and c and raiz(j) then
		local q = Mapa.puntos[f.punto]
		local lado = (j.UserId % 5 - 2) * 2 -- para no caer uno encima de otro
		c:PivotTo(CFrame.new(q.x + lado, q.y + 1, q.z))
		local r = raiz(j) :: BasePart
		r.AssemblyLinearVelocity = Vector3.zero
	end
end

-- ---------- celdas y salida
local celdas = {} -- [lugar] = { modelo, quien }
local cargadas = 0
workspace:SetAttribute("Celdas", 0)
workspace:SetAttribute("Alarma", 0)
local porton = workspace.Moviles.Porton
local foco = { workspace.Mundo.Foco1, workspace.Mundo.Foco2, workspace.Mundo.Foco3 }

--- Suelta la celda: se queda ahi, para que nadie pierda lo que ya camino.
local function suelta(j: Player, aqui: Vector3?)
	local f = fichas[j]
	if not (f and f.celda) then
		return
	end
	local q = celdas[f.celda]
	f.celda = nil
	j:SetAttribute("Celda", false)
	local c = j.Character
	local v = c and c:FindFirstChild("CeldaEspalda")
	if v then
		v:Destroy()
	end
	if q then
		q.quien = nil
		if aqui then
			q.modelo:PivotTo(CFrame.new(aqui.X, 2.6, aqui.Z))
		end
		q.modelo.Parent = workspace
	end
end
local function toma(j: Player, i: number)
	local f, q, c = fichas[j], celdas[i], j.Character
	local torso = c and (c:FindFirstChild("UpperTorso") or c:FindFirstChild("Torso"))
	if not (f and q and torso) or f.celda or q.quien then
		return
	end
	f.celda = i
	q.quien = j
	q.modelo.Parent = nil
	j:SetAttribute("Celda", true)
	local m = RS.Arte.Celda:Clone()
	m.Name = "CeldaEspalda"
	for _, p in m:GetChildren() do
		p.Anchored = false
		p.Massless = true
	end
	m:PivotTo(torso.CFrame * CFrame.new(0, 0.6, 1.9) * CFrame.Angles(0, 0, math.rad(90)))
	for _, p in m:GetChildren() do
		local w = Instance.new("WeldConstraint")
		w.Part0 = torso
		w.Part1 = p
		w.Parent = p
	end
	m.Parent = c
end
local function pinta()
	workspace:SetAttribute("Celdas", cargadas)
	for i, p in foco do
		p.Color = if i <= cargadas then Color3.fromRGB(120, 255, 120) else Color3.fromRGB(70, 20, 14)
	end
end
local function reparte()
	for i, q in celdas do
		if q.quien then
			suelta(q.quien)
		end
		q.modelo:Destroy()
	end
	table.clear(celdas)
	cargadas = 0
	pinta()
	local lugares = {}
	for i in Mapa.celdas do
		table.insert(lugares, i)
	end
	Random.new():Shuffle(lugares)
	for n = 1, 3 do
		local i = lugares[n]
		local q = Mapa.celdas[i]
		local m = RS.Arte.Celda:Clone()
		m:PivotTo(CFrame.new(q.x, 4.4, q.z))
		local pide = Instance.new("ProximityPrompt")
		pide.Name = "Pide"
		pide.ActionText = "Tomar"
		pide.ObjectText = "Celda"
		pide.HoldDuration = 0.4
		pide.MaxActivationDistance = 9
		pide.RequiresLineOfSight = false
		pide.Parent = m.Nucleo
		pide.Triggered:Connect(function(j)
			toma(j, i)
		end)
		m.Parent = workspace
		celdas[i] = { modelo = m, quien = nil }
	end
end
local function abre()
	workspace:SetAttribute("Alarma", workspace:GetServerTimeNow() + SALIDA)
	porton.CanCollide = false
	task.delay(SALIDA, function()
		workspace:SetAttribute("Alarma", 0)
		porton.CanCollide = true
		reparte()
	end)
end
do
	local pide = Instance.new("ProximityPrompt")
	pide.Name = "Pide"
	pide.ActionText = "Poner celda"
	pide.ObjectText = "Reactor"
	pide.HoldDuration = 0.6
	pide.MaxActivationDistance = 12
	pide.RequiresLineOfSight = false
	pide.Parent = workspace.Mundo.Reactor
	pide.Triggered:Connect(function(j)
		local f = fichas[j]
		if not (f and f.celda) or cargadas >= 3 then
			return
		end
		local i = f.celda
		local q = celdas[i]
		suelta(j)
		if q then
			q.modelo:Destroy()
			celdas[i] = nil
		end
		cargadas += 1
		pinta()
		if cargadas == 3 then
			abre()
		end
	end)
end
reparte()

-- ---------- te atrapan o te caes
local function regresa(j: Player, por: string)
	local f = fichas[j]
	if not f or f.espera > os.clock() then
		return
	end
	f.espera = os.clock() + 1.2
	local r = raiz(j)
	suelta(j, if por == "atrapado" and r then r.Position else nil)
	Red.Regresa:FireClient(j, por)
	task.delay(0.45, lleva, j)
end
Red.Caer.OnServerEvent:Connect(function(j)
	regresa(j, "caiste")
end)
Red.OtraVez.OnServerEvent:Connect(function(j)
	local f = fichas[j]
	if f and f.final then
		f.final = false
		f.punto = 1
		f.inicio = os.clock()
		lleva(j)
	end
end)

-- ---------- entran y salen
local function nace(j: Player)
	if not j.Parent then
		return
	end
	local ok, e = pcall(function()
		j:LoadCharacterWithHumanoidDescriptionAsync(cuerpo)
	end)
	if not ok then
		warn("KUWON: cuerpo", e)
		j:LoadCharacterAsync()
	end
end
local function entra(j: Player)
	if fichas[j] then
		return
	end
	local f: Ficha = { punto = 1, inicio = os.clock(), espera = 0, fugas = 0, mejor = 0, leido = false, final = false }
	fichas[j] = f
	local tabla = Instance.new("Folder")
	tabla.Name = "leaderstats"
	local n = Instance.new("IntValue")
	n.Name = "Fugas"
	n.Parent = tabla
	tabla.Parent = j
	j.CharacterAdded:Connect(function(c)
		local h = c:WaitForChild("Humanoid") :: Humanoid
		c:WaitForChild("HumanoidRootPart")
		if not c:FindFirstChild("Head") then
			c:WaitForChild("Head", 5)
		end
		h.WalkSpeed = 16
		h.BreakJointsOnDeath = false
		Vestir(c)
		task.wait(0.1)
		lleva(j)
		h.Died:Once(function()
			suelta(j)
			task.wait(1.5)
			nace(j)
		end)
	end)
	task.spawn(function()
		lee(j, f)
		n.Value = f.fugas
	end)
	nace(j)
end
Players.PlayerAdded:Connect(entra)
for _, j in Players:GetPlayers() do
	task.spawn(entra, j)
end
Players.PlayerRemoving:Connect(function(j)
	suelta(j)
	guarda(j)
	fichas[j] = nil
end)
game:BindToClose(function()
	for j in fichas do
		task.spawn(guarda, j)
	end
	task.wait(if RunService:IsStudio() then 0.2 else 2)
end)

-- ---------- diez veces por segundo
local camada = Guardias.nuevo(Mapa, { workspace.Moviles }, function(j)
	regresa(j, "atrapado")
end)
local function escapa(j: Player, f: Ficha)
	f.final = true
	local t = os.clock() - f.inicio
	f.fugas += 1
	f.mejor = if f.mejor > 0 then math.min(f.mejor, t) else t
	local n = j:FindFirstChild("leaderstats")
	if n then
		(n :: any).Fugas.Value = f.fugas
	end
	Red.Final:FireClient(j, t, f.mejor, f.fugas)
	task.spawn(guarda, j)
end
while true do
	local dt = task.wait(0.1)
	local dentro, cuerpos = {}, { workspace.Moviles }
	for j, f in fichas do
		local r = raiz(j)
		if not r then
			continue
		end
		table.insert(cuerpos, j.Character)
		local p = r.Position
		for i = f.punto + 1, #Mapa.puntos do
			local q = Mapa.puntos[i]
			if p.Z < q.z + 6 and p.Z > q.z - 60 and math.abs(p.X - q.x) < q.ancho / 2 and p.Y > -4 then
				f.punto = i
			end
		end
		if p.Z < -342 and p.Z > -558 and p.Y > -6 and f.espera < os.clock() then
			table.insert(dentro, { quien = j, p = p, v = r.AssemblyLinearVelocity })
		end
		if not f.final and p.Z < META + 14 and p.Z > META - 34 and math.abs(p.X) < 15 and p.Y > 0 and f.punto >= 5 then
			escapa(j, f)
		end
	end
	camada.rayo.FilterDescendantsInstances = cuerpos
	camada:paso(math.min(dt, 0.25), dentro)
	Red.Camada:FireAllClients(camada:foto())
end
