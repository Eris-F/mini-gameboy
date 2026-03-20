# CRT Glass & Tube Research for 3D Modeling

## Summary

Research into authentic arcade CRT monitor glass shape, curvature, and physical characteristics for accurate 3D modeling of the arcade cabinet's monitor.

---

## 1. Glass Shape — Front Face Curvature

### Curvature Type: Spherical (arcade-era CRTs)

Arcade cabinets from the 1980s-1990s used **spherical curvature** CRTs — the faceplate is a section of a sphere, curving equally in both horizontal and vertical directions. This is the classic "bubble" look.

Three CRT screen shape categories existed:
- **Spherical** — section of a sphere (oldest, most common in arcades)
- **Cylindrical** — curved horizontally, flat vertically (Sony Trinitron only)
- **Flat Square Tube (FST)** — nearly flat, minimal curvature (late 1990s+)

**Arcade cabinets overwhelmingly used spherical-curvature shadow mask tubes**, not Trinitron cylindrical tubes.

### Radius of Curvature

The radius of curvature of CRT screens evolved over time:
- **Early CRTs (1960s-70s):** ~30 inches (762mm) radius — very curved, "headlight effect"
- **Mid-era CRTs (1980s-early 90s):** ~40-50 inches (1000-1270mm) — moderate curve
- **Late CRTs (mid 90s):** ~68 inches (1727mm) — subtle curve
- **FST "flat" tubes (late 90s):** ~2500mm (2.5m) conventional panel radius
- **Truly flat (2000s):** ~100m radius (effectively flat)

**For a classic 1980s-90s arcade cabinet, use approximately 1000-1300mm (40-50 inch) radius of curvature.** This produces the distinctive, visible bubble that players remember.

### Bulge Depth (Sagitta Calculation)

The bulge depth can be calculated using the spherical cap formula:

```
sagitta = R - sqrt(R^2 - (d/2)^2)
```

Where R = radius of curvature, d = screen width.

**For a 19-inch arcade CRT (viewable diagonal ~46cm, ~370mm wide for 4:3):**

