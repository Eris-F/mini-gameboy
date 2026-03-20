# Cabinet Build Complete — Summary Log
Date: 2026-03-20

## Tasks Completed
- A1: Cabinet research (dimensions, profile anatomy)
- A2: Cabinet body profile mesh
- A3: CRT monitor research (layer stack, glass properties)
- A4: CRT monitor — curved glass with spherical bulge (R=1.1m, ~29mm center bulge)
- A5: CRT_Screen mesh — curved with proper 0-1 UV mapping for canvas texture
- A6: CRT verification — front, side, 3/4 angles confirmed
- A7: Control panel research (button sizes, spacing, D-pad design)
- A8: Control panel + D-pad + 5 buttons (A/B/C/Start/Credit)
- A9: Coin door research (standard US coin door anatomy)
- A10: Coin door — frame, recessed door, slot, reject button, return cup, lock, hinges, screws
- A11: Marquee research (light box construction, retainers, dimensions)
- A12: Marquee — backlit glass panel, cavity, retainer strips
- A13: T-molding — cyan (#33ccff) glowing edge strips on all major edges
- A14: Cabinet details — 4 feet/levelers, speaker grille with 24 dots, 4 vent slots, kick plate
- A15: Character details — DEFERRED to texturing phase (stickers, edge wear are texture details)
- A16: Final verification — multi-angle screenshots confirmed

## Statistics
- **Mesh objects:** 77
- **Total vertices:** 1,580
- **Total triangles:** 2,572 (budget: 3,000)
- **Materials:** 26
- **Cabinet width:** 0.72m (widened from original 0.61m spec)
- **Cabinet height:** 1.74m
- **Cabinet depth:** 0.88m

## Key Materials (hex -> linear corrected)
| Material | Hex (sRGB) | Purpose |
|----------|-----------|---------|
| Cab_Body | #1a1a2e | Dark navy cabinet body |
| CP_Surface | #1a1a2e | Control panel surface |
| TMolding_Cyan | #33ccff | Glowing edge trim |
| Mat_Btn_A | #ff3366 | Pink A button |
| Mat_Btn_B | #33ccff | Cyan B button |
| Mat_Btn_C | #ff8833 | Orange C button |
| Mat_Btn_Start | #ffcc00 | Yellow Start button |
| Mat_Btn_Credit | #33cc33 | Green Credit button |
| CRT_Glass_Mat | dark + emission | Curved glass with CRT glow |
| CRT_Screen_Mat | emissive | Canvas texture target |
| Marquee_Glow | #33ccff emission | Backlit marquee panel |
| CoinDoor_Chrome | #d4d4d8 | Chrome hardware |
| CoinDoor_RedBtn | #cc2020 | Red reject button |

## CRT Screen Mesh Details (critical for R3F)
- **Name:** `CRT_Screen` (must be this exact name for GLB export)
- **Vertices:** 169 (12x12 subdivided grid)
- **Curvature:** Spherical, R=1.1m, matches CRT_Glass
- **UVs:** Full 0-1 mapping for 256x224 canvas texture
- **Aspect ratio:** 4:3 (38cm x 28.5cm)

## Next: Group B (Ground + Street)
Tasks 17-20: Build asphalt ground, sidewalk curbs, puddles, verification
