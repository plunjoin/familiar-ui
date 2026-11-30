/* Frosted jelly finish — the analytic WebGL2 SDF material from the second
 * reference, carried over onto three's renderer.
 *
 * The reference is a zero-dependency fullscreen-quad shader: it evaluates a
 * rounded-box SDF, an analytic 3D jelly height/normal, Snell refraction with
 * chromatic dispersion, an internal pigment core, the softbox studio
 * reflection and the caustic rim, then filmic-compresses the result. None of
 * that needs three's scene graph, so the port is the fragment shader itself
 * plus a quad vertex shader that writes clip space directly. That keeps it on
 * the same shared renderer, scissor viewport and mirror compositor as the
 * clear MeshPhysicalMaterial path.
 *
 * The only geometric adaptation is u_span: the reference pads its viewport by
 * 14% a side (1.28x), while the shared engine pads by 22% a side (1.44x), so
 * the quad maps its half-extent to `aspect * 1.44` to keep the slab exactly
 * its own box size at rest.
 */

import * as THREE from 'three'

/** Matches the shared engine's 22% padding on each side of the element. */
export const JELLY_VIEWPORT_SPAN = 1.44

export interface FrostedMaterial extends THREE.ShaderMaterial {
  uniforms: {
    u_span: THREE.IUniform<number>
    u_halfSize: THREE.IUniform<THREE.Vector2>
    u_radius: THREE.IUniform<number>
    u_ior: THREE.IUniform<number>
    u_thickness: THREE.IUniform<number>
    u_tilt: THREE.IUniform<THREE.Vector2>
    u_scale: THREE.IUniform<number>
    u_press: THREE.IUniform<number>
    u_baseColor: THREE.IUniform<THREE.Vector3>
    u_isCrystal: THREE.IUniform<number>
    u_hasGradient: THREE.IUniform<number>
    u_grad0: THREE.IUniform<THREE.Vector3>
    u_grad1: THREE.IUniform<THREE.Vector3>
    u_grad2: THREE.IUniform<THREE.Vector3>
    u_grad3: THREE.IUniform<THREE.Vector3>
    u_pointer: THREE.IUniform<THREE.Vector2>
  }
}

const VERTEX_SHADER = /* glsl */ `
  varying vec2 v_uv;

  void main() {
    // The engine's unit plane is 1x1; the quad must cover the padded scissor
    // viewport, so write clip space directly and ignore the camera matrices.
    v_uv = position.xy * 2.0;
    gl_Position = vec4(position.xy * 2.0, 0.0, 1.0);
  }
`

