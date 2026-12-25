# KUWON: Escapa de la fábrica (Roblox)

`KUWON_Escapa.rbxlx` es el juego completo: se abre con Roblox Studio y trae todo adentro.

## Probarlo
1. Instala **Roblox Studio** desde create.roblox.com y entra con tu cuenta de Roblox.
2. **File → Open from File** y elige `KUWON_Escapa.rbxlx`.
3. Presiona **Play** (F5). Para salir, **Stop** (Shift + F5).

## Subirlo
1. **File → Publish to Roblox** → crea uno nuevo y ponle nombre. Al inicio queda privado.
2. En **Game Settings → Avatar** elige **R15**.
3. En **Game Settings → Security** prende **Enable Studio Access to API Services**: así se guardan los récords también en Studio.

## Cómo está hecho
| Archivo | Qué hace |
|---|---|
| `mundo.py` | El mundo pieza por pieza y sus medidas |
| `ver.py` | Fotos del mundo en Blender |
| `armar.py` | Junta mundo y código en el `.rbxlx` |
| `src/` | El código del juego (Luau) |
| `pruebas/probar.mjs` | Un robot juega la partida en un Roblox imitado: `juega`, `dos`, `quieto`, `tunel`, `charolas` |

Después de cambiar algo: `python3 armar.py`. No lleva canciones de nadie.
