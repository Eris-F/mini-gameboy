# Marquee Light Box Research
Task 11: Research real arcade marquee light boxes
Date: 2026-03-20

## 1. Physical Construction -- Layer Stack (front to back)

The marquee is a backlit light box built into the top of the cabinet. From front to back the layers are:

1. **Front retainer strip** -- black rigid PVC U-channel, ~5/16" tall, screwed to cabinet
2. **Front plexiglass** -- 1/8" (3mm) clear acrylic or tempered glass
3. **Marquee artwork** -- printed translucent film (originally silkscreened), sandwiched between the two plexi layers
4. **Rear plexiglass** -- 1/8" (3mm) clear or frosted acrylic (acts as diffuser on some cabs)
5. **Rear retainer strip** -- matching U-channel on inside
6. **Air gap / light box cavity** -- 3-4" deep box
7. **Fluorescent tube** -- mounted horizontally in the cavity
8. **Back panel** -- 1/8" plywood or MDF, sometimes lined with aluminum foil for reflectivity

Total sandwich at the front face: ~3/8" thick (two plexi sheets + artwork film).

## 2. Dimensions -- Pac-Man Era Standard Upright

Based on the Galaxian/Pac-Man cabinet (same body, Namco 1980):

| Measurement | Value (imperial) | Value (metric) |
|---|---|---|
| **Marquee visible area** | 23" x 9" | 584mm x 229mm |
| **Marquee artwork print size** | 23" x 9" | 584mm x 229mm |
| **Plexiglass cut size** | ~23.5" x 9.5" (slightly oversized for retainer grip) | ~597mm x 241mm |
| **Light box width (internal)** | ~22-23" | ~559-584mm |
| **Light box depth (front-to-back)** | 3 - 4" | 76 - 102mm |
| **Light box height (internal)** | ~9-10" | ~229-254mm |
| **Header board (top of light box)** | 9" deep x ~22" wide | 229mm x 559mm |
| **Cabinet overall width** | 24-25" | 610-635mm |
| **Marquee height from floor** | ~60-62" to bottom edge | ~1524-1575mm |

The marquee adds roughly 9-10" of visual height to the top of the cabinet above the monitor area.

## 3. Retainer / Frame System

Two methods were used on original cabinets:

### Method A: U-Channel Retainers (most common, Pac-Man era)
- Black rigid PVC strips with a U-shaped channel
- Channel width accommodates 1/8" glass, ~5/16" tall profile
- Top retainer: cup faces DOWN, screwed to header board
- Bottom retainer: cup faces UP, screwed to speaker panel top edge
- Plexi+artwork sandwich slides in from the side (or snaps in)
- Standard retainer length: 29" stock, trimmed to cabinet width
- No visible frame on left/right sides -- the cabinet side panels contain the edges

### Method B: L-Bracket Retainers
- Black plastic 90-degree angle strips
- Screwed to top and bottom boards
- Glass/plexi rests against the bracket
- Simpler but less secure

**Key detail for 3D modeling:** The retainers create thin black horizontal lines at the top and bottom of the marquee. The left and right edges are flush with the cabinet side panels (no separate vertical frame pieces). The retainer strips are subtle -- about 5/16" (8mm) visible from front.

## 4. Side Profile / Cross-Section

Viewing the cabinet from the side, the marquee area sits at the very top:

```
                    ___________
                   /           |  <-- Header top (angled ~30deg from horizontal)
                  /   LIGHT    |
                 /    BOX      |
                /   (3-4" deep)|
    MARQUEE -->|=|  fluorescent|  <-- Marquee glass/plexi face (vertical or near-vertical)
               |  \            |
               |   \           |
               |    \  MONITOR |
               |     \ AREA    |
```

**Header angle:** The top panel of the cabinet above the marquee angles backward at approximately 25-35 degrees from horizontal. This creates the classic "leaning back" top profile.

**Marquee face angle:** The marquee glass itself sits approximately vertical or tilted back 0-5 degrees. On Pac-Man cabs specifically, the marquee face is very close to vertical.

**Relationship to monitor:** Below the marquee, the monitor bezel area angles back more steeply (~12 degrees from vertical). There is a horizontal "shelf" or speaker panel between the marquee bottom and the monitor bezel top, typically 2-3" tall.

## 5. Backlight Details

### Original (1980s):
- **Tube type:** F15T8 fluorescent, 18" long, cool white (4100K)
- **Fixture:** Standard 18" fluorescent fixture mounted horizontally
- **Position:** Centered in the light box cavity, roughly 2-3" behind the artwork
- **Quantity:** Single tube for standard width cabs
- **Power:** 15W
- **Heat management:** Small vent holes (1/4") drilled in top and bottom panels

### How it illuminates:
- The fluorescent tube produces diffuse, even light across its length
- The 3-4" air gap between tube and artwork allows light to spread
- Some cabinets line the interior with aluminum foil or white paint for better reflection
- The rear plexiglass (if frosted) acts as an additional diffuser
- Result: even, soft backlight glow with slight hot-spot at center

### For 3D modeling:
- The glow should be brightest at center, gently falling off toward edges
- Warm white to cool white color temperature
- The marquee should be the second-brightest element on the cabinet after the CRT
- Light bleeds slightly at the top and bottom retainer edges

## 6. Header / Top Panel

The header is the angled panel above the marquee:

- Angles back at ~30 degrees from horizontal (varies 25-35 by manufacturer)
- Typically 8-9" deep (front edge to back wall)
- Finished length ~22" (same as cabinet internal width)
- Usually painted black or matches cabinet body color
- On Pac-Man: the header has a flat top area you could set a drink on
- The header creates the "canopy" effect that shades the marquee slightly

## 7. Edge Details -- Marquee vs Cabinet Body

**The marquee does NOT have its own separate frame.** It is integrated into the cabinet structure:

- **Left/Right edges:** The marquee glass fits between the two side panels. The side panel plywood edges are visible (usually covered by T-molding on the side panel edge, not on the marquee itself).
- **Top edge:** The header board sits directly above, with the retainer strip creating the transition.
- **Bottom edge:** The speaker panel or horizontal shelf sits below, again with a retainer strip.
- **The glass is recessed** about 1/4 - 3/8" from the front face of the side panels, creating a subtle shadow line.
- **T-molding** runs along the side panel edges but does not frame the marquee itself.

## Summary for Blender Modeling

To model a faithful Pac-Man era marquee:

1. **Box geometry:** Create a 584mm x 229mm x 90mm (23" x 9" x 3.5") box recessed into the top of the cabinet
2. **Front face:** A thin plane (the marquee glass) set ~8mm (5/16") behind the front edge of the side panels
3. **Retainer strips:** Two thin black strips (8mm tall x 3mm deep) at top and bottom of the glass opening
4. **No side frame:** Left and right edges are the cabinet side panels themselves
5. **Header above:** Angled panel at ~30 degrees from horizontal, 229mm deep
6. **Material:** The marquee plane should be emissive/backlit, brighter at center, with slight falloff
7. **Glass material:** Slight glossy reflection on the front face to sell the glass look
8. **Light bleed:** Subtle glow escaping at retainer edges

### Key proportions relative to cabinet (1730mm total height):
- Marquee bottom edge: ~1500mm from floor
- Marquee top edge: ~1730mm from floor (229mm tall)
- Marquee visible area: 584mm wide x 229mm tall
- Light box depth: ~90mm behind the glass face
