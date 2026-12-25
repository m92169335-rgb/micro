-- Un Roblox de mentira para probar sin Studio. Es estricto: si el codigo usa algo que Roblox no tiene, truena.
local AHORA, CLIENTE = 1000, nil
local cola, latidos = {}, {}
local FALLAS = {}
local function falla(m) if not FALLAS[m] then FALLAS[m] = true print("FALLA " .. m .. "\n" .. debug.traceback()) end end
local tipo_ = setmetatable({}, { __mode = "k" })
local function typeof(v) return tipo_[v] or type(v) end
-- numeros
local Vector3 = {} ; local VM = {}
local function v3(x, y, z) local v = setmetatable({ X = x or 0, Y = y or 0, Z = z or 0 }, VM) tipo_[v] = "Vector3" return v end
Vector3.new = v3 ; Vector3.zero = v3()
VM.__index = function(v, k)
	if k == "Magnitude" then return math.sqrt(v.X ^ 2 + v.Y ^ 2 + v.Z ^ 2) elseif k == "Unit" then return v / v.Magnitude elseif k == "Dot" then return function(a, b) return a.X * b.X + a.Y * b.Y + a.Z * b.Z end end
	falla("Vector3." .. tostring(k))
end
VM.__add = function(a, b) return v3(a.X + b.X, a.Y + b.Y, a.Z + b.Z) end ; VM.__sub = function(a, b) return v3(a.X - b.X, a.Y - b.Y, a.Z - b.Z) end
VM.__mul = function(a, b) if type(a) == "number" then a, b = b, a end if type(b) == "number" then return v3(a.X * b, a.Y * b, a.Z * b) end return v3(a.X * b.X, a.Y * b.Y, a.Z * b.Z) end
VM.__div = function(a, b) return v3(a.X / b, a.Y / b, a.Z / b) end ; VM.__unm = function(a) return v3(-a.X, -a.Y, -a.Z) end
local CFrame = {} ; local CM = {}
local function cf(m) local c = setmetatable({ m = m }, CM) tipo_[c] = "CFrame" return c end
function CFrame.new(x, y, z) if type(x) == "table" then return cf({ x.X, x.Y, x.Z, 1, 0, 0, 0, 1, 0, 0, 0, 1 }) end return cf({ x or 0, y or 0, z or 0, 1, 0, 0, 0, 1, 0, 0, 0, 1 }) end
CM.__mul = function(a, b)
	local p = a.m
	if typeof(b) == "Vector3" then return v3(p[1] + p[4] * b.X + p[5] * b.Y + p[6] * b.Z, p[2] + p[7] * b.X + p[8] * b.Y + p[9] * b.Z, p[3] + p[10] * b.X + p[11] * b.Y + p[12] * b.Z) end
	local q, r = b.m, {}
	for f = 0, 2 do local i = 4 + f * 3 r[f + 1] = p[f + 1] + p[i] * q[1] + p[i + 1] * q[2] + p[i + 2] * q[3] for c = 0, 2 do r[i + c] = p[i] * q[4 + c] + p[i + 1] * q[7 + c] + p[i + 2] * q[10 + c] end end
	return cf(r)
end
CM.__index = function(c, k)
	local m = c.m
	if k == "X" then return m[1] elseif k == "Y" then return m[2] elseif k == "Z" then return m[3] elseif k == "Position" then return v3(m[1], m[2], m[3])
	elseif k == "Inverse" then return function(s) local a = s.m local r = cf({ 0, 0, 0, a[4], a[7], a[10], a[5], a[8], a[11], a[6], a[9], a[12] }) local p = r * v3(-a[1], -a[2], -a[3]) r.m[1], r.m[2], r.m[3] = p.X, p.Y, p.Z return r end
	elseif k == "Lerp" then return function(s, b, t) local r = {} for i = 1, 12 do r[i] = s.m[i] + (b.m[i] - s.m[i]) * t end return cf(r) end end
	falla("CFrame." .. tostring(k))
end
function CFrame.Angles(x, y, z)
	local c, s = math.cos, math.sin
	return cf({ 0, 0, 0, 1, 0, 0, 0, c(x), -s(x), 0, s(x), c(x) }) * cf({ 0, 0, 0, c(y), 0, s(y), 0, 1, 0, -s(y), 0, c(y) }) * cf({ 0, 0, 0, c(z), -s(z), 0, s(z), c(z), 0, 0, 0, 1 })
