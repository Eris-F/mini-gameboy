# CRT Monitor Recess Research
Date: 2026-03-20

## Sources
- [Retromash - Making the Bezel](https://retromash.com/2016/05/27/building-a-home-arcade-machine-part-18-making-the-bezel/)
- [Arcade Museum Forums - Dark CRT Glass](https://forums.arcade-museum.com/threads/dark-crt-monitor-glass.496831/)
- [Scott Hanselman - Building Arcade Cabinet Part 2](https://www.hanselman.com/blog/building-your-own-arcade-cabinet-for-geeks-part-2-the-monitor)

## Layer Order (front to back)
1. **Glass/Perspex** — 6mm clear acrylic. Flush with cabinet front face. Slightly reflective. Protects the screen.
2. **Bezel** — Black card/plastic with rectangular cutout. May have printed artwork around the cutout. Hides the monitor internals.
3. **CRT Monitor** — Set back 2-3 inches from the front face. Curved screen on real CRTs. The actual display surface.

## Key Insight
The monitor area is a RECESS in the cabinet body, not something mounted on the surface. Looking at it from the front, you see:
- The cabinet front face with a rectangular hole
- Through that hole, set back inside the cabinet, the glowing screen
- A glass panel sits flush with the front face, giving it that unified look

## 3D Modeling Plan
Instead of boolean-cutting the cabinet body (which is complex and crash-prone), I'll:
1. Add a recessed box behind the front face in the monitor area (dark interior)
2. Place CRT_Screen at the back of this recess
3. Place a bezel frame at the front of the recess
4. Place glass panel flush with the cabinet front face

This creates the visual depth without modifying the main body mesh.

## Materials
- Recess interior: very dark (#020208), matte
- CRT_Screen: emissive (cyan/teal glow, strength 6-8)
- Bezel: dark matte (#030310), slightly different from body
- Glass: near-transparent, low roughness (0.05), slight IOR (1.5)
