// The Welcome screen's 3D logo (SPEC2.md, "3D logo"), one native Android view that every framework embeds.
// Copy this file into an app's Android sources and change only the package line. It reads assets/logo-half.mesh.
package saldoa.bench.shared

import android.content.Context
import android.graphics.SurfaceTexture
import android.opengl.EGL14
import android.opengl.EGLConfig
import android.opengl.EGLContext
import android.opengl.EGLDisplay
import android.opengl.EGLSurface
import android.opengl.GLES30
import android.opengl.Matrix
import android.os.Handler
import android.os.HandlerThread
import android.view.Choreographer
import android.view.TextureView
import java.nio.ByteBuffer
import java.nio.ByteOrder
import java.nio.FloatBuffer
import kotlin.math.PI
import kotlin.math.min
import kotlin.math.pow
import kotlin.math.sin

class Logo3DView(context: Context) : TextureView(context), TextureView.SurfaceTextureListener, Choreographer.FrameCallback {
    private val thread = HandlerThread("Logo3D").apply { start() }
    private val gl = Handler(thread.looper)
    private var renderer: Renderer? = null
    private var running = false
    private var start = 0L
    /** Called once, on the main thread, after the first frame with the model is on its way to the screen. */
    var onFirstFrame: (() -> Unit)? = null

    init {
        isOpaque = true
        surfaceTextureListener = this
    }

    override fun onSurfaceTextureAvailable(st: SurfaceTexture, w: Int, h: Int) {
        val mesh = mesh(context)
        val density = resources.displayMetrics.density
        gl.post { renderer = Renderer(st, mesh, density).also { it.resize(w, h) } }
        running = true
        start = 0L
        Choreographer.getInstance().postFrameCallback(this)
    }

    override fun onSurfaceTextureSizeChanged(st: SurfaceTexture, w: Int, h: Int) {
        gl.post { renderer?.resize(w, h) }
    }

    override fun onSurfaceTextureDestroyed(st: SurfaceTexture): Boolean {
        running = false
        Choreographer.getInstance().removeFrameCallback(this)
        gl.post { renderer?.release(); renderer = null; st.release() }
        return false
    }

    override fun onSurfaceTextureUpdated(st: SurfaceTexture) {}

    override fun onDetachedFromWindow() {
        super.onDetachedFromWindow()
        running = false
        Choreographer.getInstance().removeFrameCallback(this)
        thread.quitSafely()
    }

    // One render request per display frame, on the GL thread, while the view is on screen.
    override fun doFrame(frameTimeNanos: Long) {
        if (!running) return
        if (start == 0L) start = frameTimeNanos
        val t = (frameTimeNanos - start) / 1e9
        gl.post {
            val r = renderer ?: return@post
            if (r.draw(pose(t)) && !r.announced) {
                r.announced = true
                post { onFirstFrame?.invoke() }
            }
        }
        Choreographer.getInstance().postFrameCallback(this)
    }

    companion object {
        private val FROM = floatArrayOf(0f, -0.9f, 0.8f, -1.0f, 0.35f, 1.4f)
        private val TO = floatArrayOf(0f, 0.42f, 0.9f, -0.4f, 0.18f, 0.3f)
        private var cached: FloatBuffer? = null
        private var count = 0

        /** [x, y, scale, rotateY, rotateX, halfSeparation] at t seconds. */
        fun pose(t: Double): FloatArray {
            val k = min(1.0, t / 1.4)
            val e = if (k < .5) 4 * k * k * k else 1 - (-2 * k + 2).pow(3) / 2
            val p = FloatArray(6) { (FROM[it] + (TO[it] - FROM[it]) * e).toFloat() }
            p[3] += (sin(t * .62) * .09 * e).toFloat()
            p[4] += (sin(t * .41) * .03 * e).toFloat()
            p[1] += (sin(t * .8) * .03 * e).toFloat()
            return p
        }

        fun mesh(context: Context): Pair<FloatBuffer, Int> {
            cached?.let { return it to count }
            val bytes = context.assets.open("logo-half.mesh").use { it.readBytes() }
            val bb = ByteBuffer.wrap(bytes).order(ByteOrder.LITTLE_ENDIAN)
            count = bb.getInt(0)
            val direct = ByteBuffer.allocateDirect(bytes.size - 4).order(ByteOrder.nativeOrder())
            direct.put(bytes, 4, bytes.size - 4).flip()
            return direct.asFloatBuffer().also { cached = it } to count
        }
    }