end
local function simple(n, campos) return { new = function(...) local a = { ... } local o = {} for i, k in campos do o[k] = a[i] or 0 end tipo_[o] = n return o end } end
local Color3 = simple("Color3", { "R", "G", "B" }) ; Color3.fromRGB = function(r, g, b) return Color3.new(r / 255, g / 255, b / 255) end
local UDim, UDim2, Vector2 = simple("UDim", { "Scale", "Offset" }), simple("UDim2", { "a", "b", "c", "d" }), simple("Vector2", { "X", "Y" })
UDim2.fromScale = function(a, b) return UDim2.new(a, 0, b, 0) end ; UDim2.fromOffset = function(a, b) return UDim2.new(0, a, 0, b) end
local TweenInfo, NumberSequence = simple("TweenInfo", { "t", "e", "d" }), simple("NumberSequence", { "a", "b" })
local RaycastParams = { new = function() return { FilterType = 0, FilterDescendantsInstances = {} } end }
local semilla = 7
local Random = { new = function() return { Shuffle = function(_, l) for i = #l, 2, -1 do semilla = (semilla * 16807) % 2147483647 local j = semilla % i + 1 l[i], l[j] = l[j], l[i] end end } end }
local Enum = setmetatable({}, { __index = function(_, k)
	local e = ENUMS[k] if not e then falla("Enum." .. k) return {} end
	local r = {} for n in e do local v = { Name = n } tipo_[v] = "Enum" .. k r[n] = v end
	r = setmetatable(r, { __index = function(_, n) falla(`Enum.{k}.{n}`) end }) rawset(_, k, r) return r
end })
-- tiempo
local function corre(co, ...) local antes = CLIENTE CLIENTE = co.cli local ok, e = coroutine.resume(co.co, ...) CLIENTE = antes if not ok then falla("error: " .. tostring(e) .. "\n" .. debug.traceback(co.co)) end end
local ACTUAL = {}
local function hilo(f) local h h = { cli = CLIENTE, co = coroutine.create(function(...) f(...) end) } ACTUAL[h.co] = h return h end
local task = {}
function task.spawn(f, ...) corre(hilo(f), ...) end
function task.delay(s, f, ...) local a = { ... } local h = hilo(f) table.insert(cola, { t = AHORA + s, f = function() corre(h, unpack(a)) end }) end
function task.wait(s) local h = ACTUAL[coroutine.running()] assert(h, "wait fuera de hilo") local t0 = AHORA table.insert(cola, { t = AHORA + math.max(s or 0, 1 / 60), f = function() corre(h, AHORA - t0) end }) return coroutine.yield() end
local os = { clock = function() return AHORA end }
local function warn(...) print("AVISO", ...) end
local function senal()
	local s = { l = {} }
	function s:Connect(f) assert(type(f) == "function") local c = { f = f, cli = CLIENTE } table.insert(s.l, c) return c end
	function s:Once(f) local c c = s:Connect(function(...) table.remove(s.l, table.find(s.l, c)) f(...) end) return c end
	function s:lanza(quien, ...) for _, c in table.clone(s.l) do if quien == nil or c.cli == quien then local antes = CLIENTE CLIENTE = c.cli task.spawn(c.f, ...) CLIENTE = antes end end end
	return s
end
-- objetos
local IM, dato = {}, setmetatable({}, { __mode = "k" })
local function miembro(clase, k) local c = clase while c do local d = CLASES[c] if not d then return nil end if d.m[k] ~= nil then return d.m[k] end c = d.p end end
local function esde(clase, de) while clase do if clase == de then return true end clase = CLASES[clase] and CLASES[clase].p end return false end
local function objeto(clase) if not CLASES[clase] then falla("clase " .. clase) end local o = setmetatable({}, IM) tipo_[o] = "Instance" dato[o] = { clase = clase, hijos = {}, p = { Name = clase }, at = {}, se = {} } return o end
local Instance = { new = function(c, p) local o = objeto(c) if c == "Part" then local d = dato[o].p d.CFrame = CFrame.new() d.Size = v3(4, 1.2, 2) d.CanCollide = true d.CanQuery = true end if esde(c, "GuiObject") then dato[o].p.Visible = true end if p then o.Parent = p end return o end }
local SENALES = { RBXScriptSignal = true }
local mundoCambio = 0
local function pon(o, padre) local d = dato[o] if d.muerto and padre then falla("Parent de algo destruido: " .. d.p.Name) end if d.padre then local h = dato[d.padre].hijos table.remove(h, table.find(h, o)) end d.padre = padre if padre then table.insert(dato[padre].hijos, o) end mundoCambio += 1 end
local METODOS = {}
IM.__index = function(o, k)
	local d = dato[o]
	if k == "Parent" then return d.padre elseif k == "Name" then return d.p.Name end
	if METODOS[k] then if not miembro(d.clase, k) then falla(`{d.clase}:{k}() no existe`) end return METODOS[k] end
	local v = d.p[k] if v ~= nil then return v end
	local t = miembro(d.clase, k)
	if t then
		if string.find(t, "^RBXScriptSignal") then d.se[k] = d.se[k] or senal() return d.se[k] end
		if k == "Position" and d.p.CFrame then return d.p.CFrame.Position end
		if k == "Character" or k == "LocalPlayer" then if k == "LocalPlayer" then return CLIENTE end return nil end
		if t == "number" then return 0 elseif t == "boolean" then return false elseif t == "string" then return "" elseif t == "Vector3" then return v3() end
		if string.find(t, "^function") then falla("metodo sin imitar " .. d.clase .. ":" .. k) end
		return nil
	end
	for _, h in d.hijos do if dato[h].p.Name == k then return h end end
	falla(`{d.clase} "{d.p.Name}" no tiene {tostring(k)}`)
end
IM.__newindex = function(o, k, v)
	local d = dato[o]
	if k == "Parent" then pon(o, v) return end
	local t = miembro(d.clase, k)
	if not t then falla(`{d.clase}.{k} no se puede escribir: no existe`) return end
	local q, limpio = typeof(v), string.gsub(t, "%?$", "")
	if limpio ~= q and not (q == "nil") and not (q == "Instance" and CLASES[limpio]) and limpio ~= "ContentId" and limpio ~= "Content" then falla(`{d.clase}.{k} espera {t} y recibe {q}`) end
	d.p[k] = v
end
function METODOS:GetChildren() return table.clone(dato[self].hijos) end
function METODOS:FindFirstChild(n) for _, h in dato[self].hijos do if dato[h].p.Name == n then return h end end return nil end
function METODOS:WaitForChild(n) local r = METODOS.FindFirstChild(self, n) if not r then falla("WaitForChild eterno: " .. n) end return r end
function METODOS:FindFirstChildOfClass(n) if not CLASES[n] then falla("clase " .. n) end for _, h in dato[self].hijos do if dato[h].clase == n then return h end end return nil end
function METODOS:IsA(n) if not CLASES[n] then falla("clase " .. n) end return esde(dato[self].clase, n) end
function METODOS:Destroy() local d = dato[self] if d.padre then pon(self, nil) end d.muerto = true for _, h in table.clone(d.hijos) do METODOS.Destroy(h) end end
function METODOS:Clone() local d = dato[self] local o = objeto(d.clase) dato[o].p = table.clone(d.p) for _, h in d.hijos do METODOS.Clone(h).Parent = o end return o end
function METODOS:GetAttribute(k) return dato[self].at[k] end
function METODOS:SetAttribute(k, v) dato[self].at[k] = v end
local function pivote(o) local d = dato[o] if d.p.CFrame then return d.p.CFrame end local r = METODOS.FindFirstChild(o, "HumanoidRootPart") return if r then r.CFrame else d.pivote or CFrame.new() end
function METODOS:GetPivot() return pivote(self) end
function METODOS:PivotTo(c) local m = c * pivote(self):Inverse() local function r(o) for _, h in dato[o].hijos do local p = dato[h].p if p.CFrame then p.CFrame = m * p.CFrame end r(h) end end r(self) dato[self].pivote = c end
function METODOS:FireServer(...) dato[self].se.OnServerEvent = dato[self].se.OnServerEvent or senal() dato[self].se.OnServerEvent:lanza(nil, CLIENTE, ...) end
function METODOS:FireClient(j, ...) assert(typeof(j) == "Instance") local s = dato[self].se.OnClientEvent if s then s:lanza(j, ...) end end
function METODOS:FireAllClients(...) local s = dato[self].se.OnClientEvent if s then s:lanza(nil, ...) end end
function METODOS:GetServerTimeNow() return AHORA end
function METODOS:Play() end ; function METODOS:Stop() end
function METODOS:Create(o, i, p) for k, v in p do if not miembro(dato[o].clase, k) then falla("tween " .. k) end end return { Play = function() for k, v in p do o[k] = v end end } end
function METODOS:LoadAnimation(a) assert(a:IsA("Animation")) return objeto("AnimationTrack") end
function METODOS:BindAction(n, f, b, ...) ACCION = f end ; function METODOS:SetTitle() end ; function METODOS:SetPosition() end
function METODOS:IsStudio() return true end ; function METODOS:BindToClose() end
local TIENDA = {}
function METODOS:GetDataStore() return { GetAsync = function(_, k) return TIENDA[k] end, SetAsync = function(_, k, v) TIENDA[k] = v end } end
local servicios = {}
local game = objeto("DataModel")
function METODOS:GetService(n) if not servicios[n] then if not CLASES[n] then falla("servicio " .. n) end servicios[n] = objeto(n) end return servicios[n] end
function METODOS:GetPlayers() return METODOS.GetChildren(self) end
function METODOS:LoadCharacterWithHumanoidDescriptionAsync(d)
	assert(d:IsA("HumanoidDescription")) if self.Character then METODOS.Destroy(self.Character) end
	local c = Instance.new("Model") c.Name = self.Name
	for n, q in { HumanoidRootPart = { 0, 0, 2, 2, 1 }, Head = { 0, 1.6, 1.2, 1.2, 1.2 }, UpperTorso = { 0, .4, 2, 1.6, 1 }, LowerTorso = { 0, -.7, 2, .4, 1 }, LeftHand = { -1.5, -.6, 1, .3, 1 }, RightFoot = { .5, -2.8, 1, .3, 1 } } do local p = Instance.new("Part", c) p.Name = n p.Size = v3(q[3], q[4], q[5]) p.CFrame = CFrame.new(q[1], 3 + q[2], q[3]) p.CanCollide = false p.CanQuery = false end
	local h = Instance.new("Humanoid", c) h.WalkSpeed = 16 Instance.new("Animator", h) c.Parent = workspace_ dato[self].p.Character = c self.CharacterAdded:lanza(nil, c)
end
-- rayos contra cajas
local cajas, cajasDe = {}, -1
local function solidas()
	if cajasDe ~= mundoCambio then cajasDe = mundoCambio cajas = {}
		local function r(o) for _, h in dato[o].hijos do local p = dato[h].p if p.CFrame and p.CanQuery ~= false and p.CanCollide ~= false then table.insert(cajas, { o = h, p = p }) end r(h) end end r(workspace_) end
	return cajas
end
function METODOS:Raycast(o, d, par)
	local mejor, quien = 1, nil local fuera = {} local function r(x) fuera[x] = true for _, h in dato[x].hijos do r(h) end end for _, x in par.FilterDescendantsInstances do r(x) end
	for _, c in solidas() do
		local p = c.p local m, s = p.CFrame.m, p.Size
		local R = (s.X + s.Y + s.Z) / 2 local x, y, z = o.X - m[1], o.Y - m[2], o.Z - m[3]
		local k = math.clamp(-(x * d.X + y * d.Y + z * d.Z) / math.max(1e-9, d.X ^ 2 + d.Y ^ 2 + d.Z ^ 2), 0, 1)
		if (x + d.X * k) ^ 2 + (y + d.Y * k) ^ 2 + (z + d.Z * k) ^ 2 > R * R or fuera[c.o] then continue end
		local a, b, ok = 0, mejor, true
		for e, S in { s.X / 2, s.Y / 2, s.Z / 2 } do local i = 3 + e local P, D = x * m[i] + y * m[i + 3] + z * m[i + 6], d.X * m[i] + d.Y * m[i + 3] + d.Z * m[i + 6]
			if math.abs(D) < 1e-9 then if math.abs(P) > S then ok = false break end else local u, v = (-S - P) / D, (S - P) / D if u > v then u, v = v, u end a = math.max(a, u) b = math.min(b, v) if a > b then ok = false break end end end
		if ok and a < mejor then mejor = a quien = c.o end
	end
	return quien and { Instance = quien, Position = o + d * mejor } or nil
end
local RunService = METODOS.GetService(game, "RunService")
local function avanza(dt)
	AHORA += dt
	table.sort(cola, function(a, b) return a.t < b.t end)
	while cola[1] and cola[1].t <= AHORA do table.remove(cola, 1).f() end
	RunService.Heartbeat:lanza(nil, dt)
end
