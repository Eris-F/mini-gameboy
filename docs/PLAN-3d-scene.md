# 3D Scene Design Document

## Overview

The 3D scene is a Japanese side street at night with a single arcade cabinet as the focal point. Everything is modeled and lit in Blender, baked to textures, and exported as a single GLB file. React Three Fiber loads the GLB and renders it as static textured meshes with zero runtime lights. The only dynamic elements are: the cabinet's screen (Canvas 2D texture), the camera (scripted animation), clickable Smiskis, and puddle reflections.

---

## Scene Layout

### Coordinate System
- **Y-up** (Blender default, matches Three.js)
- **1 Blender unit = 1 meter**
- **Origin (0, 0, 0):** Center of the arcade cabinet's screen

### Top-Down Layout (X-Z plane)

```
            Z- (depth, away from camera)
            │
    ┌───────┼───────────────────────────┐
    │       │   BACK WALL               │
    │  SHOP │                    SHOP   │
    │  LEFT │                    RIGHT  │
    │  (-3) │                    (+3)   │
    │       │                           │
    │───────┤       STREET              │
    │       │                           │
    │       │    ┌─────┐                │
    │       │    │CABIN│ (0,0,0)        │
    │       │    │ ET  │                │
    │       │    └─────┘                │
    │       │                           │
    │───────┤                           │
    │       │   FOREGROUND              │
    │       │                           │
    │       │   CAMERA START            │
    │       │   (0, 1.6, 4.5)          │
    └───────┼───────────────────────────┘
            │
            Z+ (toward camera)
```

### Dimensions
| Element | Position (x, y, z) | Size (w, h, d) |
|---------|-------------------|-----------------|
| Scene bounding box | origin | 8m x 4m x 8m |
| Street ground plane | (0, 0, 0) | 8m x 0.05m x 8m |
| Left wall / shopfronts | (-3.5, 1.5, -1) | 0.3m x 3m x 6m |
| Right wall / shopfronts | (3.5, 1.5, -1) | 0.3m x 3m x 6m |
| Back wall | (0, 1.5, -4) | 8m x 3m x 0.3m |
| Arcade cabinet | (0, 0, 0) | 0.7m x 1.85m x 0.75m |
| Streetlight | (-2, 3, 1) | pole: 0.1m diameter |
| Vending machine prop | (2.8, 0.6, -1.5) | 0.6m x 1.2m x 0.5m |

---

## Arcade Cabinet Design

### Dimensions (real arcade proportions)
- **Width:** 0.70m (27.5 inches)
- **Depth:** 0.75m (29.5 inches)
- **Height:** 1.85m (73 inches) — classic full-size upright
- **Screen area:** 0.40m x 0.35m (centered at y=1.35m from ground)
- **Control panel:** 0.50m x 0.30m, angled 15 degrees, at y=0.95m

### Shape Profile (side view)
```
        ┌──────┐  ← Marquee top (angled back 5°)
        │MARQUE│
        │  E   │  ← 0.25m tall, backlit panel
        ├──────┤
        │      │
        │SCREEN│  ← 0.35m tall, recessed 0.02m
        │      │
        ├──────┤
       /        \  ← Control panel (15° angle)
      /  CONTROLS \
     ├────────────┤
     │            │
     │   BODY     │  ← Main body
     │            │
     │  ┌────┐   │  ← Coin slot at y=0.45m
     │  │COIN│   │
     │  └────┘   │
     │            │
     └────────────┘  ← Base, flush with ground
```

### Materials

| Part | Base Color | Material |
|------|-----------|----------|
| Body | #1a1a2e (very dark navy) | Matte with subtle metallic fleck |
| Side panels | #1a1a2e | Same as body, slight edge wear (lighter edges #2a2a4e) |
| Marquee panel | #0d0d1a | Backlit from inside (emission in bake) |
| Screen bezel | #111122 | Matte black plastic |
| Screen glass | — | Separate mesh for CRT shader (see below) |
| Control panel surface | #1a1a2e | Slightly glossy |
| Joystick | #e8e8e8 (white ball top) | Glossy plastic |
| Buttons | A: #ff3366, B: #33ccff | Glossy plastic, 2 buttons |
| Coin slot | #888888 | Brushed metal |
| Speaker grille | #111122 | Perforated pattern (texture) |
| Base/kick plate | #0d0d1a | Scuffed matte |
| T-molding (edge trim) | #33ccff | Thin strip around edges |