const FRAGMENT_SHADER = /* glsl */ `
  varying vec2 v_uv;

  uniform float u_span;        // padded viewport half-extent (1.44)
  uniform vec2 u_halfSize;     // Physical half-size in normalized units (aspectW, aspectH)
  uniform float u_radius;      // Corner radius ratio [0.06 .. 1.0]
  uniform float u_ior;         // Index of refraction (1.10 ~ 2.20)
  uniform float u_thickness;   // Acrylic optical thickness (0.30 ~ 2.60)
  uniform vec2 u_tilt;         // Hover 3D tilt (rotY, rotX in radians)
  uniform float u_scale;       // Hover & spring press scale
  uniform float u_press;       // Spring press depth [0..1]
  uniform vec3 u_baseColor;    // RGB primary jelly color
  uniform float u_isCrystal;   // 1.0 if clear white crystal mode
  uniform float u_hasGradient; // 1.0 if multi-stop sunset gradient
  uniform vec3 u_grad0;
  uniform vec3 u_grad1;
  uniform vec3 u_grad2;
  uniform vec3 u_grad3;
  uniform vec2 u_pointer;      // Interactive pointer light offset

  // Exact 2D Signed Distance Function (SDF) for a Rounded Box / Capsule / Circle
  float sdRoundedBox2D(vec2 p, vec2 b, float r) {
    vec2 q = abs(p) - b + r;
    return min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r;
  }

  // Smooth Analytical 2D Outward Normal along the Rounded Box / Capsule perimeter
  vec2 gradRoundedBox2D(vec2 p, vec2 b, float r) {
    const float eps = 0.0012;
    float dx = sdRoundedBox2D(p + vec2(eps, 0.0), b, r) - sdRoundedBox2D(p - vec2(eps, 0.0), b, r);
    float dy = sdRoundedBox2D(p + vec2(0.0, eps), b, r) - sdRoundedBox2D(p - vec2(0.0, eps), b, r);
    return normalize(vec2(dx, dy) + vec2(1e-6));
  }

  // Exact Analytic 3D Jelly Cushion Height Z(p) & Exact 3D Surface Normal N(p)
  // ZERO raymarching stepping artifacts — 100% smooth G2 continuous normals!
  void evalJellySurface3D(
    vec2 p,
    vec2 b,
    float r,
    float bevelW,
    float halfDepth,
    out float sdf2D,
    out float bevelU,
    out float zHeight,
    out vec2 contourN2D,
    out vec3 normal3D
  ) {
    sdf2D = sdRoundedBox2D(p, b, r);
    contourN2D = gradRoundedBox2D(p, b, r);

    // bevelU: 0.0 on the flat inner plateau, smoothly increasing to 1.0 at the outer equator rim
    bevelU = clamp(1.0 + sdf2D / bevelW, 0.0, 1.0);

    // Smooth super-elliptical quarter-dome profile:
    // Flat plateau (bevelU == 0 -> z = halfDepth) curving down to 0 at equator (bevelU == 1)
    float uCurve = smoothstep(0.0, 1.0, bevelU);
    float radArg = max(0.0004, 1.0 - uCurve * uCurve);
    zHeight = halfDepth * sqrt(radArg);

    // Analytic derivative dz/d(sdf2D) gives the exact 3D surface normal
    // As bevelU -> 1.0 at the outer rim, the normal tilts smoothly to horizontal (side wall)
    float dU_dSdf = (bevelU > 0.0001 && bevelU < 0.9999) ? (1.0 / bevelW) : 0.0;
    float dCurve_dU = 6.0 * bevelU * (1.0 - bevelU);
    float dz_dSdf = -halfDepth * (uCurve / sqrt(radArg)) * dCurve_dU * dU_dSdf;

    // Outward 3D normal: (-dz/dx, -dz/dy, 1.0) normalized
    normal3D = normalize(vec3(-contourN2D * dz_dSdf, 1.0));
  }

  // 5-stop vivid gradient matching Three.js Instagram/Sunset backing texture
  vec3 evalRichGradient(vec2 uv01) {
    float t = clamp(uv01.x * 0.56 + (1.0 - uv01.y) * 0.56 - 0.06, 0.0, 1.0);
    if (t < 0.333) {
      return mix(u_grad0, u_grad1, smoothstep(0.0, 1.0, t * 3.0));
    } else if (t < 0.666) {
      return mix(u_grad1, u_grad2, smoothstep(0.0, 1.0, (t - 0.333) * 3.0));
    } else {
      return mix(u_grad2, u_grad3, smoothstep(0.0, 1.0, (t - 0.666) * 3.0));
    }
  }

  // Studio Softbox HDR Environment Map in Spherical Reflection Space (Works at all grazing angles!)
  vec3 sampleStudioSoftboxHDR(vec3 R, vec2 ptr) {
    // Base studio ambient dome (bright clean photography cyclorama)
    float skyGrad = clamp(R.y * 0.5 + 0.5, 0.0, 1.0);
    vec3 env = mix(vec3(0.18, 0.21, 0.27), vec3(0.42, 0.46, 0.54), skyGrad);

    // 1. Main Overhead Studio Softbox (Wide luminous diffused light bank above & slightly in front)
    vec3 L_top = normalize(vec3(ptr.x * 0.25, 0.78 - ptr.y * 0.18, 0.62));
    float topSoftbox = smoothstep(0.68, 0.94, dot(R, L_top));
    env += vec3(2.85, 2.90, 3.00) * topSoftbox;

    // 2. Top-Left Key Rim Strip Light (Creates the signature reference-photo upper-left glossy highlight)
    vec3 L_keyLeft = normalize(vec3(-0.62 + ptr.x * 0.2, 0.64 - ptr.y * 0.2, 0.45));
    float keyLeftStrip = smoothstep(0.74, 0.96, dot(R, L_keyLeft));
    env += vec3(2.50, 2.55, 2.65) * keyLeftStrip;

    // 3. Right Contour Rim Softbox
    vec3 L_right = normalize(vec3(0.76, 0.15, 0.63));
    float rightStrip = smoothstep(0.76, 0.95, dot(R, L_right));
    env += vec3(1.65, 1.72, 1.88) * rightStrip;

    // 4. Bottom Uplight White Reflector Card (Creates the luminous lower bevel bounce arc)
    vec3 L_bot = normalize(vec3(0.12, -0.82, 0.56));
    float botCard = smoothstep(0.70, 0.93, dot(R, L_bot));
    env += vec3(1.45, 1.52, 1.65) * botCard;

    return env;
  }

  void main() {
    // 1. Map viewport coordinates with 3D perspective foreshortening & hover scale
    vec2 span = u_halfSize * u_span;
    vec2 p = (v_uv * span) / max(0.65, u_scale);

    // Apply subtle 3D perspective parallax shift when tilting on hover
    float persp = 1.0 + (p.x * u_tilt.x - p.y * u_tilt.y) * 0.14;
    p *= persp;
    p -= vec2(u_tilt.x, -u_tilt.y) * 0.08;

    float minHalf = min(u_halfSize.x, u_halfSize.y);
    float cornerR = clamp(u_radius, 0.06, 1.0) * minHalf;
    float bevelW  = minHalf * 0.31; // Wide, plush jelly bevel shoulder
    float halfDepth = minHalf * (0.42 - u_press * 0.11);

    // 2. Evaluate exact 3D Jelly Surface Height & Analytic 3D Normal
    float sdf2D, bevelU, zHeight;
    vec2 contourN2D;
    vec3 localN;
    evalJellySurface3D(p, u_halfSize, cornerR, bevelW, halfDepth, sdf2D, bevelU, zHeight, contourN2D, localN);

    // Crisp analytical anti-aliased outer silhouette
    float aa = fwidth(sdf2D) * 1.15;
    float alpha = 1.0 - smoothstep(-aa, aa, sdf2D);
    if (alpha <= 0.002) {
      discard;
    }

    // Apply interactive 3D hover tilt to the surface normal
    vec3 N = normalize(vec3(
      localN.x + u_tilt.x * 0.75,
      localN.y - u_tilt.y * 0.75,
      localN.z
    ));
    vec3 V = normalize(vec3(-p * 0.18, 1.0));

    // 3. Snell's Law 3D Refraction through the thick acrylic dome + Chromatic Dispersion
    float iorR = max(1.08, u_ior - 0.022);
    float iorG = max(1.10, u_ior);
    float iorB = max(1.12, u_ior + 0.024);

    vec3 TR = refract(-V, N, 1.0 / iorR);
    vec3 TG = refract(-V, N, 1.0 / iorG);
    vec3 TB = refract(-V, N, 1.0 / iorB);

    // Optical path thickness from the curved front dome down to the internal pigment backing plate
    float opticalDepth = (zHeight + halfDepth * 0.55) * u_thickness;
    vec2 pBackR = p + (TR.xy / max(0.28, -TR.z)) * opticalDepth * 0.52;
    vec2 pBackG = p + (TG.xy / max(0.28, -TG.z)) * opticalDepth * 0.52;
    vec2 pBackB = p + (TB.xy / max(0.28, -TB.z)) * opticalDepth * 0.52;

    vec2 uvR = (pBackR / (u_halfSize * 2.0)) + 0.5;
    vec2 uvG = (pBackG / (u_halfSize * 2.0)) + 0.5;
    vec2 uvB = (pBackB / (u_halfSize * 2.0)) + 0.5;

    // 4. Internal Pigment Core & Subsurface Scattering Glow (Bright, Juicy, High-Saturation!)
    vec3 bodyColor;
    if (u_isCrystal > 0.5) {
      // Clear Crystal White Acrylic (Reference Photo Top-Right Nike Style):
      // Luminous pure white studio base + cool silver-graphite refractive bevel ring + bright crystal rim lip
      float domeLight = clamp(0.55 + 0.45 * (uvG.y - uvG.x * 0.25), 0.0, 1.0);
      vec3 crystalBase = mix(vec3(0.90, 0.93, 0.97), vec3(1.0, 1.0, 1.0), domeLight);

      // Inner silver-gray glass thickness refraction band along the curved bevel
      float glassRefractRing = exp(-pow((bevelU - 0.64) / 0.20, 2.0));
      // Outer bright crystal caustic lip
      float crystalOuterLip = exp(-pow((bevelU - 0.89) / 0.075, 2.0));

      bodyColor = mix(crystalBase, vec3(0.52, 0.57, 0.64), glassRefractRing * 0.58);
      bodyColor += vec3(0.96, 0.99, 1.0) * crystalOuterLip * 0.62;

      // Subtle prism dispersion at the crystal bevel
      bodyColor.r += glassRefractRing * 0.035;
      bodyColor.b += glassRefractRing * 0.065;
    } else if (u_hasGradient > 0.5) {
      // Multi-stop Sunset / Instagram Gradient with RGB dispersion
      float cR = evalRichGradient(uvR).r;
      float cG = evalRichGradient(uvG).g;
      float cB = evalRichGradient(uvB).b;
      bodyColor = vec3(cR, cG, cB);

      // Inner subsurface luminosity boost in the center
      float centerGlow = 1.0 - smoothstep(0.0, 0.95, length(p / u_halfSize));
      bodyColor = min(vec3(1.0), bodyColor * (1.05 + centerGlow * 0.14));
    } else {
      // Solid Juicy Jelly Color (Xiaomi Orange, WeChat Green, NetEase Red, etc.)
      // Center has a warm subsurface transmission glow; body has rich pure chroma
      float radNorm = length(pBackG / (u_halfSize * 1.15));
      vec3 juicyCenter = min(vec3(1.0), pow(u_baseColor, vec3(0.84)) * 1.22 + vec3(0.08, 0.06, 0.02));
      vec3 richBase = u_baseColor * 1.04;
      bodyColor = mix(juicyCenter, richBase, smoothstep(0.0, 0.92, radNorm));
    }

    // 5. Signature Acrylic Jelly Optical Depth Layers (Reference Photo Fidelity):
    //    (a) Rich Inner Bevel Depth Ring (bevelU ~ 0.48) where acrylic thickness increases
    //    (b) Luminous Golden/Emerald Internal Caustic Rim Band (bevelU ~ 0.82)
    if (u_isCrystal < 0.5) {
      // (a) Subtle rich thickness absorption along the inner bevel shoulder (never muddy black!)
      float depthTrench = exp(-pow((bevelU - 0.50) / 0.21, 2.0));
      vec3 richDeepTone = pow(max(bodyColor, vec3(0.02)), vec3(1.42)) * 0.76;
      bodyColor = mix(bodyColor, richDeepTone, depthTrench * clamp(0.32 * u_thickness, 0.15, 0.58));

      // (b) Internal Total-Reflection Caustic Rim (Glowing amber/emerald light trapped inside the outer rim!)
      float causticRim = exp(-pow((bevelU - 0.83) / 0.11, 2.0));
      vec3 glowingRimColor = min(vec3(1.0), pow(bodyColor, vec3(0.60)) * 1.38 + vec3(0.30, 0.25, 0.06));
      // Stronger on bottom & side rims where overhead studio light exits after internal bounce
      float rimDirectional = clamp(0.65 + 0.35 * (-contourN2D.y * 0.6 + abs(contourN2D.x) * 0.4), 0.35, 1.0);
      bodyColor = mix(bodyColor, glowingRimColor, causticRim * rimDirectional * 0.85);

      // Crisp thin outer edge definition (bevelU > 0.93)
      float outerEdge = smoothstep(0.92, 1.0, bevelU);
      bodyColor *= (1.0 - outerEdge * 0.30);
    }

    // 6. Studio Softbox Specular Reflections + Signature Curved Rim Highlight Tubes
    float NdotV = clamp(dot(N, V), 0.0, 1.0);
    float f0 = pow((1.0 - u_ior) / (1.0 + u_ior), 2.0);
    float fresnel = f0 + (1.0 - f0) * pow(1.0 - NdotV, 4.2);

    vec3 R = reflect(-V, N);
    vec3 studioRefl = sampleStudioSoftboxHDR(R, u_pointer);

    // Reference-Photo Signature Glossy White Rim Highlight Tubes hugging the curved bevel shoulder:
    // Continuous, ultra-clean white light strip along bevelU in [0.46 .. 0.74]
    float rimTubeRadial = exp(-pow((bevelU - 0.58) / 0.115, 2.0)) * smoothstep(0.15, 0.42, bevelU);

    // Top & Top-Left / Top-Right sweeping softbox reflection arc
    float topLightAngle = dot(contourN2D, normalize(vec2(-0.28 + u_pointer.x * 0.3, 0.96 - u_pointer.y * 0.2)));
    float topRimArc = smoothstep(-0.15, 0.68, topLightAngle);

    // Secondary Left & Right vertical contour highlight strips
    float sideRimArc = pow(abs(contourN2D.x), 1.6) * smoothstep(-0.4, 0.6, contourN2D.y);

    // Bottom-Right glossy counter-reflection arc
    float botLightAngle = dot(contourN2D, normalize(vec2(0.38 - u_pointer.x * 0.25, -0.92 + u_pointer.y * 0.2)));
    float botRimArc = smoothstep(0.15, 0.82, botLightAngle);

    float studioRimHighlight = rimTubeRadial * (topRimArc * 0.98 + sideRimArc * 0.38 + botRimArc * 0.52);

    // Direct Key & Fill Area Light Speculars on the 3D Curved Bevel
    vec3 L_key = normalize(vec3(-0.32 + u_pointer.x * 0.35, 0.56 - u_pointer.y * 0.35, 0.76));
    vec3 H_key = normalize(L_key + V);
    float specKeySharp = pow(max(0.0, dot(N, H_key)), 110.0) * 0.95;
    float specKeyBroad = pow(max(0.0, dot(N, H_key)), 20.0)  * 0.18;

    vec3 L_fill = normalize(vec3(0.45, -0.52, 0.72));
    vec3 H_fill = normalize(L_fill + V);
    float specFillSharp = pow(max(0.0, dot(N, H_fill)), 85.0) * 0.48;

    // Top flat-face subtle studio softbox sheen (gives the flat face a wet glass coat feel)
    float flatFaceMask = 1.0 - smoothstep(0.0, 0.45, bevelU);
    float topGlassSheen = flatFaceMask * smoothstep(-0.15, 0.92, (p.y / u_halfSize.y) - u_tilt.y * 1.2) * 0.14;

    // 7. Final Physical Composition
    vec3 color = bodyColor;
    // Blend Fresnel Studio Environment reflection along the curved 3D bevel
    color = mix(color, studioRefl, clamp(fresnel * 0.52, 0.0, 0.74));
    // Add crisp white studio softbox rim tubes & area light speculars
    color += vec3(1.0, 0.995, 0.99) * (studioRimHighlight + specKeySharp + specKeyBroad + specFillSharp + topGlassSheen);

    // Clean Filmic Highlight Compression (preserves vivid saturation while keeping highlights silky)
    vec3 x = max(vec3(0.0), color * 1.04);
    color = clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
    color = pow(color, vec3(0.92));

    gl_FragColor = vec4(color * alpha, alpha);
  }
`

