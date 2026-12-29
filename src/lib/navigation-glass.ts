/**
 * Adapted from Pranay Web Studio's lib/liquid-glass.js.
 * WebGL refracts the locally drawn navigation backdrop, not arbitrary DOM.
 */
export type GlassRect = { x: number; y: number; w: number; h: number };

export const NAVIGATION_GLIDE_MS = 580;

// The current interpolated geometry is also the starting point for a retarget.
export function glideRect(
  from: GlassRect,
  to: GlassRect,
  elapsed: number,
  reduced = false,
) {
  const progress = reduced
    ? 1
    : Math.min(1, Math.max(0, elapsed / NAVIGATION_GLIDE_MS));
  const t = 1 - Math.pow(1 - progress, 3);
  return {
    rect: {
      x: from.x + (to.x - from.x) * t,
      y: from.y + (to.y - from.y) * t,
      w: from.w + (to.w - from.w) * t,
      h: from.h + (to.h - from.h) * t,
    },
    complete: progress === 1,
  };
}

const vertex = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0., 1.);
}`;

const fragment = `#version 300 es
precision highp float;
uniform vec2 uSize, uPixels, uPointer;
uniform vec4 uRect;
uniform vec3 uBase, uTint;
uniform float uDark, uPresent;
out vec4 fragColor;