### Control Panel Layout (top-down)
```
┌──────────────────────────────────┐
│                                  │
│     ◯ JOYSTICK        ● A  ● B  │
│     (center-left)    (right)     │
│                                  │
│            ● START               │
│           (center)               │
└──────────────────────────────────┘
```
- Joystick: 8-way, white ball top, chrome shaft
- A button: #ff3366 (pink/red), 30mm diameter
- B button: #33ccff (cyan), 30mm diameter
- Start button: #ffcc00 (yellow), 20mm diameter, below and between A/B

### Screen Mesh (Critical)
- **Mesh name in GLB:** `CRT_Screen`
- **UV mapping:** Full 0-1 UV space mapped to the screen quad
- **Geometry:** Slightly curved outward (subtle barrel distortion baked into mesh, radius ~2m)
- **Position:** Recessed 0.02m into the bezel
- **Aspect ratio:** Match NES 256:224 = ~1.143:1
- **The screen mesh must be a separate object** so R3F can target it and apply the canvas texture + CRT shader

### Character Details (worn but loved)
- 2-3 small stickers on the side (a cat sticker, a bread sticker) — baked into texture
- Very subtle edge wear on corners (lighter color in bake)
- Clean coin slot (well-used but not damaged)
- No graffiti, no heavy damage
- The marquee says nothing (blank/generic glow) — game identity comes from the screen

---

## Japanese Street Environment