/** The analytic frosted material, ready for one instance's uniforms. */
export function createFrostedMaterial(): FrostedMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      u_span: { value: JELLY_VIEWPORT_SPAN },
      u_halfSize: { value: new THREE.Vector2(1, 1) },
      u_radius: { value: 0.45 },
      u_ior: { value: 1.52 },
      u_thickness: { value: 1.45 },
      u_tilt: { value: new THREE.Vector2(0, 0) },
      u_scale: { value: 1 },
      u_press: { value: 0 },
      u_baseColor: { value: new THREE.Vector3(1, 0.4039, 0) },
      u_isCrystal: { value: 0 },
      u_hasGradient: { value: 0 },
      u_grad0: { value: new THREE.Vector3(0.38, 0.08, 0.91) },
      u_grad1: { value: new THREE.Vector3(0.88, 0.19, 0.42) },
      u_grad2: { value: new THREE.Vector3(0.99, 0.49, 0.08) },
      u_grad3: { value: new THREE.Vector3(1.0, 0.78, 0.0) },
      u_pointer: { value: new THREE.Vector2(0, 0) },
    },
    vertexShader: VERTEX_SHADER,
    fragmentShader: FRAGMENT_SHADER,
    transparent: true,
    depthTest: false,
    depthWrite: false,
    premultipliedAlpha: true,
    side: THREE.DoubleSide,
    extensions: { derivatives: true },
  }) as FrostedMaterial
}
