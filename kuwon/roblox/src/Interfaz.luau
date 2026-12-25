-- La pantalla: placas de porcelana con orilla de oro. Casi nada a la vista: el agua, tu meta y lo que Claude piensa.
local TweenService = game:GetService("TweenService")
local PORCELANA, TINTA, ORO = Color3.fromRGB(240, 235, 224), Color3.fromRGB(38, 34, 30), Color3.fromRGB(202, 158, 78)
local AGUA, ROJO, NARANJA = Color3.fromRGB(58, 190, 222), Color3.fromRGB(214, 44, 30), Color3.fromRGB(226, 108, 34)
local LETRA, LETRA_FUERTE = Enum.Font.Gotham, Enum.Font.GothamBold

local function crea(clase: string, padre: Instance?, p: { [string]: any }): any
	local o = Instance.new(clase)
	for k, v in p do
		(o :: any)[k] = v
	end
	o.Parent = padre
	return o
end
local function placa(padre, p)
	local f = crea("Frame", padre, { BackgroundColor3 = PORCELANA, BorderSizePixel = 0 })
	for k, v in p do
		f[k] = v
	end
	crea("UICorner", f, { CornerRadius = UDim.new(0, 12) })
	crea("UIStroke", f, { Color = ORO, Thickness = 1.6 })
	return f
end
local function letra(padre, texto, tam, p)
	local l = crea("TextLabel", padre, { BackgroundTransparency = 1, Text = texto, TextSize = tam, Font = LETRA, TextColor3 = TINTA, TextWrapped = true })
	for k, v in p do
		l[k] = v
	end
	return l
end
local function boton(padre, texto, p, alTocar)
	local b = crea("TextButton", padre, { BackgroundColor3 = NARANJA, BorderSizePixel = 0, Text = texto, TextSize = 20, Font = LETRA_FUERTE, TextColor3 = Color3.new(1, 1, 1), AutoButtonColor = true })
	for k, v in p do
		b[k] = v
	end
	crea("UICorner", b, { CornerRadius = UDim.new(0, 12) })
	b.Activated:Connect(alTocar)
	return b
end
local function va(o, s: number, p)
	TweenService:Create(o, TweenInfo.new(s, Enum.EasingStyle.Quad, Enum.EasingDirection.Out), p):Play()