### Ground
- **Material:** Dark asphalt (#2a2a2a) with subtle aggregate texture
- **Puddles:** 3-4 puddle areas using a slightly reflective material (roughness: 0.05, metallic: 0.0)
- **Puddle placement:** One large puddle in front of the cabinet (reflects the screen glow), two smaller ones near the sides
- **Puddle geometry:** Separate flat quads sitting 0.001m above the ground plane
- **Sidewalk:** Slightly raised edges along the walls, #555555 concrete, 0.15m wide curb

### Left Shopfront
A small ramen shop, closed for the night:
- **Noren (fabric curtain):** Pulled to one side, dark navy #1a1a3e
- **Window:** Warm interior glow (#ffaa44, emission strength 2.0 in bake)
- **Sign:** Vertical Japanese-style sign, warm white (#fff5e6), reads "ラーメン" (ramen)
- **Awning:** Retracted metal frame awning
- **Door:** Dark wood, #3a2a1a

### Right Shopfront
A small convenience store (konbini), partially lit:
- **Storefront:** Glass front with interior shelving visible (simplified geometry, baked)
- **Sign:** Illuminated blue-white (#aaccff) sign panel
- **Vending machine:** Placed against the wall, Japanese drink vending machine
  - Body: #dddddd (white)
  - Product display: Warm glow (#ffcc88, emission)
  - Dimensions: 0.6m x 1.2m x 0.5m
- **Neon sign:** Small pink neon "OPEN" sign (#ff66aa) — but shop looks closed (contradiction = atmosphere)

### Back Wall
- **Building facade:** Multi-story building visible, 2-3 floors
- **Windows:** Some lit warm yellow (#ffbb55), some dark
- **AC units:** 2-3 small box AC units on the wall
- **Pipes/cables:** Thin cylinder geometry running along the wall
- **Fire escape:** Simple metal staircase/ladder geometry (low poly)

### Props
| Prop | Position | Description |
|------|----------|-------------|
| Streetlight | (-2, 0, 1) | 3m tall, warm white (#ffeedd) light pool on ground |
| Utility pole | (3, 0, 2.5) | With transformer box, wires stretching across |
| Bicycle | (-1.5, 0, 1.5) | Parked against wall, simple geometry |
| Potted plant | (-2.5, 0, -0.5) | Small plant outside ramen shop |
| Manhole cover | (0.5, 0.001, 2) | Circular, #444444 metal |
| Trash bins | (2, 0, 0.5) | 2 small bins, properly sorted (Japan style) |
| Power lines | (y=3.5) | 2-3 wires spanning across the street |
| Crates | (-2, 0, -1) | Stacked wooden crates near ramen shop |

### Atmospheric Geometry
- **Distant buildings:** Very low-poly silhouettes beyond the back wall, dark (#111118) against the sky
- **Sky:** Gradient from deep navy (#0a0a1a) at zenith to dark purple (#1a1028) at horizon
- **No skybox texture needed** — just a gradient background color in R3F

---

## Lighting Setup (Blender — for baking)

All lights exist only in Blender. Runtime has zero lights.

| # | Type | Position | Color | Intensity | Purpose |
|---|------|----------|-------|-----------|---------|
| 1 | Area Light | (0, 2.5, 0.3) facing down-forward | #aabbff (cool blue-white) | 50W | Cabinet top light / ambient fill |
| 2 | Point Light | (0, 1.35, 0.3) | #66ffcc (cyan-green) | 15W | Screen glow onto cabinet body |
| 3 | Point Light | (-2, 3.2, 1) | #ffeedd (warm white) | 80W | Streetlight |
| 4 | Area Light | (-3.2, 1.5, -0.5) facing right | #ffaa44 (warm orange) | 30W | Ramen shop window glow |
| 5 | Area Light | (3.2, 1.5, -1.5) facing left | #aaccff (cool white) | 20W | Konbini sign glow |
| 6 | Point Light | (3, 0.8, -1) | #ffcc88 (warm) | 10W | Vending machine glow |
| 7 | Area Light | (0, 0.01, 0) facing up, 8x8m | #ff66aa (pink) | 3W | Subtle ground bounce from neon |
| 8 | Point Light | (1, 2.5, -3) | #ffbb55 (warm yellow) | 15W | Lit window in back building |
| 9 | Area Light | (0, 4, 0) facing down, 10x10m | #0d0d2a (very dim blue) | 5W | Ambient sky fill |
| 10 | Emission (material) | Marquee panel | #33ccff (cyan) | 3.0 strength | Cabinet marquee backlight |
| 11 | Emission (material) | Neon "OPEN" sign | #ff66aa (pink) | 5.0 strength | Pink neon |
| 12 | Emission (material) | Ramen sign | #fff5e6 (warm white) | 2.0 strength | Shop sign |

### Lighting Notes
- The cabinet should be the clear hero — brightest combined light in the scene
- Ground puddles should catch reflections from the cabinet screen glow and streetlight
- Shadows should be soft (large area lights) not hard
- The overall mood is vibrant nighttime, not horror-dark
- Color temperature contrast: warm shops vs cool cabinet/streetlight

---

## Material & Texture Strategy

### Texture Resolution Targets
| Object | Resolution | Format | Notes |
|--------|-----------|--------|-------|
| Arcade cabinet | 2048x2048 | PNG → WebP | Highest detail, player focal point |
| Ground + puddles | 2048x2048 | PNG → WebP | Large area, needs detail for wet look |
| Left shopfront | 1024x1024 | PNG → WebP | Secondary detail |
| Right shopfront | 1024x1024 | PNG → WebP | Secondary detail |
| Back wall | 1024x1024 | PNG → WebP | Background, less detail needed |
| Props (combined atlas) | 1024x1024 | PNG → WebP | All small props on one atlas |
| Sky/distant buildings | 512x512 | PNG → WebP | Very background |

### What Gets PBR Textures
- **Nothing in the final export.** All PBR information is baked into the lightmap/diffuse bake. The GLB uses only baked diffuse textures (color + light combined). This eliminates all runtime lighting calculations.

### Baking Strategy

#### What to Bake
1. **Combined bake** (diffuse color + direct light + indirect light + shadows + emission) into a single color texture per object/atlas
2. This means the "albedo" texture already contains all lighting information

#### Bake Settings (Blender Cycles)
- **Bake type:** Combined
- **Samples:** 256 (balance quality vs bake time)
- **Margin:** 16px (prevent UV seam bleeding)
- **Selected to Active:** Use for complex objects baked to simplified meshes

#### UV Strategy
- Each major element gets its own UV layout (cabinet, ground, left shop, right shop, back wall, props atlas)
- Maximize UV space usage — no wasted space
- Straighten UVs on flat surfaces for clean baking

#### Bake Output
- Save as PNG (lossless for baking)
- Convert to WebP (lossy, quality 85) for deployment
- Total texture memory target: < 12MB for all textures combined

---

## GLB Export Checklist

### Before Export
- [ ] All textures baked and assigned to Principled BSDF Base Color
- [ ] Remove all lights from the scene (they are baked, not exported)
- [ ] Remove all cameras (R3F handles camera)
- [ ] Apply all transforms (Ctrl+A → All Transforms)
- [ ] Apply all modifiers
- [ ] Remove unused materials
- [ ] Remove unused meshes from the file
- [ ] Name the screen mesh exactly `CRT_Screen`
- [ ] Name each Smiski mesh `Smiski_01` through `Smiski_05`
- [ ] Verify all meshes are manifold (no holes)
- [ ] Check normals face outward

### Export Settings (Blender glTF Export)
- **Format:** GLB (binary)
- **Include:** Selected Objects (or all visible)
- **Transform:** +Y Up
- **Geometry:**
  - Apply Modifiers: ON
  - UVs: ON
  - Normals: ON
  - Vertex Colors: OFF (using textures instead)
  - Materials: Export
  - Images: JPEG quality 85 (or WebP if supported)
- **Compression:** Draco compression ON
  - Quantization Position: 14
  - Quantization Normal: 10
  - Quantization TexCoord: 12
- **Animation:** OFF (no animations in GLB)

### Post-Export Verification
- [ ] GLB file size < 5MB (target: 3MB)
- [ ] Open in [gltf-viewer](https://gltf-viewer.donmccurdy.com/) — verify all textures load
- [ ] Verify `CRT_Screen` mesh is accessible
- [ ] Verify Smiski meshes are accessible
- [ ] No console errors in viewer

---

## Performance Budget

| Metric | Target | Hard Limit |
|--------|--------|------------|
| Total triangles | 30,000 | 50,000 |
| GLB file size | 3MB | 5MB |
| Total texture memory (GPU) | 8MB | 12MB |
| Draw calls | 15 | 25 |
| Runtime lights | 0 | 0 |
| Shader complexity | 1 custom (CRT) | 1 custom |
| Target FPS (iPhone 15 Pro) | 60 | 55 |
| Time to interactive | 2s | 3s |

### Triangle Budget Breakdown
| Element | Triangles |
|---------|----------|
| Arcade cabinet | 3,000 |
| Ground + puddles | 500 |
| Left shopfront | 4,000 |
| Right shopfront | 4,000 |
| Back wall + buildings | 3,000 |
| Streetlight + pole | 500 |
| Vending machine | 1,000 |
| Bicycle | 800 |
| Other props (combined) | 2,000 |
| Smiskis (5 x 400) | 2,000 |
| Power lines + cables | 200 |
| Distant buildings | 1,000 |
| **Total** | **~22,000** |

---

## R3F Loading Strategy

### Scene Component Structure
```tsx
<Canvas>
  <SceneLoader />       {/* useGLTF to load scene.glb */}
  <CabinetScreen />     {/* Finds CRT_Screen mesh, applies canvas texture */}
  <CameraController />  {/* Idle drift + push-in animation */}
  <SmiskiManager />     {/* Finds Smiski meshes, adds click handlers */}
  <AmbientAudio />      {/* Street sounds on user interaction */}
  <Environment />       {/* Background color gradient only */}
</Canvas>
```

### GLB Loading
```typescript
// Use drei's useGLTF with draco decoder
const { scene, nodes } = useGLTF('/scene.glb');

// Find named meshes
const screenMesh = nodes['CRT_Screen'] as THREE.Mesh;
const smiskis = [1,2,3,4,5].map(i => nodes[`Smiski_0${i}`] as THREE.Mesh);
```

### Canvas-to-Texture Pipeline
1. Game engine renders to an offscreen `<canvas>` element (256x224)
2. A `THREE.CanvasTexture` wraps this canvas
3. The texture is assigned to `CRT_Screen` mesh's material
4. Texture is updated every frame: `texture.needsUpdate = true`
5. CRT shader is applied as a custom `ShaderMaterial` on the screen mesh

### CRT Shader
Applied to the `CRT_Screen` mesh. Uniforms:

| Uniform | Type | Default | Description |
|---------|------|---------|-------------|
| `tDiffuse` | sampler2D | — | The canvas texture |
| `uScanlineIntensity` | float | 0.15 | Darkness of scanlines |
| `uScanlineCount` | float | 224.0 | Number of scanlines (matches resolution) |
| `uCurvature` | float | 0.03 | Screen barrel distortion amount |
| `uVignette` | float | 0.3 | Edge darkening |
| `uBrightness` | float | 1.2 | Overall brightness boost |
| `uGlowStrength` | float | 0.08 | Bloom/glow on bright pixels |
| `uFlicker` | float | 0.0 | 0-1 for boot-up flicker animation |
| `uTime` | float | — | For subtle animation |

The shader:
1. Applies barrel distortion to UVs (curvature)
2. Samples the canvas texture
3. Adds horizontal scanlines (sin wave darkening)
4. Applies vignette (darken edges)
5. Adds subtle RGB separation (chromatic aberration, 0.5px offset)
6. Adds glow (simple blur of bright pixels)
7. Multiplies by flicker uniform (for boot-up effect)

### Screen Glow (Scene Impact)
The CRT screen should cast light onto the cabinet body and nearby ground. Since we have baked lighting (static), we have two options:
1. **Bake a default cyan glow** into the cabinet texture (good enough)
2. **Add one small dynamic PointLight** at the screen position, color driven by average screen color (costs performance)

**Decision:** Option 1 — bake a subtle cyan glow. The screen is always the brightest thing anyway.

---

## Camera System

### Starting Position (Establishing Shot)
- **Position:** (0, 1.6, 4.5) — eye height, ~4.5m back from cabinet
- **LookAt:** (0, 1.2, 0) — slightly below screen center (captures full cabinet + some street)
- **FOV:** 45 degrees

### Idle Drift Animation
A subtle, continuous animation that makes the scene feel alive:
- **X oscillation:** sin(time * 0.3) * 0.08 — gentle left-right sway
- **Y oscillation:** sin(time * 0.5) * 0.04 — gentle up-down breathing
- **Rotation:** sin(time * 0.2) * 0.005 radians — barely perceptible rotation
- **Total movement:** < 10cm in any direction, very slow

### Push-In Animation (On Cabinet Tap)
Triggered when user taps the cabinet (not the screen — the cabinet body or area around it).

| Property | Start | End | Duration | Easing |
|----------|-------|-----|----------|--------|
| Position X | 0 | 0 | 1.5s | easeInOutCubic |
| Position Y | 1.6 | 1.35 | 1.5s | easeInOutCubic |
| Position Z | 4.5 | 1.2 | 1.5s | easeInOutCubic |
| LookAt Y | 1.2 | 1.35 | 1.5s | easeInOutCubic |
| FOV | 45 | 35 | 1.5s | easeInOutCubic |

End state: Camera is ~1.2m from the screen, looking directly at it, slightly narrower FOV for less distortion.

### Pull-Out Animation (Back to Street View)
Reverse of push-in, same duration and easing. Triggered by a "Back" button or pressing Escape.

---

## Smiski Placement

5 Smiski figurines hidden throughout the scene. Each is ~4cm tall (0.04m in scene scale). They glow faintly green (#88ffaa, emission strength 0.5 in bake).

| # | Mesh Name | Position | Hidden How |
|---|-----------|----------|------------|
| 1 | Smiski_01 | (-2.5, 0.35, -0.3) | Peeking from behind potted plant |
| 2 | Smiski_02 | (2.9, 1.25, -1.5) | On top of vending machine |
| 3 | Smiski_03 | (0.35, 0, 0) | Sitting at the base of the cabinet (right side) |
| 4 | Smiski_04 | (-1.5, 0.6, 1.5) | In the bicycle basket |
| 5 | Smiski_05 | (1, 2.8, -3.2) | On a windowsill of back building |

### Interaction
- Raycast on click/tap
- If a Smiski mesh is hit, it plays a "found" animation:
  - Scale pulse: 1.0 → 1.3 → 1.0 over 0.3s
  - Glow increase: emission 0.5 → 3.0, stays elevated
  - A soft chime sound (procedural: high sine wave, quick decay)
- Found state is tracked in Zustand store
- When all 5 found: all Smiskis pulse simultaneously, a celebration particle burst

---

## Puddle Reflections

### Approach
Screen-space reflections or cube maps are too expensive. Instead:

1. **Planar reflection meshes:** Each puddle is a flat quad with a `MeshStandardMaterial` that has:
   - `roughness: 0.05` (very reflective)
   - `metalness: 0.9` (mirror-like)
   - `color: #1a1a2e` (dark, tinted)
   - `envMap`: A single pre-baked cubemap of the scene (128x128 per face, baked in Blender)

2. **Alternative (simpler):** Bake the reflections directly into the puddle textures in Blender. No runtime reflection at all. The puddles just "look" reflective because the baked texture includes the reflected scene.

**Decision:** Option 2 — bake reflections into puddle textures. Zero runtime cost. Puddles won't reflect the dynamic screen content, but that is acceptable given the performance constraint.

### Puddle Geometry
- 3-4 irregular-shaped flat quads, 0.001m above ground
- Slightly darker than surrounding asphalt
- Blurred reflection in the bake (glossy shader with roughness 0.1 during bake)

---

## Birthday Reveal Scene (3D)

When all 12 games are completed, the cabinet screen shows the reveal, but the 3D scene also reacts:

1. **All Smiskis glow bright** (emission ramps to 5.0 over 2 seconds)
2. **Screen flickers rapidly** (CRT flicker uniform: random 0-1 for 1 second)
3. **Screen shows:** Darth Vader (pixel art, full body) holding a bouquet of tulips and lilies in one hand, lightsaber off in the other. A Smiski sits on his right shoulder. Text scrolls up in Star Wars crawl style: "Happy Birthday Sofia!"
4. **Subtle particle effect:** Small glowing particles (#ffcc00 gold, #ff66aa pink) drift upward from the cabinet for 10 seconds
5. **The scene does NOT transform** — no new geometry loads, no major changes. Just the lighting/glow effects.

### Darth Vader Pixel Art Spec
- Rendered on the Canvas 2D game screen (256x224)
- Vader: 64px tall, centered, classic silhouette
- Bouquet: 24px wide, tulips (#ff3366, #ff66aa) and lilies (#ffffff, #ffcc88)
- Smiski on shoulder: 12px tall, green (#88ffaa)
- Background: Stars (#ffffff dots on #000011)
- Text: "Happy Birthday Sofia!" in yellow (#ffcc00), Star Wars-style font, scrolling up slowly

---

## Blender File Organization

### Collections
```
Scene Collection
├── Environment
│   ├── Ground
│   ├── Puddles
│   ├── LeftShop
│   ├── RightShop
│   ├── BackWall
│   └── DistantBuildings
├── Cabinet
│   ├── CabinetBody
│   ├── CRT_Screen          ← CRITICAL: must export with this exact name
│   ├── ControlPanel
│   ├── Marquee
│   └── CoinSlot
├── Props
│   ├── Streetlight
│   ├── VendingMachine
│   ├── Bicycle
│   ├── PottedPlant
│   ├── TrashBins
│   ├── Crates
│   ├── UtilityPole
│   └── PowerLines
├── Smiskis
│   ├── Smiski_01            ← Must export with exact names
│   ├── Smiski_02
│   ├── Smiski_03
│   ├── Smiski_04
│   └── Smiski_05
└── Lights                    ← Excluded from export
    ├── StreetLight_lamp
    ├── ShopGlow_left
    ├── ShopGlow_right
    ├── ... (all lights)
    └── AmbientFill
```

---

## Implementation Notes

### What R3F Needs from the GLB
1. The full scene as a traversable node tree (drei's `useGLTF` provides this)
2. `CRT_Screen` mesh accessible by name for canvas texture injection
3. `Smiski_01` through `Smiski_05` accessible by name for click handlers
4. All other meshes are static — just render them as-is
5. No animations in the GLB
6. No lights in the GLB
7. All materials are simple: base color texture only (baked lighting)

### Fallback if Blender Scene Not Ready
If the Blender scene is not ready in time, a procedural fallback can be built:
- Dark box room with emissive panels (simulating shopfronts)
- Procedural cabinet geometry (boxes + cylinders)
- Flat ground with dark texture
- This would take ~2 hours and look acceptable but not impressive
- The Blender scene is the clear priority for visual impact
```

Now Document 3:

```markdown