    private class Renderer(st: SurfaceTexture, mesh: Pair<FloatBuffer, Int>, private val density: Float) {
        private val display: EGLDisplay = EGL14.eglGetDisplay(EGL14.EGL_DEFAULT_DISPLAY)
        private val context: EGLContext
        private val surface: EGLSurface
        private val program: Int
        private val shadow: Int
        private val vbo: Int
        private val count = mesh.second
        private var width = 1
        private var height = 1
        var announced = false

        init {
            val v = IntArray(2); EGL14.eglInitialize(display, v, 0, v, 1)
            val configs = arrayOfNulls<EGLConfig>(1); val n = IntArray(1)
            val attrs = intArrayOf(EGL14.EGL_RED_SIZE, 8, EGL14.EGL_GREEN_SIZE, 8, EGL14.EGL_BLUE_SIZE, 8, EGL14.EGL_ALPHA_SIZE, 8,
                EGL14.EGL_DEPTH_SIZE, 16, EGL14.EGL_SAMPLE_BUFFERS, 1, EGL14.EGL_SAMPLES, 4,
                EGL14.EGL_RENDERABLE_TYPE, 0x40 /* EGL_OPENGL_ES3_BIT */, EGL14.EGL_NONE)
            EGL14.eglChooseConfig(display, attrs, 0, configs, 0, 1, n, 0)
            context = EGL14.eglCreateContext(display, configs[0], EGL14.EGL_NO_CONTEXT, intArrayOf(EGL14.EGL_CONTEXT_CLIENT_VERSION, 3, EGL14.EGL_NONE), 0)
            surface = EGL14.eglCreateWindowSurface(display, configs[0], st, intArrayOf(EGL14.EGL_NONE), 0)
            EGL14.eglMakeCurrent(display, surface, surface, context)
            program = link(VS, FS)
            shadow = link(SHADOW_VS, SHADOW_FS)
            val ids = IntArray(1); GLES30.glGenBuffers(1, ids, 0); vbo = ids[0]
            GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, vbo)
            GLES30.glBufferData(GLES30.GL_ARRAY_BUFFER, count * 24, mesh.first.position(0), GLES30.GL_STATIC_DRAW)
            GLES30.glEnable(GLES30.GL_DEPTH_TEST)
            GLES30.glEnable(GLES30.GL_CULL_FACE)
        }

        fun resize(w: Int, h: Int) { width = w; height = h }

