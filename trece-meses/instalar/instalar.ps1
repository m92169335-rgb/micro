# Instala o actualiza "Trece Meses" en una carpeta. No toca nada fuera de ella y no pide permisos de administrador.
param([Parameter(Mandatory=$true)][string]$Version, [string]$Destino = "$env:USERPROFILE\Favorites\TreceMeses")
# El antivirus a veces ocupa un archivo recién creado; por eso se reintenta.
function Expandir($z, $d) { foreach ($i in 1..4) { & "$env:SystemRoot\System32\tar.exe" -xf $z -C $d; if (-not $LASTEXITCODE) { return }; Start-Sleep 3 }; throw "No se pudo descomprimir $z" }
$ErrorActionPreference = 'Stop'; $ProgressPreference = 'SilentlyContinue'; [Net.ServicePointManager]::SecurityProtocol = 'Tls12'
$base = "https://raw.githubusercontent.com/m92169335-rgb/micro/$Version/trece-meses/instalar"; $motor = '45.8.2'; $huella = '995589212d0daceb6e37e828dcc565765c343aba9bf2b7acbc4f912c8b1be3b3'
$tmp = Join-Path $Destino '_descarga'; New-Item -ItemType Directory -Force $tmp | Out-Null
if (-not (Test-Path "$Destino\TreceMeses.exe") -or -not (Test-Path "$Destino\motor.txt") -or (Get-Content "$Destino\motor.txt") -ne $motor) {
  $zip = "$tmp\motor.zip"
  if (-not (Test-Path $zip) -or (Get-FileHash $zip -Algorithm SHA256).Hash -ne $huella) { Invoke-WebRequest "https://github.com/electron/electron/releases/download/v$motor/electron-v$motor-win32-x64.zip" -OutFile $zip -UseBasicParsing }
  if ((Get-FileHash "$tmp\motor.zip" -Algorithm SHA256).Hash -ne $huella) { throw 'La descarga del motor no coincide con su huella oficial.' }
  Expandir $zip $Destino
  foreach ($f in 'exe.js','icono.ico') { Invoke-WebRequest "$base/$f" -OutFile "$tmp\$f" -UseBasicParsing }
  $env:ELECTRON_RUN_AS_NODE = '1'
  try { & "$Destino\electron.exe" "$tmp\exe.js" "$Destino\electron.exe" "$Destino\TreceMeses.exe" "$tmp\icono.ico" | Out-Host } finally { Remove-Item Env:ELECTRON_RUN_AS_NODE }
  if (-not (Test-Path "$Destino\TreceMeses.exe")) { throw 'No se pudo crear TreceMeses.exe' }
  Remove-Item "$Destino\electron.exe","$Destino\resources\default_app.asar" -ErrorAction SilentlyContinue; Set-Content "$Destino\motor.txt" $motor
}
Invoke-WebRequest "$base/app.zip" -OutFile "$tmp\app.zip" -UseBasicParsing
if (Test-Path "$Destino\resources\app") { Remove-Item "$Destino\resources\app" -Recurse -Force }
Expandir "$tmp\app.zip" "$Destino\resources"; Remove-Item $tmp -Recurse -Force; "Listo: $Destino\TreceMeses.exe"