// Rounded capsule distance, in CSS pixels.
float sd(vec2 p, vec4 box) {
  float r = min(box.z, box.w);
  vec2 q = abs(p-box.xy)-box.zw+r;
  return length(max(q,0.))+min(max(q.x,q.y),0.)-r;
}
vec3 background(vec2 p) {
  vec2 uv = p/uSize;
  // A quiet, fixed optical background in the existing theme's colours.
  float broad = exp(-dot((uv-vec2(.18,.24))*vec2(2.1,1.7),(uv-vec2(.18,.24))*vec2(2.1,1.7)));
  float fold = exp(-pow((uv.x+.36*uv.y-.68)*5.,2.));
  return mix(uBase,uTint,.09*broad+.075*fold);
}
void main() {
  vec2 p = vec2(gl_FragCoord.x/uPixels.x,1.-gl_FragCoord.y/uPixels.y)*uSize;
  vec3 col = background(p);
  float a = .88;
  if (uPresent > .5) {
    float d = sd(p,uRect);
    float sh = sd(p-vec2(0.,2.),uRect);
    col *= 1.-.09*exp(-pow(max(sh,0.)/5.,2.))*smoothstep(-1.,1.,d);
    if (d <= .75) {
      float rim = min(15.,min(uRect.z,uRect.w)*.78);
      float t = clamp(-d/max(rim,1.),0.,1.);
      float m = 1.-sqrt(max(0.,1.-(1.-t)*(1.-t)));
      vec2 grad = vec2(sd(p+vec2(.65,0.),uRect)-sd(p-vec2(.65,0.),uRect),
                       sd(p+vec2(0.,.65),uRect)-sd(p-vec2(0.,.65),uRect));
      vec2 n = grad/max(length(grad),.0001);
      vec2 offset = -n*m*rim*1.35;
      vec2 at = uRect.xy+(p-uRect.xy)/1.06;
      vec3 glass = vec3(background(at+offset*.84).r,background(at+offset).g,background(at+offset*1.16).b);
      glass = mix(glass,uTint,.74);
      vec2 light = uPointer-p;
      float f = dot(n,light/max(length(light),.001));
      float spec = pow(max(f,0.),5.)+.35*pow(max(-f,0.),5.);
      float edge = exp(-max(-d,0.)*1.15);
      glass += vec3(edge*(.06+.24*spec));
      // Keep dark-mode text contrast even on the lit rim.
      if(uDark>.5) glass = min(glass,vec3(.40,.48,.42));
      float mask = 1.-smoothstep(-.5,.5,d);
      col = mix(col,glass,mask);
      a = mix(a,.98,mask);
    }
  }
  fragColor = vec4(clamp(col,0.,1.),a);
}`;

function rgb(hex: string): [number, number, number] {
  const match = /^#([\da-f]{6})$/i.exec(hex.trim());
  if (!match) return [0.2, 0.3, 0.2];
  const n = Number.parseInt(match[1]!, 16);
  return [(n >> 16) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function createNavigationGlass(canvas: HTMLCanvasElement) {
  const gl = canvas.getContext("webgl2", {
    alpha: true,
    premultipliedAlpha: false,
    antialias: false,
    depth: false,
    stencil: false,
    powerPreference: "low-power",
  });
  if (!gl) return null;
  const compile = (type: number, source: string) => {
    const shader = gl.createShader(type);
    if (!shader) throw new Error("No shader");
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
      gl.deleteShader(shader);
      throw new Error("Navigation glass shader failed");
    }
    return shader;
  };
  let vs: WebGLShader | null = null,
    fs: WebGLShader | null = null;
  const program = gl.createProgram(),
    vao = gl.createVertexArray();
  if (!program || !vao) {
    gl.deleteProgram(program);
    gl.deleteVertexArray(vao);
    return null;
  }
  try {
    vs = compile(gl.VERTEX_SHADER, vertex);
    fs = compile(gl.FRAGMENT_SHADER, fragment);
    gl.attachShader(program, vs);
    gl.attachShader(program, fs);
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS))
      throw new Error("Navigation glass link failed");
  } catch {
    gl.deleteProgram(program);
    gl.deleteVertexArray(vao);
    return null;
  } finally {
    gl.deleteShader(vs);
    gl.deleteShader(fs);
  }
  const u = {
    Size: gl.getUniformLocation(program, "uSize"),
    Pixels: gl.getUniformLocation(program, "uPixels"),
    Pointer: gl.getUniformLocation(program, "uPointer"),
    Rect: gl.getUniformLocation(program, "uRect"),
    Base: gl.getUniformLocation(program, "uBase"),
    Tint: gl.getUniformLocation(program, "uTint"),
    Dark: gl.getUniformLocation(program, "uDark"),
    Present: gl.getUniformLocation(program, "uPresent"),
  };
  let palette: {
    dark: boolean;
    desktop: boolean;
    base: [number, number, number];
    tint: [number, number, number];
  } | null = null;
  return {
    draw(
      w: number,
      h: number,
      rect: GlassRect | null,
      pointer: [number, number] | null,
      desktop: boolean,
    ) {
      if (gl.isContextLost() || w < 1 || h < 1) return false;
      const dpr = Math.min(window.devicePixelRatio || 1, desktop ? 1.5 : 1.0);
      const pw = Math.max(1, Math.round(w * dpr)),
        ph = Math.max(1, Math.round(h * dpr));
      if (canvas.width !== pw || canvas.height !== ph) {
        canvas.width = pw;
        canvas.height = ph;
      }
      const dark = document.documentElement.classList.contains("dark");
      if (!palette || palette.dark !== dark || palette.desktop !== desktop) {
        const style = getComputedStyle(document.documentElement);
        palette = {
          dark,
          desktop,
          base: rgb(style.getPropertyValue(desktop ? "--sidebar" : "--card")),
          tint: rgb(style.getPropertyValue("--secondary")),
        };
      }
      const { base, tint } = palette;
      gl.viewport(0, 0, pw, ph);
      gl.useProgram(program);
      gl.bindVertexArray(vao);
      gl.uniform2f(u.Size, w, h);
      gl.uniform2f(u.Pixels, pw, ph);
      gl.uniform2fv(u.Pointer, pointer ?? [w * 0.25, -h * 0.4]);
      gl.uniform4f(
        u.Rect,
        rect ? rect.x + rect.w / 2 : 0,
        rect ? rect.y + rect.h / 2 : 0,
        rect ? rect.w / 2 : 1,
        rect ? rect.h / 2 : 1,
      );
      gl.uniform3fv(u.Base, base);
      gl.uniform3fv(u.Tint, tint);
      gl.uniform1f(u.Dark, dark ? 1 : 0);
      gl.uniform1f(u.Present, rect ? 1 : 0);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      return !gl.isContextLost();
    },
    destroy(release = false) {
      gl.deleteVertexArray(vao);
      gl.deleteProgram(program);
      if (release) gl.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
}
