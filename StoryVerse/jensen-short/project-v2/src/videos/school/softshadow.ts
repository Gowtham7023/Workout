// Phase 8B lighting (from lighting-test-01 round 2, approved 2026-12-02; default via lighttest.ts LT_P3): contact-hardening soft sun shadows (PCSS-style), written for this project.
//
// Why: three 0.187 PCFShadowMap DOES honour shadow.radius, but in shadow-map TEXELS (5 Vogel taps x hardware 2x2 PCF,
// rotated per pixel by interleaved gradient noise). On a 4096 map that spans 2*Rr metres, radius 4 = 2-19 cm of
// penumbra, i.e. 1-3 px at 720x1280 (round 1/2 measured MAE 0.001); radius 16 becomes visible but dithered (5 taps).
// And the width is constant: no hardening near the contact point.
//
// What: switch the renderer to BasicShadowMap (raw depth readable as sampler2D) and replace three's BASIC getShadow
// with: (1) blocker search over the max-penumbra disc, (2) penumbra = (receiver depth - mean blocker depth) x k, where
// k = tan(sun angular diameter / 2) x (shadow far - near) / (2 Rr) is set per frame through shadow.radius (UV per unit
// of light depth), capped at LT_CAP texels, (3) LT_FT-tap Vogel-disc filter with MANUAL bilinear depth compares, and
// (4) receiver-plane depth bias from screen derivatives (the big kernel would otherwise self-shadow sloped ground).
// Every receiver that includes three's shadowmap chunk gets it (world two-tone, character cards, water...).
import * as THREE from "three";

export type SoftShadowOpts = { cap: number; bs: number; ft: number; noise: number; minTex: number; gmax: number };

let installed = false;
export function installSoftShadows(o: SoftShadowOpts) {
  if (installed) return;
  installed = true;
  const src = THREE.ShaderChunk.shadowmap_pars_fragment;
  // the built chunk has no comments: BASIC = the getShadow( sampler2D ...) that follows the VSM one
  const v = src.indexOf("#elif defined( SHADOWMAP_TYPE_VSM )");
  const el = v < 0 ? -1 : src.indexOf("#else", v);
  const a = el < 0 ? -1 : src.indexOf("float getShadow( sampler2D shadowMap", el);
  const r = a < 0 ? -1 : src.indexOf("return mix( 1.0, shadow, shadowIntensity );", a);
  const e = r < 0 ? -1 : src.indexOf("}", r);
  if (v < 0 || el < 0 || a < 0 || r < 0 || e < 0 || src.slice(el, a).includes("getShadow")) throw new Error("softshadow.ts: three shadowmap_pars_fragment changed");
  const fn = /* glsl */ `
#define LT_CAP ${o.cap.toFixed(2)}
#define LT_BS ${o.bs}
#define LT_FT ${o.ft}
#define LT_NOISE ${o.noise.toFixed(2)}
#define LT_MIN ${o.minTex.toFixed(2)}
#define LT_GMAX ${o.gmax.toFixed(3)}
		float ltShTap( sampler2D sm, vec2 uv, float zr ) { return step( zr, textureLod( sm, uv, 0.0 ).r ); }
		float ltShBil( sampler2D sm, vec2 uv, float zr, vec2 size ) {
			vec2 t = uv * size - 0.5; vec2 f = fract( t ); vec2 b = ( floor( t ) + 0.5 ) / size; vec2 d = 1.0 / size;
			float s0 = ltShTap( sm, b, zr ), s1 = ltShTap( sm, b + vec2( d.x, 0.0 ), zr );
			float s2 = ltShTap( sm, b + vec2( 0.0, d.y ), zr ), s3 = ltShTap( sm, b + d, zr );
			return mix( mix( s0, s1, f.x ), mix( s2, s3, f.x ), f.y );
		}
		vec2 ltVogel( int i, int n, float phi ) {
			float r = sqrt( ( float( i ) + 0.5 ) / float( n ) ); float th = float( i ) * 2.399963229728653 + phi;
			return vec2( cos( th ), sin( th ) ) * r;
		}
		float getShadow( sampler2D shadowMap, vec2 shadowMapSize, float shadowIntensity, float shadowBias, float shadowRadius, vec4 shadowCoord ) {
			float shadow = 1.0;
			shadowCoord.xyz /= shadowCoord.w;
			shadowCoord.z += shadowBias;
			// receiver plane: dz / d(uv) from screen derivatives (taken before any branch)
			vec3 ddx = dFdx( shadowCoord.xyz ), ddy = dFdy( shadowCoord.xyz );
			float det = ddx.x * ddy.y - ddx.y * ddy.x;
			vec2 dz = abs( det ) > 1e-14 ? vec2( ddy.y * ddx.z - ddx.y * ddy.z, ddx.x * ddy.z - ddy.x * ddx.z ) / det : vec2( 0.0 );
			dz = clamp( dz, vec2( -LT_GMAX ), vec2( LT_GMAX ) );
			bool inFrustum = shadowCoord.x >= 0.0 && shadowCoord.x <= 1.0 && shadowCoord.y >= 0.0 && shadowCoord.y <= 1.0;
			if ( inFrustum && shadowCoord.z <= 1.0 ) {
				vec2 tx = 1.0 / shadowMapSize;
				float capUV = LT_CAP * tx.x;
				float phi = LT_NOISE * 6.2831853 * fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) );
				// 1) blocker search (centre tap + LT_BS disc taps)
				float zc = textureLod( shadowMap, shadowCoord.xy, 0.0 ).r;
				float nb = step( zc, shadowCoord.z - 1e-6 ), zs = zc * nb;
				for ( int i = 0; i < LT_BS; i ++ ) {
					vec2 o = ltVogel( i, LT_BS, phi + 1.3 ) * capUV;
					float d = textureLod( shadowMap, shadowCoord.xy + o, 0.0 ).r;
					float blk = step( d, shadowCoord.z + dot( dz, o ) - 1e-6 );
					zs += d * blk; nb += blk;
				}
				if ( nb > 0.0 ) {
					// 2) penumbra from the mean blocker distance (orthographic light: depth is linear)
					float pen = clamp( ( shadowCoord.z - zs / nb ) * shadowRadius, LT_MIN * tx.x, capUV );
					// 3) filter
					float s = 0.0;
					for ( int i = 0; i < LT_FT; i ++ ) {
						vec2 o = ltVogel( i, LT_FT, phi ) * pen;
						s += ltShBil( shadowMap, shadowCoord.xy + o, shadowCoord.z + dot( dz, o ), shadowMapSize );
					}
					shadow = s / float( LT_FT );
				}
			}
			return mix( 1.0, shadow, shadowIntensity );
		}`;
  THREE.ShaderChunk.shadowmap_pars_fragment = src.slice(0, a) + fn + src.slice(e + 1);
}

/** shadow.radius value for the soft path: UV penumbra RADIUS per unit of light depth */
export const penK = (sunDeg: number, depthRange: number, Rr: number) =>
  Math.tan(THREE.MathUtils.degToRad(sunDeg) / 2) * depthRange / (2 * Rr);