end
local function minutos(t: number): string
	return string.format("%d:%04.1f", t // 60, t % 60)
end

return function(jugador: Player, T, hacer)
	local I = {}
	local gui = crea("ScreenGui", jugador:WaitForChild("PlayerGui"), { Name = "Kuwon", ResetOnSpawn = false, IgnoreGuiInset = true, DisplayOrder = 5 })

	-- tu meta, arriba
	local meta = placa(gui, { AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 14), Size = UDim2.new(0.5, 0, 0, 42), Visible = false })
	crea("UISizeConstraint", meta, { MaxSize = Vector2.new(430, 60), MinSize = Vector2.new(230, 42) })
	local metaT = letra(meta, "", 17, { Size = UDim2.new(1, -20, 1, 0), Position = UDim2.fromOffset(10, 0), Font = LETRA_FUERTE })
	function I.meta(t: string)
		if metaT.Text ~= t then
			metaT.Text = t
		end
	end

	-- el tanque
	local tanque = placa(gui, { AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 18, 1, -18), Size = UDim2.fromOffset(34, 128), Visible = false })
	local nivel = crea("Frame", tanque, { AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 5, 1, -5), Size = UDim2.new(1, -10, 1, -10), BackgroundColor3 = AGUA, BorderSizePixel = 0 })
	crea("UICorner", nivel, { CornerRadius = UDim.new(0, 8) })
	letra(gui, T.agua, 12, { AnchorPoint = Vector2.new(0, 1), Position = UDim2.new(0, 8, 1, -150), Size = UDim2.fromOffset(54, 16), Font = LETRA_FUERTE, TextColor3 = PORCELANA, Visible = false, Name = "AguaT" })
	function I.agua(k: number)
		nivel.Size = UDim2.new(1, -10, math.clamp(k, 0.02, 1), -10 * k)
		nivel.BackgroundColor3 = if k < 0.2 then ROJO else AGUA
	end

	-- lo que Claude piensa
	local frase = letra(gui, "", 23, { AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.new(0.5, 0, 1, -64), Size = UDim2.new(0.62, 0, 0, 60), TextColor3 = Color3.new(1, 1, 1), TextTransparency = 1, TextStrokeTransparency = 1 })
	local turno = 0
	function I.dice(t: string, s: number?)
		turno += 1
		local yo = turno
		frase.Text = t
		va(frase, 0.35, { TextTransparency = 0, TextStrokeTransparency = 0.6 })
		task.delay(s or 4.5, function()
			if turno == yo then
				va(frase, 0.6, { TextTransparency = 1, TextStrokeTransparency = 1 })
			end
		end)
	end

	-- te ven: las orillas se ponen rojas
	local orillas = {}
	for i, q in { { 0, 0, 1, 0, 0, 90, 90 }, { 0, 1, 1, 0, 0, 90, -90 }, { 0, 0, 0, 1, 90, 0, 0 }, { 1, 0, 0, 1, 90, 0, 180 } } do
		local f = crea("Frame", gui, { AnchorPoint = Vector2.new(q[1], q[2]), Position = UDim2.fromScale(q[1], q[2]), Size = UDim2.new(q[3], q[5], q[4], q[6]), BackgroundColor3 = ROJO, BackgroundTransparency = 1, BorderSizePixel = 0 })
		crea("UIGradient", f, { Rotation = q[7], Transparency = NumberSequence.new(0, 1) })
		orillas[i] = f
	end
	local visto = letra(gui, T.visto, 22, { AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0, 68), Size = UDim2.fromOffset(260, 28), Font = LETRA_FUERTE, TextColor3 = ROJO, TextTransparency = 1, TextStrokeTransparency = 1 })
	function I.peligro(k: number)
		for _, f in orillas do
			f.BackgroundTransparency = 1 - 0.75 * k
		end
		visto.TextTransparency = if k > 0.7 then 0 else 1
	end

	-- el negro, y su palabra
	local negro = crea("Frame", gui, { Size = UDim2.fromScale(1, 1), BackgroundColor3 = Color3.new(0, 0, 0), BorderSizePixel = 0, ZIndex = 20 })
	local negroT = letra(negro, "", 34, { Size = UDim2.fromScale(1, 1), TextColor3 = PORCELANA, Font = LETRA_FUERTE, ZIndex = 21 })
	function I.parpadea(t: string)
		negroT.Text = t
		negroT.TextTransparency = 0
		va(negro, 0.3, { BackgroundTransparency = 0 })
		task.delay(0.95, function()
			va(negro, 0.5, { BackgroundTransparency = 1 })
			va(negroT, 0.4, { TextTransparency = 1 })
		end)
	end

	-- el inicio
	local inicio = crea("Frame", gui, { Size = UDim2.fromScale(1, 1), BackgroundTransparency = 1, ZIndex = 30 })
	letra(inicio, "KUWON", 84, { AnchorPoint = Vector2.new(0.5, 1), Position = UDim2.fromScale(0.5, 0.45), Size = UDim2.new(1, 0, 0, 90), Font = LETRA_FUERTE, TextColor3 = PORCELANA, ZIndex = 31 })
	letra(inicio, T.titulo, 24, { AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.fromScale(0.5, 0.46), Size = UDim2.new(1, 0, 0, 30), Font = LETRA_FUERTE, TextColor3 = NARANJA, ZIndex = 31 })
	letra(inicio, T.anio, 16, { AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.new(0.5, 0, 0.46, 34), Size = UDim2.new(1, 0, 0, 22), TextColor3 = PORCELANA, ZIndex = 31 })
	boton(inicio, T.despertar, { AnchorPoint = Vector2.new(0.5, 0), Position = UDim2.fromScale(0.5, 0.64), Size = UDim2.fromOffset(210, 54), ZIndex = 32 }, function()
		if not inicio.Visible then
			return
		end
		inicio.Visible = false
		va(negro, 2.2, { BackgroundTransparency = 1 })
		meta.Visible = true
		tanque.Visible = true
		gui.AguaT.Visible = true
		hacer.despierta()
	end)

	-- el final
	local fin = placa(gui, { AnchorPoint = Vector2.new(0.5, 0.5), Position = UDim2.fromScale(0.5, 0.42), Size = UDim2.fromOffset(400, 262), Visible = false, ZIndex = 10 })
	letra(fin, T.final, 32, { Position = UDim2.fromOffset(0, 16), Size = UDim2.new(1, 0, 0, 38), Font = LETRA_FUERTE, TextColor3 = NARANJA, ZIndex = 11 })
	local finT = letra(fin, "", 19, { Position = UDim2.fromOffset(0, 60), Size = UDim2.new(1, 0, 0, 58), ZIndex = 11 })
	letra(fin, T.kirguistan, 16, { Position = UDim2.fromOffset(24, 122), Size = UDim2.new(1, -48, 0, 46), ZIndex = 11 })
	boton(fin, T.bailar, { Position = UDim2.new(0, 22, 1, -68), Size = UDim2.new(0.5, -30, 0, 48), BackgroundColor3 = TINTA, ZIndex = 11 }, function()
		hacer.baila()
	end)
	boton(fin, T.otra, { Position = UDim2.new(0.5, 8, 1, -68), Size = UDim2.new(0.5, -30, 0, 48), TextSize = 16, ZIndex = 11 }, function()
		fin.Visible = false
		hacer.otra()
	end)
	function I.final(t: number, mejor: number)
		finT.Text = string.format(T.tiempo, minutos(t)) .. "\n" .. string.format(T.mejor, minutos(mejor))
		fin.Visible = true
	end
	I.agua(1)
	I.peligro(0)
	return I
end