        fun draw(p: FloatArray): Boolean {
            GLES30.glViewport(0, 0, width, height)
            // The stage fill (sunken) and the soft floor shadow, drawn here so the view is opaque in every host.
            GLES30.glClearColor(0.9020f, 0.8902f, 0.8510f, 1f)
            GLES30.glClear(GLES30.GL_COLOR_BUFFER_BIT or GLES30.GL_DEPTH_BUFFER_BIT)
            GLES30.glDisable(GLES30.GL_DEPTH_TEST)
            GLES30.glEnable(GLES30.GL_BLEND)
            GLES30.glBlendFunc(GLES30.GL_SRC_ALPHA, GLES30.GL_ONE_MINUS_SRC_ALPHA)
            GLES30.glUseProgram(shadow)
            GLES30.glUniform4f(GLES30.glGetUniformLocation(shadow, "uEllipse"), width / 2f, 72f * density, 96f * density, 16f * density)
            GLES30.glUniform1f(GLES30.glGetUniformLocation(shadow, "uBlur"), 10f * density)
            GLES30.glDrawArrays(GLES30.GL_TRIANGLE_STRIP, 0, 4)
            GLES30.glDisable(GLES30.GL_BLEND)
            GLES30.glEnable(GLES30.GL_DEPTH_TEST)
            GLES30.glUseProgram(program)
            val proj = FloatArray(16); Matrix.perspectiveM(proj, 0, 26f, width / height.toFloat(), .1f, 100f)
            val view = FloatArray(16); Matrix.setLookAtM(view, 0, 0f, 0f, 16f, 0f, 0f, 0f, 0f, 1f, 0f)
            val vp = FloatArray(16); Matrix.multiplyMM(vp, 0, proj, 0, view, 0)
            // logo group: T(x, y, 0) * Rx * Ry * S, as three.js composes position, Euler XYZ rotation and scale
            val group = FloatArray(16); Matrix.setIdentityM(group, 0)
            Matrix.translateM(group, 0, p[0], p[1], 0f)
            Matrix.rotateM(group, 0, deg(p[4]), 1f, 0f, 0f)
            Matrix.rotateM(group, 0, deg(p[3]), 0f, 1f, 0f)
            Matrix.scaleM(group, 0, p[2], p[2], p[2])
            GLES30.glBindBuffer(GLES30.GL_ARRAY_BUFFER, vbo)
            GLES30.glEnableVertexAttribArray(0); GLES30.glVertexAttribPointer(0, 3, GLES30.GL_FLOAT, false, 24, 0)
            GLES30.glEnableVertexAttribArray(1); GLES30.glVertexAttribPointer(1, 3, GLES30.GL_FLOAT, false, 24, 12)
            half(vp, group, floatArrayOf(-p[5] * .35f, p[5] * .12f, p[5] * .3f), false, UPPER)
            half(vp, group, floatArrayOf(p[5] * .35f, -p[5] * .12f, -p[5] * .3f), true, LOWER)
            return EGL14.eglSwapBuffers(display, surface)
        }

        private fun half(vp: FloatArray, group: FloatArray, at: FloatArray, flipped: Boolean, m: FloatArray) {
            val model = FloatArray(16); Matrix.setIdentityM(model, 0)
            Matrix.translateM(model, 0, at[0], at[1], at[2])
            if (flipped) Matrix.rotateM(model, 0, 180f, 0f, 0f, 1f)
            val world = FloatArray(16); Matrix.multiplyMM(world, 0, group, 0, model, 0)
            val mvp = FloatArray(16); Matrix.multiplyMM(mvp, 0, vp, 0, world, 0)
            GLES30.glUniformMatrix4fv(GLES30.glGetUniformLocation(program, "uMvp"), 1, false, mvp, 0)
            GLES30.glUniformMatrix4fv(GLES30.glGetUniformLocation(program, "uModel"), 1, false, world, 0)
            GLES30.glUniform4fv(GLES30.glGetUniformLocation(program, "uMat"), 1, m, 0)
            GLES30.glUniform1f(GLES30.glGetUniformLocation(program, "uClear"), m[4])
            GLES30.glDrawArrays(GLES30.GL_TRIANGLES, 0, count)
        }

        fun release() {
            EGL14.eglMakeCurrent(display, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_SURFACE, EGL14.EGL_NO_CONTEXT)
            EGL14.eglDestroySurface(display, surface)
            EGL14.eglDestroyContext(display, context)
        }

        private fun deg(r: Float) = (r * 180 / PI).toFloat()

        private fun link(vs: String, fs: String): Int {
            fun shader(type: Int, src: String) = GLES30.glCreateShader(type).also { GLES30.glShaderSource(it, src); GLES30.glCompileShader(it) }
            return GLES30.glCreateProgram().also {
                GLES30.glAttachShader(it, shader(GLES30.GL_VERTEX_SHADER, vs))
                GLES30.glAttachShader(it, shader(GLES30.GL_FRAGMENT_SHADER, fs))
                GLES30.glLinkProgram(it)
            }
        }

