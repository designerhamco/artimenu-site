/** Draws pictures on the inside of a round wall, seen from its middle: no slices, so no seams. */
const VERTEX = `#version 300 es
void main(){vec2 p=vec2(gl_VertexID==1?3.:-1.,gl_VertexID==2?3.:-1.);gl_Position=vec4(p,0,1);}`;
const FRAGMENT = `#version 300 es
precision highp float;precision highp sampler2DArray;
uniform sampler2DArray T;uniform vec2 size;uniform float radius,height,gap,offset,density;uniform int count,rows;out vec4 color;
void main(){
  vec2 p=(gl_FragCoord.xy-size*.5)/density;
  float a=atan(p.x,radius),width=height*1.6,wallY=p.y*cos(a);
  float row=rows==2&&wallY<0.?1.:0.;
  float along=(a*radius)/(width+gap)+offset+.5+row*4.5;
  float y=(wallY-(rows==2?(.5-row)*(height+gap):0.))/height;
  float index=floor(along),x=(along-index-.5)*(width+gap)/width;
  vec2 uv=vec2(x+.5,.5-y),inside=vec2(.5-abs(x),.5-abs(y))*vec2(width,height);
  float edge=min(inside.x/cos(a)/cos(a),inside.y/cos(a)),px=1./density;
  float cover=clamp(edge/px+.5,0.,1.),line=1.-clamp((edge-1.)/px+.5,0.,1.);
  vec3 c=textureGrad(T,vec3(uv,float((int(index)%count+count)%count)),vec2(cos(a)*cos(a)*px/width,0.),vec2(0.,-cos(a)*px/height)).rgb;
  color=vec4(mix(vec3(1.),mix(c,vec3(.886),line*.9),cover),1.);
}`;
const TEXTURE = { wide: { width: 1280, height: 800, levels: 11 }, phone: { width: 640, height: 400, levels: 10 } };
/** One row on PC and tablet, two smaller rows on phones so several templates show at once. */
const LAYOUT = {
  wide: { width: 1440, radius: 900, height: 216, gap: 24, rows: 1 },
  phone: { width: 390, radius: 330, height: 108, gap: 10, rows: 2 },
};

export function createWall(canvas: HTMLCanvasElement, pictures: HTMLImageElement[], phoneSize = false) {
  const gl = canvas.getContext("webgl2", { alpha: false, antialias: false });
  if (!gl) return null;
  const program = gl.createProgram();
  for (const [type, source] of [[gl.VERTEX_SHADER, VERTEX], [gl.FRAGMENT_SHADER, FRAGMENT]] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source); gl.compileShader(shader); gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return null;
  gl.useProgram(program);
  const at = (name: string) => gl.getUniformLocation(program, name);
  const uniform = { size: at("size"), radius: at("radius"), height: at("height"), gap: at("gap"), offset: at("offset"), density: at("density"), count: at("count"), rows: at("rows") };
  const texture = gl.createTexture(), target = gl.TEXTURE_2D_ARRAY;
  gl.bindTexture(target, texture);
  const { width: tw, height: th, levels } = TEXTURE[phoneSize ? "phone" : "wide"];
  gl.texStorage3D(target, levels, gl.RGBA8, tw, th, pictures.length);
  // Drawn to one size first: the browser may have picked either copy of a picture.
  const sheet = document.createElement("canvas"), ink = sheet.getContext("2d");
  if (!ink) return null;
  sheet.width = tw; sheet.height = th;
  pictures.forEach((picture, layer) => { ink.drawImage(picture, 0, 0, tw, th); gl.texSubImage3D(target, 0, 0, 0, layer, tw, th, 1, gl.RGBA, gl.UNSIGNED_BYTE, sheet); });
  sheet.width = 0;
  gl.generateMipmap(target);
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  const sharp = gl.getExtension("EXT_texture_filter_anisotropic");
  if (sharp) gl.texParameterf(target, sharp.TEXTURE_MAX_ANISOTROPY_EXT, 8);
  let last = "";
  return {
    draw(offset: number, phone: boolean) {
      const box = canvas.getBoundingClientRect(), zoom = parseFloat(getComputedStyle(canvas).getPropertyValue("--home-zoom")) || 1;
      const layout = phone ? LAYOUT.phone : LAYOUT.wide, width = box.width / zoom, height = box.height / zoom;
      const density = Math.min(2.5, devicePixelRatio * zoom), w = Math.round(width * density), h = Math.round(height * density);
      const key = `${w}-${h}-${phone}-${offset.toFixed(4)}`;
      if (key === last || !w || !h) return;
      last = key;
      if (canvas.width !== w || canvas.height !== h) { canvas.width = w; canvas.height = h; }
      gl.viewport(0, 0, w, h);
      const radius = layout.radius * Math.min(1.5, Math.max(1, width / layout.width)), edge = Math.hypot(1, width / 2 / radius);
      gl.uniform2f(uniform.size, w, h);
      gl.uniform1f(uniform.radius, radius);
      gl.uniform1f(uniform.height, Math.min(layout.height, ((height - 16) / edge - (layout.rows - 1) * layout.gap) / layout.rows));
      gl.uniform1f(uniform.gap, layout.gap);
      gl.uniform1f(uniform.offset, offset);
      gl.uniform1f(uniform.density, density);
      gl.uniform1i(uniform.count, pictures.length);
      gl.uniform1i(uniform.rows, layout.rows);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
    },
    dispose() { gl.deleteTexture(texture); gl.deleteProgram(program); },
  };
}