| Radius of Curvature | Bulge at Center | Era/Type |
|---------------------|----------------|----------|
| 762mm (30") | ~24mm | Early 1970s, very curved |
| 1000mm (40") | ~17mm | Classic 1980s arcade |
| 1270mm (50") | ~14mm | Late 1980s arcade |
| 1727mm (68") | ~10mm | 1990s, subtle curve |
| 2500mm (FST) | ~7mm | Late 1990s "flat" |

**Recommended for modeling: ~15-18mm bulge at center** for an authentic classic arcade look. This is roughly 1/16 of the screen width — subtle but clearly visible, especially in profile.

### Curvature is Uniform

On spherical CRTs, the curvature is the same in all directions (it's a section of a sphere). The screen appears to "pillow" outward uniformly from all edges toward the center.

---

## 2. Tube Shape from the Side — Funnel Profile

A CRT tube has three distinct sections from front to back:

### Front: Faceplate/Panel
- The flat-ish (spherically curved) front glass
- Thickest part of the tube: ~19mm (3/4 inch) at center
- Even thicker at edges (up to 25mm+)
- Made of barium-strontium glass or leaded glass (X-ray blocking)
- Has a distinct **rim/lip** where it meets the funnel (the "frit seal" joint)

### Middle: Funnel/Cone
- Tapers from the rectangular faceplate to the circular neck
- The funnel shape transitions from rectangular cross-section at the panel to circular at the neck
- Funnel wall thickness is much thinner than the faceplate (~3-5mm)
- Made of leaded glass
- The funnel is where the internal conductive coating (aquadag) is applied

### Back: Neck
- Narrow cylindrical tube, ~30-36mm diameter
- Houses the electron gun assembly
- Glass thickness similar to a vacuum tube: ~3mm (1/8 inch)
- Extends straight back from the funnel

### Overall Depth (front to back)

For a 19-inch CRT tube:
- **Total tube depth:** approximately 400-460mm (16-18 inches)
- **Faceplate to funnel start:** ~20-25mm
- **Funnel length:** ~250-300mm
- **Neck length:** ~120-150mm

The rule of thumb: **a CRT monitor's depth is roughly equal to its screen diagonal.** A 19" tube is about 17-18" deep. Short-neck designs (late 1990s) reduced this by ~2 inches using 100-degree deflection tubes instead of 90-degree.

### Profile Shape

From the side, the CRT looks like:
```
    _______________
   /               \      <- Faceplate (slight outward bulge)
  |                 |     <- Frit seal / rim
   \               /      <- Funnel begins, tapering
    \             /
     \           /
      \         /
       \       /
        |     |           <- Neck (cylindrical)
        |     |
        |_____|           <- Electron gun at back
```

The funnel taper is **not linear** — it follows a curved profile designed to minimize stress. The transition from rectangular panel to circular neck happens gradually through the funnel.

---

## 3. Specific Arcade CRT Models

### Wells Gardner (most common US arcade manufacturer)

| Model Series | Size | Type | Resolution | Notes |
|-------------|------|------|------------|-------|
| K4900 | 19" | Standard Res | 15kHz CGA | Most common in 1980s arcades |
| K7000 | 19" | Medium Res | 25kHz EGA | Used same tube as K4900 |
| K4600 | 19" | Standard Res | 15kHz | Earlier model |
| 25K7191 | 25" | Standard Res | 15kHz | Large cabinet format |
| U3100 | 19" | VGA | 31kHz | Later model |

**The K4900 is the quintessential arcade CRT.** It used a **19VLTP22** tube (19" viewable, standard phosphor P22).

### Other Manufacturers
- **Sanyo** — Common in Japanese cabinets (Taito, SNK candy cabs)
- **Electrohome G07** — Very common in early 1980s (Pac-Man era)
- **Hantarex** — European arcade cabinets
- **Nanao/Eizo** — Japanese cabinets, especially Sega

### Common Tube Sizes in Arcades

| Size | Face Diagonal | Viewable Diagonal | Typical Cabinet |
|------|--------------|-------------------|-----------------|
| 19" (A49/M46) | 49cm (19.3") | 46cm (18.1") | Standard upright |
| 25" (A63) | 63cm (24.8") | 59cm (23.2") | Large/deluxe upright, candy cabs |
| 13" (A34) | 34cm | ~31cm | Cocktail/countertop |
| 27" | 69cm | ~64cm | Large format |

**For the Sofia arcade cabinet (standard upright): use 19" monitor specs.**

---

## 4. The Bezel Assembly

The bezel is the frame/surround between the CRT tube and the cabinet opening. In an arcade cabinet, the monitor assembly from front to back consists of:

### Layer Stack (front to back):
1. **Bezel glass/plexi** — a flat or very slightly curved piece of glass or plexiglass (Lexan)
2. **Air gap** — small gap between bezel glass and CRT face (~5-15mm)
3. **CRT faceplate** — the actual curved tube face
4. **Monitor chassis frame** — metal bracket holding the tube

### Bezel Glass Properties
- Material: Glass, plexiglass (perspex), or Lexan (polycarbonate)
- **Often tinted/smoked** — dark or neutral-density tinting is extremely common
- Tinting serves multiple purposes:
  - Hides the visible edges of the CRT tube behind the bezel frame
  - Improves perceived contrast (darker blacks)
  - Makes the game image appear to "float" in dark space
  - Hides screen burn when the game is off
- Some games used **printed/silk-screened bezels** with artwork framing the screen
- Nintendo cabinets specifically used smoked plexi as a signature style

### Bezel Frame
- Usually black-painted wood or plastic frame
- Creates a rectangular window around the visible screen area
- The bezel opening is typically **slightly smaller** than the CRT's viewable area
- Frame width: approximately 20-40mm on each side

### Important for Modeling
The player **does not see the raw CRT tube** in a properly assembled cabinet. They see:
1. The bezel frame (black surround)
2. Through tinted glass/plexi
3. The curved CRT image behind it

This means for the 3D model, the visible "screen" should show:
- A dark, slightly tinted glass surface (the bezel glass)
- Behind which the CRT's curved, glowing image appears
- The CRT glass curvature may or may not be visible depending on how close the bezel glass sits

---

## 5. Visible Screen Area vs Total Tube Face

### Size Nomenclature
- **Face diagonal**: Total glass face measurement (how the tube is made)
- **Viewable diagonal**: Phosphor-coated area (the actual image area)
- **Bezel-visible area**: What the player actually sees (smallest)

### For 19" Arcade CRT:
- **Total face diagonal:** 49cm (19.3")
- **Viewable diagonal:** 46cm (18.1") — phosphor area
- **Viewable area dimensions (4:3):** approximately 368mm x 276mm (14.5" x 10.9")
- **Total face dimensions (4:3):** approximately 392mm x 294mm (15.4" x 11.6")
- **Bezel-visible area:** typically 350-360mm x 260-270mm

The viewable area is approximately **87-90% of the total face diagonal**. The remaining ~10-13% is the dark border between the phosphor edge and the frit seal.

### For 25" Arcade CRT:
- **Total face diagonal:** 63cm (24.8")
- **Viewable diagonal:** 59cm (23.2")
- **Viewable area (4:3):** approximately 472mm x 354mm

---

## 6. Aspect Ratio

### Standard Arcade CRT: 4:3

All standard arcade CRTs used **4:3 aspect ratio**. This is true for both horizontal (standard) and vertical (TATE) orientations.

- **Horizontal games** (most games): 4:3 landscape
- **Vertical games** (shmups, Pac-Man, Donkey Kong): monitor rotated 90 degrees, giving 3:4 portrait

For the Sofia cabinet displaying a game selection grid: **4:3 horizontal orientation**.

Game resolution: 256x224 pixels (common JAMMA standard) renders at 4:3 with slight horizontal stretch.

---

## 7. Edge Details — Rim and Lip

### The Frit Seal
The CRT faceplate and funnel are two separate pieces of glass joined by a **frit seal** — a glass-cement bond visible as a white/grey line around the perimeter of the tube face.

### Edge Profile (cross-section from front)
```
         Bezel glass (flat)
         _______________
        |               |
   _____|_______________|_____
  /         Air gap           \
 /   _____________________     \
|   /                     \    |  <- CRT glass bulge
|  |   Phosphor screen     |   |
|   \_____________________/    |
|         |           |        |
|         | Frit seal |        |
|_________|___________|________|  <- Funnel begins
```

### CRT Lip/Rim Characteristics
- The edge of the CRT faceplate has a **distinct rounded lip** where the glass curves back to meet the funnel
- This lip is approximately **8-15mm wide** as the faceplate tapers to meet the frit seal
- The glass at the extreme edge is thicker than at center (structural requirement)
- The rim has a noticeable **radius/chamfer** — not a sharp edge
- The frit seal itself is a ~3-5mm wide band of gray-white glass cement
- Behind the frit seal, the funnel glass begins, tapering backward

### Visible Edge Treatment
In a properly assembled arcade cabinet, the CRT rim is hidden behind the bezel frame. Only the central portion of the faceplate (the phosphor area) is visible through the bezel opening.

---

## 8. Glass Color and Appearance

### When Powered Off
- **Natural glass color:** Dark gray with a slight green or blue-green tint
- The phosphor coating on the inside gives a subtle **gray-green** appearance
- Older CRTs with lighter glass appear more gray; later tubes with darker glass appear nearly black
- The glass is **not perfectly transparent** — it has a slight opacity/haziness
- There is no backlight, so the screen appears quite dark when off

### When Powered On (No Signal)
- The phosphor glows very faintly if brightness is turned up, showing a dark gray raster
- With proper brightness setting, the screen should appear black

### Tint Evolution
- **Early CRTs (1970s-80s):** Lighter gray glass, less contrast
- **Later CRTs (1990s+):** Increasingly dark/tinted glass for better contrast
- Some manufacturers added **anti-reflective coatings** (typically giving a slight purple/blue reflection sheen)

### With Tinted Bezel Glass
When the smoked bezel glass is in front:
- The screen appears **very dark/black** when off
- Colors appear richer and more saturated when on
- Reflections are reduced
- The overall appearance is a deep, dark rectangle with the game image appearing to float inside

### Key Visual Properties for Modeling
- **Reflectivity:** CRT glass is quite reflective (like a window) — it catches room lighting, overhead lights
- **Specular highlights:** Strong, visible reflections of light sources
- **Fresnel effect:** More reflective at glancing angles, more transparent straight-on
- **Internal reflections:** Some ghosting/double-image from thick glass
- **Surface texture:** Smooth, polished glass — high gloss finish
- **Shadow mask/aperture grille:** Not visible at normal viewing distance (0.63-0.90mm pitch)

---

## Modeling Recommendations

### For the Blender CRT Model

1. **Screen geometry:** Use a subdivided plane with spherical displacement/bulge
   - Apply ~15mm of outward bulge at center (for 19" tube, ~1000-1200mm radius)
   - The bulge should be spherical (equal in X and Y)
   - Edges of the screen should be nearly flush with the bezel plane

2. **Glass material:**
   - Dark gray-green base color (RGB approximately 0.02, 0.025, 0.02)
   - High glossiness/low roughness (0.05-0.1)
   - Fresnel-based reflectivity (IOR ~1.52 for glass)
   - Slight transmission for the game image to show through
   - Mix between reflective glass and emissive game screen

3. **Bezel glass (if modeled separately):**
   - Flat or very slightly curved plane in front of CRT
   - Tinted dark (transmission ~40-60%)
   - High gloss, same IOR as glass
   - Adds a layer of depth between viewer and screen

4. **Edge/rim detail:**
   - The CRT glass edge should have a visible rounded lip
   - Bevel/chamfer the edge approximately 5-8mm
   - The frit seal line can be suggested with a subtle lighter ring at the glass perimeter

5. **Screen dimensions for 19" tube in cabinet:**
   - Bezel opening: ~350mm x 265mm (visible play area)
   - CRT visible face: ~370mm x 278mm
   - Total tube face: ~392mm x 294mm
   - Bulge depth from bezel plane: ~15mm at center

6. **Reflection considerations:**
   - The CRT should reflect the marquee light above it
   - Subtle reflections of the control panel below
   - These reflections sell the "glass" look and are crucial for realism

---

## Sources

- [CRT Database — Flat or Curved CRTs](https://crtdatabase.com/articles/flat-or-curved-crts-which-is-better)
- [RepairFAQ — CRT Picture Tube Information](https://www.repairfaq.org/sam/crtfaq.htm)
- [PCTechGuide — Types of CRT Monitors](https://www.pctechguide.com/crt-monitors/the-different-types-of-crt-monitors-from-shortneck-to-fst)
- [Arcade Otaku Wiki — CRT Designation Systems](https://wiki.arcadeotaku.com/w/CRT_designation_systems)
- [Arcade Controls Forum — CRT Glass Thickness](http://forum.arcadecontrols.com/index.php?topic=77551.0)
- [Arcade Museum Forums — CRT Monitors](https://forums.arcade-museum.com/threads/crt-monitors.381794/)
- [Arcade Museum Forums — Dark CRT Monitor Glass](https://forums.arcade-museum.com/threads/dark-crt-monitor-glass.496831/)
- [Arcade Controls Forum — Tinted Bezel Glass](http://forum.arcadecontrols.com/index.php?topic=135621.0)
- [Wells Gardner K4900 Service Manual (PDF)](https://www.thegeekpub.com/wp-content/uploads/2023/02/Wells-Gardner-K4900-Service-Manual.pdf)
- [Google Patents — Flat CRT Panel US20020084741](https://patents.google.com/patent/US20020084741)
- [Wikipedia — Cathode Ray Tube](https://en.wikipedia.org/wiki/Cathode-ray_tube)
- [MadeHow — How CRT is Made](https://www.madehow.com/Volume-2/Cathode-Ray-Tube.html)
- [Blender Artists — CRT Screen Bulge Modeling](https://blenderartists.org/t/trying-to-make-low-poly-crt-screen-how-to-add-bulge-to-a-plane/563651)