        companion object {
            // linear-light base colour r, g, b, roughness, then clear coat strength
            private val UPPER = floatArrayOf(0f, 0.168f, 0.0782f, .28f, 1f)
            private val LOWER = floatArrayOf(0.2122f, 0.5209f, 0.3813f, .36f, .7f)
            private const val SHADOW_VS = """#version 300 es
void main(){ vec2 p = vec2(gl_VertexID & 1, gl_VertexID >> 1) * 2.0 - 1.0; gl_Position = vec4(p, 0.0, 1.0); }"""
            // An ellipse in text colour at 10 % opacity, its edge blurred; gl_FragCoord.y counts from the bottom.
            private const val SHADOW_FS = """#version 300 es
precision highp float; uniform vec4 uEllipse; uniform float uBlur; out vec4 o;
void main(){ vec2 d = (gl_FragCoord.xy - uEllipse.xy) / uEllipse.zw; float r = length(d);
  float edge = uBlur / uEllipse.w; float a = 0.1 * (1.0 - smoothstep(1.0 - edge, 1.0 + edge, r));
  o = vec4(0.0549, 0.0510, 0.0431, a); }"""
            private const val VS = """#version 300 es
layout(location=0) in vec3 aPos; layout(location=1) in vec3 aNormal;
uniform mat4 uMvp, uModel; out vec3 vN; out vec3 vW;
void main(){ vec4 w = uModel * vec4(aPos, 1.0); vW = w.xyz; vN = mat3(uModel) * aNormal; gl_Position = uMvp * vec4(aPos, 1.0); }"""
            // The design's three.js lights: hemisphere, key, fill and rim; GGX specular with a clear coat; ACES tone map.
            private const val FS = """#version 300 es
precision highp float; in vec3 vN; in vec3 vW; uniform vec4 uMat; uniform float uClear; out vec4 o;
const float PI = 3.14159265;
float D(float nh, float a){ float a2 = a*a*a*a; float d = nh*nh*(a2-1.0)+1.0; return a2/(PI*d*d); }
float V(float nl, float nv, float a){ float k = a*a/2.0; return 0.25/((nl*(1.0-k)+k)*(nv*(1.0-k)+k)); }
vec3 light(vec3 n, vec3 v, vec3 l, vec3 c, vec3 base, float r){
  float nl = max(dot(n,l),0.0); vec3 h = normalize(l+v); float nh = max(dot(n,h),0.0), nv = max(dot(n,v),1e-4), vh = max(dot(v,h),0.0);
  float f = 0.04 + 0.96*pow(1.0-vh,5.0);
  float spec = D(nh,r)*V(nl,nv,r)*f; float cc = D(nh,0.12)*V(nl,nv,0.12)*f*uClear;
  return c*nl*((base/PI + spec)*(1.0-f*uClear) + cc);
}
vec3 aces(vec3 x){ x *= 0.6; return clamp((x*(2.51*x+0.03))/(x*(2.43*x+0.59)+0.14),0.0,1.0); }
void main(){
  vec3 n = normalize(vN); if (!gl_FrontFacing) n = -n; vec3 v = normalize(vec3(0.0,0.0,16.0)-vW); vec3 base = uMat.rgb; float r = uMat.a;
  vec3 sky = vec3(1.0), ground = vec3(0.693,0.672,0.604);
  vec3 c = mix(ground, sky, 0.5*n.y+0.5)*1.2*base/PI*PI;
  c += light(n,v,normalize(vec3(-5.0,7.0,9.0)),vec3(2.2),base,r);
  c += light(n,v,normalize(vec3(6.0,2.0,6.0)),vec3(1.0,0.955,0.871)*0.8,base,r);
  c += light(n,v,normalize(vec3(4.0,-4.0,-6.0)),vec3(0.761,0.906,0.823),base,r);
  o = vec4(pow(aces(c), vec3(1.0/2.2)), 1.0);
}"""
        }
    }
}
