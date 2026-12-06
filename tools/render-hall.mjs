// Offline renderer for the hall backgrounds. The environment raymarch is far too heavy to compile or run in a
// visitor's browser (on Windows the shader compiler alone can stall every tab), so it is rendered here once.
// usage: node tools/render-hall.mjs <wide|plate> <out.html>
import fs from 'fs';
import { SHADERS } from '../src/engine/shaders.js';
const [mode, out] = process.argv.slice(2);
const cam = mode === 'plate'
  ? { W: 1080, H: 2160, ta: [0, 3.82, 0], f: 1.25 }      // phone portrait plate
  : { W: 4400, H: 2750, ta: [0.8, 5, -0.5], f: 0.9 };    // desktop wide bake (aspect 1.6), must match BAKE in hall.js
const fsrc = SHADERS.common + SHADERS.envfs;
fs.writeFileSync(out, `<!DOCTYPE html><html><body style="margin:0;background:#000"><canvas id=c width=${cam.W} height=${cam.H}></canvas><script>
const c=document.getElementById('c'),gl=c.getContext('webgl',{preserveDrawingBuffer:true,alpha:true,premultipliedAlpha:false});
const vs='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';const fsrc=${JSON.stringify(fsrc)};
function sh(t,s){const o=gl.createShader(t);gl.shaderSource(o,s);gl.compileShader(o);if(!gl.getShaderParameter(o,gl.COMPILE_STATUS)){document.title='ERR '+gl.getShaderInfoLog(o);throw 0;}return o;}
const p=gl.createProgram();gl.attachShader(p,sh(gl.VERTEX_SHADER,vs));gl.attachShader(p,sh(gl.FRAGMENT_SHADER,fsrc));gl.bindAttribLocation(p,0,'p');gl.linkProgram(p);gl.useProgram(p);
gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
const u=n=>gl.getUniformLocation(p,n);gl.uniform2f(u('R'),${cam.W},${cam.H});gl.uniform3f(u('RO'),0,1.1,9.5);gl.uniform3f(u('TA'),${cam.ta});gl.uniform1f(u('FOC'),${cam.f});gl.uniform1f(u('SS'),2);
gl.disable(gl.BLEND);gl.enable(gl.SCISSOR_TEST);let y=0;
function step(){gl.scissor(0,y,${cam.W},25);gl.drawArrays(gl.TRIANGLES,0,3);gl.finish();y+=25;document.title='ROW '+y;if(y<${cam.H})setTimeout(step,0);else document.title='DONE';}step();
/* rows come back bottom-up, RGBA, alpha = floor reflectivity */
window.strip=(y0,h)=>{const a=new Uint8Array(${cam.W}*h*4);gl.readPixels(0,y0,${cam.W},h,gl.RGBA,gl.UNSIGNED_BYTE,a);let s='';for(let i=0;i<a.length;i+=32768)s+=String.fromCharCode.apply(null,a.subarray(i,i+32768));return btoa(s);};
</script>`);
