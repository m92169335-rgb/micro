-- Convierte a cada jugador en un robot de porcelana: visor negro, ojos ambar, hombros naranjas y el tanque de agua en la espalda.
local PORCELANA, NARANJA, HIERRO = Color3.fromRGB(236, 230, 218), Color3.fromRGB(226, 108, 34), Color3.fromRGB(44, 46, 50)
local AMBAR, AGUA, NEGRO = Color3.fromRGB(255, 190, 90), Color3.fromRGB(70, 205, 235), Color3.fromRGB(14, 14, 16)
local OSCURAS = { Hand = true, Foot = true, LowerTorso = true }

local function pega(base: BasePart, nombre: string, s: Vector3, cf: CFrame, color: Color3, material: Enum.Material, forma: Enum.PartType?)
	local p = Instance.new("Part")
	p.Name = nombre
	p.Shape = forma or Enum.PartType.Block
	p.Size = s
	p.Color = color
	p.Material = material
	p.CanCollide = false
	p.CanTouch = false
	p.CanQuery = false
	p.Massless = true
	p.CFrame = base.CFrame * cf
	local w = Instance.new("WeldConstraint")
	w.Part0 = base
	w.Part1 = p
	w.Parent = p
	p.Parent = base.Parent
	return p
end

return function(c: Model)
	for _, o in c:GetChildren() do
		if o:IsA("BasePart") and o.Name ~= "HumanoidRootPart" then
			local oscura = false
			for k in OSCURAS do
				oscura = oscura or string.find(o.Name, k) ~= nil
			end
			o.Color = if oscura then HIERRO else PORCELANA
			o.Material = if oscura then Enum.Material.Metal else Enum.Material.SmoothPlastic
		end
	end
	local cabeza = c:FindFirstChild("Head") :: BasePart?
	local torso = (c:FindFirstChild("UpperTorso") or c:FindFirstChild("Torso")) :: BasePart?
	local M, F = Enum.Material, Enum.PartType
	if cabeza then
		local cara = cabeza:FindFirstChildOfClass("Decal")
		if cara then
			cara:Destroy()
		end
		pega(cabeza, "Casco", Vector3.new(1.5, 1.5, 1.5), CFrame.new(0, 0.12, 0), PORCELANA, M.SmoothPlastic, F.Ball)
		pega(cabeza, "Visor", Vector3.new(1.12, 0.62, 0.5), CFrame.new(0, 0.08, -0.52), NEGRO, M.Glass)
		pega(cabeza, "Antena", Vector3.new(0.07, 0.8, 0.07), CFrame.new(0.45, 1, 0.1), HIERRO, M.Metal)
		for _, s in { -1, 1 } do
			pega(cabeza, "Ojo", Vector3.new(0.17, 0.36, 0.06), CFrame.new(s * 0.25, 0.08, -0.79), AMBAR, M.Neon)
			pega(cabeza, "Oido", Vector3.new(0.3, 0.6, 0.6), CFrame.new(s * 0.72, 0.1, 0), NARANJA, M.Metal, F.Cylinder)
		end
	end
	if torso then
		local s = torso.Size
		pega(torso, "Peto", Vector3.new(s.X * 0.72, s.Y * 0.62, 0.22), CFrame.new(0, 0.1, -s.Z / 2 - 0.06), PORCELANA, M.SmoothPlastic)
		pega(torso, "Nucleo", Vector3.new(0.12, 0.42, 0.42), CFrame.new(0.3, 0.12, -s.Z / 2 - 0.2) * CFrame.Angles(0, math.pi / 2, 0), NARANJA, M.Neon, F.Cylinder)
		for _, l in { -1, 1 } do
			pega(torso, "Hombro", Vector3.new(0.95, 0.95, 0.95), CFrame.new(l * (s.X / 2 + 0.38), s.Y * 0.36, 0), NARANJA, M.SmoothPlastic, F.Ball)
			pega(torso, "Marco", Vector3.new(0.14, 1.7, 0.14), CFrame.new(l * 0.52, 0.1, s.Z / 2 + 0.5), NARANJA, M.Metal)
		end
		local arriba = CFrame.Angles(0, 0, math.pi / 2)
		pega(torso, "Agua", Vector3.new(1.3, 0.66, 0.66), CFrame.new(0, 0.1, s.Z / 2 + 0.46) * arriba, AGUA, M.Neon, F.Cylinder)
		pega(torso, "Vidrio", Vector3.new(1.5, 0.84, 0.84), CFrame.new(0, 0.1, s.Z / 2 + 0.46) * arriba, Color3.new(0.85, 0.95, 1), M.Glass, F.Cylinder).Transparency = 0.7
		for _, y in { -0.72, 0.92 } do
			pega(torso, "Tapa", Vector3.new(0.18, 0.96, 0.96), CFrame.new(0, y, s.Z / 2 + 0.46) * arriba, HIERRO, M.Metal, F.Cylinder)
		end
	end
end
