/* Fine della hero in tre atti: invece della sfumatura bianca, una seta arancione sale dal basso,
   copre la hero e schiarisce fino al bianco della sezione dopo. Un solo shader WebGL, nessuna libreria.
   Senza WebGL o con "riduci movimento" la hero resta com'era (sfumatura bianca). */
(() => {
  const show = document.querySelector("[data-hx]");
  if (!show || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const palco = show.querySelector(".hx-palco");
  const cv = document.createElement("canvas");
  const gl = cv.getContext("webgl", { alpha: true, premultipliedAlpha: false });
  if (!gl) return;

  // spazio in piu' in fondo alla hero, solo per la seta: hero-atti.js lo esclude dal conto degli atti
  const EXTRA = 1.2;
  show.classList.add("hx-con-seta");
  show.dataset.extra = EXTRA;
  const st = document.createElement("style");
  st.textContent = ".hx-show.hx-con-seta{height:" + (400 + EXTRA * 100) + "vh}.hx-con-seta .hx-sfuma{display:none}.hx-seta{position:absolute;inset:0;width:100%;height:100%;z-index:8;pointer-events:none;visibility:hidden}";
  document.head.appendChild(st);
  cv.className = "hx-seta";
  cv.setAttribute("aria-hidden", "true");
  palco.appendChild(cv);

  const fs = `precision highp float;
uniform vec2 r;uniform float t,p;
float rnd(vec2 c){return fract(sin(dot(mod(c,256.),vec2(12.9898,78.233)))*43758.5453);}
void main(){
  vec2 uv=gl_FragCoord.xy/r;
  float k=uv.x*clamp(r.x/r.y,.45,2.)/1.6;
  float h=p*1.45-.2+.055*sin(k*6.+t*1.1)+.035*sin(k*13.-t*1.7)+.02*sin(k*27.+t*2.3);
  float m=1.-smoothstep(h-.012,h+.012,uv.y);
  if(m<=0.)discard;
  vec2 x=vec2(uv.x*r.x/r.y,uv.y)*2.2;
  float o=t*.55;
  x.y+=.03*sin(8.*x.x-o);
  float pat=.6+.4*sin(5.*(x.x+x.y+cos(3.*x.x+5.*x.y)+.02*o)+sin(20.*(x.x+x.y-.1*o)));
  float c=smoothstep(.55,1.,p);
  vec3 seta=mix(vec3(.62,.2,.04),vec3(1.,.48,.16),pat);
  vec3 col=mix(seta,vec3(1.),c)+(pat-.8)*.06*(1.-c);
  col+=vec3(1.,.75,.5)*(1.-smoothstep(0.,.09,h-uv.y))*(1.-c)*.35;
  col-=rnd(gl_FragCoord.xy)/40.*(1.-c);
  gl_FragColor=vec4(clamp(col,0.,1.),m);
}`;
  const sh = (k, s) => { const o = gl.createShader(k); gl.shaderSource(o, s); gl.compileShader(o); return o; };
  const pr = gl.createProgram();
  gl.attachShader(pr, sh(gl.VERTEX_SHADER, "attribute vec2 a;void main(){gl_Position=vec4(a,0.,1.);}"));
  gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, fs));
  gl.linkProgram(pr);
  if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) { show.classList.remove("hx-con-seta"); cv.remove(); return; }
  gl.useProgram(pr);
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
  const al = gl.getAttribLocation(pr, "a");
  gl.enableVertexAttribArray(al);
  gl.vertexAttribPointer(al, 2, gl.FLOAT, false, 0, 0);
  const ur = gl.getUniformLocation(pr, "r"), ut = gl.getUniformLocation(pr, "t"), up = gl.getUniformLocation(pr, "p");
  gl.enable(gl.BLEND);
  gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  const fit = () => { const d = Math.min(devicePixelRatio || 1, 1.5); cv.width = cv.clientWidth * d; cv.height = cv.clientHeight * d; gl.viewport(0, 0, cv.width, cv.height); };
  fit();
  addEventListener("resize", fit);

  let vis = true;
  new IntersectionObserver(e => vis = e[0].isIntersecting).observe(show);
  const frame = now => {
    requestAnimationFrame(frame);
    if (!vis) return;
    const rc = show.getBoundingClientRect(), ex = innerHeight * EXTRA;
    const s = Math.min(1, Math.max(0, (-rc.top - (rc.height - innerHeight - ex)) / ex));
    cv.style.visibility = s > 0 ? "visible" : "hidden";
    if (!s) return;
    gl.uniform2f(ur, cv.width, cv.height);
    gl.uniform1f(ut, now / 1000);
    gl.uniform1f(up, s * 1.12);
    gl.clearColor(0, 0, 0, 0);
    gl.clear(gl.COLOR_BUFFER_BIT);
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  requestAnimationFrame(frame);
})();
