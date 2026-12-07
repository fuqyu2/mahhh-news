// The pour.
//
// Only the painting: a blank canvas leaning back slightly. She picks a can and presses. A rope of paint falls from her
// finger and lands on the canvas, and the paint runs downhill. At each moment exactly one colour sticks, and only where
// that moment's part of the portrait is. Everything else slides off the bottom edge. Seven moments build the picture.
//
// The paint is a thin-film flow: a layer of liquid with a thickness in every cell, moving the way paint does on a slope.
// Thick paint runs much faster than thin (speed rises with the square of its depth), a ridge builds at the leading edge
// until it breaks into fingers, it levels sideways under its own weight, it holds at a dry edge until it is deep enough
// to push on, and each can's pigment is carried in the flow, so two colours that meet streak and marble together.
//
// Grid: GW x GH cells on the canvas (row 0 is the top edge), then EX more rows below the bottom edge where it drips away.

(function (root) {
    'use strict';

    var GW = 180, GH = 270, EX = 54, GT = GH + EX;
    var H = 1.5;                                   // canvas height in canvas-widths
    var LEAN = 12 * Math.PI / 180;                 // kept from the first layout: the canvas plane's tilt in the world
    var CLOTH_LEN = EX / GW;
    var SPOUT = 0.3;                               // how high above the canvas her finger holds the paint
    var NEED = 0.09;                               // paint a cell has to take before it is fully painted
    var POUR = 3.4;                                // paint leaving her finger each frame
    var FOV = 36 * Math.PI / 180;

    // paint mixed from the portrait itself: its black, the throne's gold, the robe's crimson, the ermine's cream, her eyes
    var CANS = [[0.157, 0.123, 0.109], [0.667, 0.424, 0.147], [0.42, 0.079, 0.075], [0.869, 0.761, 0.648], [0.5, 0.49, 0.29]];
    var MOMENT_CAN = [0, 1, 2, 3, 0, 1, 4];        // background, throne, cushions and robe, ermine and chest, the cat, the crown, the eyes

    var U = [0, Math.cos(LEAN), Math.sin(LEAN)];   // up the canvas
    var N = [0, -Math.sin(LEAN), Math.cos(LEAN)];  // out of the canvas

    // ---------- small matrix kit (column major) ----------
    function perspective (fovy, aspect, near, far) {
        var f = 1 / Math.tan(fovy / 2), m = new Float32Array(16);
        m[0] = f / aspect; m[5] = f; m[10] = (far + near) / (near - far); m[11] = -1; m[14] = 2 * far * near / (near - far);
        return m;
    }
    function sub (a, b) { return [a[0] - b[0], a[1] - b[1], a[2] - b[2]]; }
    function cross (a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
    function dot (a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
    function norm (a) { var l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; }
    function mix3 (a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]; }
    function lookAt (eye, target, up) {
        var z = norm(sub(eye, target)), x = norm(cross(up, z)), y = cross(z, x), m = new Float32Array(16);
        m[0] = x[0]; m[4] = x[1]; m[8] = x[2]; m[12] = -dot(x, eye);
        m[1] = y[0]; m[5] = y[1]; m[9] = y[2]; m[13] = -dot(y, eye);
        m[2] = z[0]; m[6] = z[1]; m[10] = z[2]; m[14] = -dot(z, eye);
        m[15] = 1;
        return m;
    }
    function multiply (a, b) {
        var o = new Float32Array(16);
        for (var c = 0; c < 4; ++c) for (var r = 0; r < 4; ++r) o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
        return o;
    }
    function invert (m) {
        var inv = new Float32Array(16), i;
        inv[0] = m[5] * m[10] * m[15] - m[5] * m[11] * m[14] - m[9] * m[6] * m[15] + m[9] * m[7] * m[14] + m[13] * m[6] * m[11] - m[13] * m[7] * m[10];
        inv[4] = -m[4] * m[10] * m[15] + m[4] * m[11] * m[14] + m[8] * m[6] * m[15] - m[8] * m[7] * m[14] - m[12] * m[6] * m[11] + m[12] * m[7] * m[10];
        inv[8] = m[4] * m[9] * m[15] - m[4] * m[11] * m[13] - m[8] * m[5] * m[15] + m[8] * m[7] * m[13] + m[12] * m[5] * m[11] - m[12] * m[7] * m[9];
        inv[12] = -m[4] * m[9] * m[14] + m[4] * m[10] * m[13] + m[8] * m[5] * m[14] - m[8] * m[6] * m[13] - m[12] * m[5] * m[10] + m[12] * m[6] * m[9];
        inv[1] = -m[1] * m[10] * m[15] + m[1] * m[11] * m[14] + m[9] * m[2] * m[15] - m[9] * m[3] * m[14] - m[13] * m[2] * m[11] + m[13] * m[3] * m[10];
        inv[5] = m[0] * m[10] * m[15] - m[0] * m[11] * m[14] - m[8] * m[2] * m[15] + m[8] * m[3] * m[14] + m[12] * m[2] * m[11] - m[12] * m[3] * m[10];
        inv[9] = -m[0] * m[9] * m[15] + m[0] * m[11] * m[13] + m[8] * m[1] * m[15] - m[8] * m[3] * m[13] - m[12] * m[1] * m[11] + m[12] * m[3] * m[9];
        inv[13] = m[0] * m[9] * m[14] - m[0] * m[10] * m[13] - m[8] * m[1] * m[14] + m[8] * m[2] * m[13] + m[12] * m[1] * m[10] - m[12] * m[2] * m[9];
        inv[2] = m[1] * m[6] * m[15] - m[1] * m[7] * m[14] - m[5] * m[2] * m[15] + m[5] * m[3] * m[14] + m[13] * m[2] * m[7] - m[13] * m[3] * m[6];
        inv[6] = -m[0] * m[6] * m[15] + m[0] * m[7] * m[14] + m[4] * m[2] * m[15] - m[4] * m[3] * m[14] - m[12] * m[2] * m[7] + m[12] * m[3] * m[6];
        inv[10] = m[0] * m[5] * m[15] - m[0] * m[7] * m[13] - m[4] * m[1] * m[15] + m[4] * m[3] * m[13] + m[12] * m[1] * m[7] - m[12] * m[3] * m[5];
        inv[14] = -m[0] * m[5] * m[14] + m[0] * m[6] * m[13] + m[4] * m[1] * m[14] - m[4] * m[2] * m[13] - m[12] * m[1] * m[6] + m[12] * m[2] * m[5];
        inv[3] = -m[1] * m[6] * m[11] + m[1] * m[7] * m[10] + m[5] * m[2] * m[11] - m[5] * m[3] * m[10] - m[9] * m[2] * m[7] + m[9] * m[3] * m[6];
        inv[7] = m[0] * m[6] * m[11] - m[0] * m[7] * m[10] - m[4] * m[2] * m[11] + m[4] * m[3] * m[10] + m[8] * m[2] * m[7] - m[8] * m[3] * m[6];
        inv[11] = -m[0] * m[5] * m[11] + m[0] * m[7] * m[9] + m[4] * m[1] * m[11] - m[4] * m[3] * m[9] - m[8] * m[1] * m[7] + m[8] * m[3] * m[5];
        inv[15] = m[0] * m[5] * m[10] - m[0] * m[6] * m[9] - m[4] * m[1] * m[10] + m[4] * m[2] * m[9] + m[8] * m[1] * m[6] - m[8] * m[2] * m[5];
        var det = m[0] * inv[0] + m[1] * inv[4] + m[2] * inv[8] + m[3] * inv[12];
        det = 1 / det;
        for (i = 0; i < 16; ++i) inv[i] *= det;
        return inv;
    }
    function apply (m, p) {                        // returns [x, y, z, w] in clip space
        return [m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13],
                m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14], m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15]];
    }
    function ease (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }

    // ---------- shaders ----------
    var HEAD = ['#ifdef GL_FRAGMENT_PRECISION_HIGH', 'precision highp float;', '#else', 'precision mediump float;', '#endif'].join('\n') + '\n';

    var SCENE_VERT = [
        'precision highp float;',
        'attribute vec3 a_pos;',
        'attribute vec2 a_uv;',
        'uniform mat4 u_mvp;',
        'uniform vec2 u_shift;',
        'varying vec2 v_uv;',
        'varying vec3 v_world;',
        'void main () {',
        '    v_uv = a_uv; v_world = a_pos;',
        '    gl_Position = u_mvp * vec4(a_pos, 1.0);',
        '    gl_Position.xy += u_shift * gl_Position.w;',
        '}'
    ].join('\n');

    var SCENE_FRAG = HEAD + [
        'uniform mediump float u_kind;',           // 1 the strip under the bottom edge, 2 the canvas
        'uniform sampler2D u_image;',
        'uniform sampler2D u_surface;',            // r: how painted each cell is, g: how wet
        'uniform sampler2D u_paint;',              // rgb: colour of the paint running over a cell, a: how thick
        'uniform float u_fade;',                   // the floor fades away as the canvas stands up
        'uniform float u_rows;',                   // canvas rows over all rows
        'uniform vec2 u_texel;',
        'uniform float u_time;',
        'varying vec2 v_uv;',
        'varying vec3 v_world;',
        'float hash (vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
        'float noise (vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);',
        '    return mix(mix(hash(i), hash(i + vec2(1.0, 0.0)), f.x), mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), f.x), f.y); }',
        // smooth (cubic) reading of a grid texture, so liquid edges are round and not stepped
        'vec4 cubic (float v) { vec4 n = vec4(1.0, 2.0, 3.0, 4.0) - v; vec4 s = n * n * n; float x = s.x; float y = s.y - 4.0 * s.x; float z = s.z - 4.0 * s.y + 6.0 * s.x;',
        '    return vec4(x, y, z, 6.0 - x - y - z) / 6.0; }',
        'vec4 smoothRead (sampler2D tex, vec2 uv, vec2 size) {',
        '    vec2 st = uv * size - 0.5; vec2 f = fract(st); st -= f;',
        '    vec4 xc = cubic(f.x), yc = cubic(f.y);',
        '    vec4 c = st.xxyy + vec2(-0.5, 1.5).xyxy;',
        '    vec4 s = vec4(xc.xz + xc.yw, yc.xz + yc.yw);',
        '    vec4 o = (c + vec4(xc.yw, yc.yw) / s) / size.xxyy;',
        '    float sx = s.x / (s.x + s.y), sy = s.z / (s.z + s.w);',
        '    return mix(mix(texture2D(tex, o.yw), texture2D(tex, o.xw), sx), mix(texture2D(tex, o.yz), texture2D(tex, o.xz), sx), sy);',
        '}',
        // wet paint lying at uv of the paint grid, over whatever is underneath
        'vec4 wetPaint (vec2 uv, vec3 under) {',
        '    vec2 size = 1.0 / u_texel;',
        '    vec4 p = smoothRead(u_paint, uv, size);',
        '    float t = p.a;',
        '    float body = smoothstep(0.05, 0.2, t);',
        '    if (body <= 0.0) return vec4(under, 0.0);',
        '    float tx = smoothRead(u_paint, uv + vec2(u_texel.x, 0.0), size).a - t;',
        '    float ty = smoothRead(u_paint, uv + vec2(0.0, u_texel.y), size).a - t;',
        '    vec3 n = normalize(vec3(-tx * 3.2, -ty * 3.2, 1.0));',                     // the slope of the liquid surface
        '    vec3 light = normalize(vec3(-0.5, -0.55, 0.62));',
        '    vec3 pigment = p.rgb / max(t, 0.001);',
        '    float streak = 0.9 + 0.2 * noise(vec2(uv.x * 110.0, uv.y * 9.0));',        // the lighter and darker tones in the can
        '    float lit = 0.62 + 0.5 * max(dot(n, light), 0.0);',
        '    vec3 c = pigment * streak * lit * (1.0 - 0.18 * t);',                       // deeper paint is richer and a little darker
        '    float spec = pow(max(dot(n, normalize(light + vec3(0.0, 0.0, 1.0))), 0.0), 38.0);',
        '    float rim = (1.0 - n.z) * 0.35;',                                           // the bright bead along an edge
        '    c += spec * 0.75 + rim * 0.5;',
        '    c = mix(under, c, 0.82 + 0.18 * smoothstep(0.2, 0.6, t));',                 // thin paint lets a little of what is under it through
        '    return vec4(mix(under, c, body), body);',
        '}',
        'void main () {',
        '    vec3 c;',
        '    float alpha = 1.0;',
        '    if (u_kind < 1.5) {',                 // under the bottom edge: nothing but the paint dripping away
        '        vec4 d = wetPaint(vec2(v_uv.x, u_rows + v_uv.y * (1.0 - u_rows)), vec3(0.0));',
        '        c = d.rgb; alpha = d.a * u_fade;',
        '        gl_FragColor = vec4(c * alpha, alpha);',
        '        return;',
        '    } else if (u_kind < 2.5) {',          // the canvas
        '        vec2 px = v_uv * vec2(600.0, 900.0);',
        '        float weave = sin(px.x * 3.1) * sin(px.y * 3.1) * 0.025 + (hash(floor(px)) - 0.5) * 0.035;',
        '        vec3 linen = vec3(0.91, 0.87, 0.77) * (1.0 + weave);',
        '        vec4 s = smoothRead(u_surface, v_uv, vec2(1.0 / u_texel.x, u_rows / u_texel.y));',
        '        float painted = smoothstep(0.25, 0.75, s.r);',
        '        vec3 picture = texture2D(u_image, v_uv).rgb;',
        '        float sheen = s.g * (0.03 + 0.2 * pow(noise(v_uv * vec2(160.0, 240.0) + u_time * 0.4), 3.0));',   // fresh paint glistens, then dries
        '        c = mix(linen, picture + sheen, painted);',
        '        c = wetPaint(vec2(v_uv.x, v_uv.y * u_rows), c).rgb;',
        '        float border = min(min(v_uv.x, 1.0 - v_uv.x), min(v_uv.y, 1.0 - v_uv.y) * 1.5);',
        '        c *= 0.9 + 0.1 * smoothstep(0.0, 0.012, border);',
        '    }',
        '    gl_FragColor = vec4(c * alpha, alpha);',
        '}'
    ].join('\n');

    // small things with a place in the world: flying droplets, spots on the floor, paw prints
    var SPRITE_VERT = [
        'precision highp float;',
        'attribute vec3 a_pos;',
        'attribute vec4 a_color;',
        'attribute vec3 a_misc;',                  // size in canvas-widths, turn, kind (0 round, 1 paw)
        'uniform mat4 u_mvp;',
        'uniform vec2 u_shift;',
        'uniform float u_scale;',                  // device pixels per unit at distance 1
        'varying vec4 v_color;',
        'varying vec2 v_misc;',
        'void main () {',
        '    gl_Position = u_mvp * vec4(a_pos, 1.0);',
        '    gl_Position.xy += u_shift * gl_Position.w;',
        '    gl_PointSize = max(1.5, a_misc.x * u_scale / gl_Position.w);',
        '    v_color = a_color; v_misc = a_misc.yz;',
        '}'
    ].join('\n');
    var SPRITE_FRAG = HEAD + [
        'varying vec4 v_color;',
        'varying vec2 v_misc;',
        'void main () {',
        '    vec2 q = gl_PointCoord * 2.0 - 1.0;',
        '    float a;',
        '    if (v_misc.y < 0.5) {',
        '        a = 1.0 - smoothstep(0.7, 1.0, length(q));',
        '    } else {',                            // a paw print: one big pad and four toes
        '        float cs = cos(v_misc.x), sn = sin(v_misc.x);',
        '        q = vec2(q.x * cs - q.y * sn, q.x * sn + q.y * cs);',
        '        float pad = 1.0 - smoothstep(0.32, 0.42, length((q - vec2(0.0, 0.3)) * vec2(1.0, 1.25)));',
        '        float toes = 2.0 - smoothstep(0.13, 0.2, length(q - vec2(-0.5, -0.12))) - smoothstep(0.13, 0.2, length(q - vec2(-0.18, -0.5)));',
        '        toes += 2.0 - smoothstep(0.13, 0.2, length(q - vec2(0.18, -0.5))) - smoothstep(0.13, 0.2, length(q - vec2(0.5, -0.12)));',
        '        a = min(1.0, pad + toes);',
        '    }',
        '    a *= v_color.a;',
        '    if (a <= 0.003) discard;',
        '    gl_FragColor = vec4(v_color.rgb * a, a);',
        '}'
    ].join('\n');

    // the rope of paint falling from her finger, drawn straight onto the screen
    var ROPE_VERT = [
        'precision highp float;',
        'attribute vec2 a_css;',
        'attribute vec2 a_side;',                  // -1..1 across the rope, 0..1 along it
        'uniform vec2 u_view;',
        'varying vec2 v_side;',
        'void main () {',
        '    v_side = a_side;',
        '    gl_Position = vec4(a_css.x / u_view.x * 2.0 - 1.0, 1.0 - a_css.y / u_view.y * 2.0, 0.0, 1.0);',
        '}'
    ].join('\n');
    var ROPE_FRAG = HEAD + [
        'uniform vec4 u_color;',                   // a is 0 for the shadow
        'varying vec2 v_side;',
        'void main () {',
        '    float across = abs(v_side.x);',
        '    float a = 1.0 - smoothstep(0.75, 1.0, across);',
        '    vec3 c = u_color.rgb * (0.78 + 0.3 * (1.0 - across * across)) + 0.45 * (1.0 - smoothstep(0.0, 0.35, abs(v_side.x + 0.4))) * u_color.a;',
        '    a *= mix(0.28, 1.0, u_color.a);',
        '    gl_FragColor = vec4(c * a * u_color.a + vec3(0.0), a);',
        '}'
    ].join('\n');

    function compile (gl, type, source) {
        var shader = gl.createShader(type);
        gl.shaderSource(shader, source);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error('shader: ' + gl.getShaderInfoLog(shader));
        return shader;
    }
    function program (gl, vert, frag, attributes) {
        var p = gl.createProgram();
        gl.attachShader(p, compile(gl, gl.VERTEX_SHADER, vert));
        gl.attachShader(p, compile(gl, gl.FRAGMENT_SHADER, frag));
        attributes.forEach(function (name, i) { gl.bindAttribLocation(p, i, name); });
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('program: ' + gl.getProgramInfoLog(p));
        var uniforms = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
        for (var i = 0; i < n; ++i) { var info = gl.getActiveUniform(p, i); uniforms[info.name] = gl.getUniformLocation(p, info.name); }
        return { program: p, u: uniforms };
    }
    function rand (a, b) { return a + Math.random() * (b - a); }

    // gl: a WebGL context. image: { width, height, data } the finished portrait. moments: { width: GW, height: GH, data } one byte per cell, 0..6.
    function Pour (gl, image, moments) {
        this.gl = gl;
        this.image = image;
        this.view = { width: 100, height: 100, dpr: 1 };
        this.finalRect = { left: 10, top: 10, width: 80 };   // where the canvas ends up when it stands (css pixels)
        this.bottomRoom = 0.2;                     // share of the screen kept clear at the bottom for the cans
        this.time = 0;
        this.phase = 'pouring';                    // pouring, filling, standing, done, laying, draining
        this.moment = 0;
        this.stand = 0;                            // 0 lying on the floor, 1 standing upright facing her
        this.onMoment = null; this.onDone = null; this.onReset = null;

        var n = GW * GT, i;
        this.h = []; for (i = 0; i < CANS.length; ++i) this.h.push(new Float32Array(n));
        this.active = [false, false, false, false, false];
        this.ht = new Float32Array(n);             // total depth of paint in each cell (the cans' pigments added up)
        this.reveal = new Float32Array(GW * GH);
        this.wet = new Float32Array(GW * GH);
        this.momentOf = new Uint8Array(GW * GH);
        for (i = 0; i < GW * GH; ++i) this.momentOf[i] = moments.data[i];
        this.momentCells = [0, 0, 0, 0, 0, 0, 0];
        for (i = 0; i < GW * GH; ++i) this.momentCells[this.momentOf[i]] += 1;
        this.doneCells = 0;
        this.chan = new Float32Array(n);           // some paths down the canvas run a little easier than others, so the paint fingers
        var col = 1; for (var x = 0; x < GW; ++x) { col = Math.max(0.8, Math.min(1.2, col + rand(-0.08, 0.08))); var ph = rand(0, 6.28); for (var y = 0; y < GT; ++y) this.chan[y * GW + x] = col + 0.07 * Math.sin(y * 0.09 + ph) + rand(-0.03, 0.03); }
        this.surfacePixels = new Uint8Array(GW * GH * 4);
        this.paintPixels = new Uint8Array(n * 4);
        this.sprites = [];                         // { p: [x,y,z], v: [x,y,z] or null, color, size, turn, kind, born, life }
        this.landing = null; this.spout = null; this.coil = 0; this.pouring = -1; this.fingerCss = null;
        this.flip = false; this.frameCount = 0;
        this.pawsDone = false;

        this.setup();
    }
    Pour.CANS = CANS; Pour.MOMENT_CAN = MOMENT_CAN; Pour.GW = GW; Pour.GH = GH;

    Pour.prototype.setup = function () {
        var gl = this.gl;
        this.scene = program(gl, SCENE_VERT, SCENE_FRAG, ['a_pos', 'a_uv']);
        this.spriteProgram = program(gl, SPRITE_VERT, SPRITE_FRAG, ['a_pos', 'a_color', 'a_misc']);
        this.rope = program(gl, ROPE_VERT, ROPE_FRAG, ['a_css', 'a_side']);

        function quad (a, b, c, d) {               // four corners with uv 00, 10, 01, 11
            return new Float32Array([a[0], a[1], a[2], 0, 0, b[0], b[1], b[2], 1, 0, c[0], c[1], c[2], 0, 1, d[0], d[1], d[2], 1, 1]);
        }
        var top = [0, H * U[1], H * U[2]];
        var meshes = this.meshes = {};
        function mesh (data) { var b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW); return b; }
        meshes.canvas = mesh(quad([-0.5, top[1], top[2]], [0.5, top[1], top[2]], [-0.5, 0, 0], [0.5, 0, 0]));
        meshes.drips = mesh(quad([-0.5, 0, 0], [0.5, 0, 0], [-0.5, -CLOTH_LEN * U[1], -CLOTH_LEN * U[2]], [0.5, -CLOTH_LEN * U[1], -CLOTH_LEN * U[2]]));

        this.spriteBuffer = gl.createBuffer();
        this.ropeBuffer = gl.createBuffer();

        var self = this;
        function texture (w, h, data) {
            var t = gl.createTexture();
            gl.bindTexture(gl.TEXTURE_2D, t);
            gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
            gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, data);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
            return t;
        }
        this.imageTexture = texture(this.image.width, this.image.height, new Uint8Array(this.image.data.buffer, this.image.data.byteOffset, this.image.data.length));
        this.surfaceTexture = texture(GW, GH, this.surfacePixels);
        this.paintTexture = texture(GW, GT, this.paintPixels);
        this.surfaceDirty = true; this.paintDirty = true;
    };

    // ---------- the camera ----------
    // Lying: looking down at the canvas on the floor from her end. Standing: square on to the canvas, filling the frame.
    Pour.prototype.camera = function () {
        var V = this.view, aspect = V.width / V.height;
        var proj = perspective(FOV, aspect, 0.1, 40);
        var centre = [0, 0.75 * U[1], 0.75 * U[2]];
        var tilt = 24 * Math.PI / 180;
        var dirP = norm([N[0] * Math.cos(tilt) - U[0] * Math.sin(tilt), N[1] * Math.cos(tilt) - U[1] * Math.sin(tilt), N[2] * Math.cos(tilt) - U[2] * Math.sin(tilt)]);
        var targetP = centre;
        if (this.fitFor !== V.width + 'x' + V.height + 'x' + this.bottomRoom) {
            // how far back does she have to be to see the whole canvas, with room under it for the cans?
            var lo = 1, hi = 12, self = this;
            for (var k = 0; k < 24; ++k) {
                var mid = (lo + hi) / 2, m = multiply(proj, lookAt([targetP[0] + dirP[0] * mid, targetP[1] + dirP[1] * mid, targetP[2] + dirP[2] * mid], targetP, U));
                var pts = [[-0.5, H * U[1], H * U[2]], [0.5, H * U[1], H * U[2]], [-0.5, 0, 0], [0.5, 0, 0]], minY = 9, maxY = -9, maxX = 0;
                for (var i = 0; i < pts.length; ++i) {
                    var c = apply(m, pts[i]), nx = c[0] / c[3], ny = c[1] / c[3];
                    minY = Math.min(minY, ny); maxY = Math.max(maxY, ny); maxX = Math.max(maxX, Math.abs(nx));
                }
                var lowest = -1 + 2 * self.bottomRoom + 0.07, highest = 0.9;          // the paint needs a little room to drip under the bottom edge
                var fits = maxX <= 0.92 && (maxY - minY) <= (highest - lowest);
                if (fits) self.shiftP = [0, lowest - minY];
                if (fits) hi = mid; else lo = mid;
            }
            this.distP = hi;
            this.fitFor = V.width + 'x' + V.height + 'x' + this.bottomRoom;
        }
        var eyeP = [targetP[0] + dirP[0] * this.distP, targetP[1] + dirP[1] * this.distP, targetP[2] + dirP[2] * this.distP];

        var R = this.finalRect;
        var distF = H * V.height / (2 * Math.tan(FOV / 2) * (R.width * H));
        var eyeF = [centre[0] + N[0] * distF, centre[1] + N[1] * distF, centre[2] + N[2] * distF];
        var shiftF = [((R.left + R.width / 2) / V.width) * 2 - 1, 1 - ((R.top + R.width * H / 2) / V.height) * 2];

        var s = ease(this.stand);
        var eye = mix3(eyeP, eyeF, s), target = mix3(targetP, centre, s);
        var sp = this.shiftP || [0, 0];
        this.shift = [sp[0] + (shiftF[0] - sp[0]) * s, sp[1] + (shiftF[1] - sp[1]) * s];
        this.mvp = multiply(proj, lookAt(eye, target, U));
        this.inverse = invert(this.mvp);
        this.spriteScale = V.height * V.dpr / (2 * Math.tan(FOV / 2));
    };
    Pour.prototype.project = function (p) {        // world to css pixels
        var c = apply(this.mvp, p);
        return { x: (c[0] / c[3] + this.shift[0] + 1) / 2 * this.view.width, y: (1 - (c[1] / c[3] + this.shift[1])) / 2 * this.view.height };
    };
    // her finger is the lip of the can, held in the air above the canvas
    Pour.prototype.spoutAt = function (cssX, cssY) {
        var nx = cssX / this.view.width * 2 - 1 - this.shift[0], ny = 1 - cssY / this.view.height * 2 - this.shift[1];
        var a = apply(this.inverse, [nx, ny, -1]), b = apply(this.inverse, [nx, ny, 1]);
        var p0 = [a[0] / a[3], a[1] / a[3], a[2] / a[3]], p1 = [b[0] / b[3], b[1] / b[3], b[2] / b[3]], dir = sub(p1, p0);
        var denom = dot(dir, N);
        if (Math.abs(denom) < 1e-5) return null;
        var t = (SPOUT - dot(p0, N)) / denom;
        return [p0[0] + dir[0] * t, p0[1] + dir[1] * t, p0[2] + dir[2] * t];
    };
    // where paint let go at s comes down: on the canvas, or past its bottom edge on the cloth and floor
    Pour.prototype.fall = function (s) {
        var t = dot(s, N) / N[2];
        return [s[0], s[1], s[2] - t];
    };
    Pour.prototype.cellAt = function (p) {         // a point on the canvas plane to grid column and row (may be outside)
        return { x: (p[0] + 0.5) * GW, y: (1 - dot(p, U) / H) * GH };
    };
    Pour.prototype.worldAt = function (gx, gy) {   // and back
        var along = (1 - gy / GH) * H;
        return [gx / GW - 0.5, along * U[1], along * U[2]];
    };

    // ---------- every frame ----------
    // finger: { x, y } css pixels while she is pressing, else null. can: which can is tipped (-1 none).
    Pour.prototype.step = function (time, finger, can) {
        var dt = Math.min(0.05, Math.max(0, time - this.time));
        this.time = time; this.frameCount += 1;
        this.camera();

        var pouring = this.phase === 'pouring' || this.phase === 'filling';
        this.pouring = -1; this.fingerCss = null;
        if (finger && can >= 0 && pouring) {
            var s = this.spoutAt(finger.x, finger.y);
            if (s) {
                var target = this.fall(s);
                if (!this.landing) this.landing = target.slice();
                var moved = Math.hypot(target[0] - this.landing[0], target[1] - this.landing[1], target[2] - this.landing[2]);
                // the bottom of the rope lags behind her hand, so it swings
                this.landing = mix3(this.landing, target, 0.22);
                // thick paint coils where it lands when she holds still, and lays loops when she moves
                this.coil += dt * (moved < 0.004 ? 13 : 9);
                var r = moved < 0.004 ? 0.011 : 0.017;
                var land = [this.landing[0] + Math.cos(this.coil) * r, this.landing[1] + Math.sin(this.coil) * r * U[1], this.landing[2] + Math.sin(this.coil) * r * U[2]];
                this.spout = s; this.pouring = can; this.fingerCss = { x: finger.x, y: finger.y }; this.landNow = land;
                this.held = (this.held || 0) + dt;
                this.deposit(can, land, Math.min(1.6, 0.55 + this.held * 0.9));      // the longer she holds, the fuller the pour
                if (Math.random() < 0.16) this.splash(can, land);
            }
        } else {
            this.landing = null; this.held = 0;
        }

        this.flow(); this.flow(); this.flow();
        this.dry(dt);
        this.fly(dt);

        if (this.phase === 'pouring' && this.frameCount % 5 === 0) this.check();
        if (this.phase === 'filling') this.fill(dt);
        if (this.phase === 'standing') {
            this.stand = Math.min(1, this.stand + dt / 2.4);
            if (this.stand >= 1) { this.phase = 'done'; if (this.onDone) this.onDone(); }
        }
        if (this.phase === 'laying') {
            this.stand = Math.max(0, this.stand - dt / 1.6);
            if (this.stand <= 0) this.drain();
        }
        if (this.phase === 'draining' && time > this.drainEnds) {
            this.phase = 'pouring';
            if (this.onMoment) this.onMoment(0, []);
        }
        if (this.phase === 'pouring' && !this.pawsDone && this.moment === 4) this.paws();
    };

    Pour.prototype.deposit = function (can, world, amount) {
        var c = this.cellAt(world), h = this.h[can], ht = this.ht, R = 3.1;
        for (var y = Math.floor(c.y - R); y <= Math.ceil(c.y + R); ++y) {
            if (y < 0 || y >= GT) continue;
            for (var x = Math.floor(c.x - R); x <= Math.ceil(c.x + R); ++x) {
                if (x < 0 || x >= GW) continue;
                var d = Math.hypot(x + 0.5 - c.x, y + 0.5 - c.y) / R;
                if (d < 1) { var add = POUR * amount * (1 - d) * (1 - d) * 0.15; h[y * GW + x] += add; ht[y * GW + x] += add; }
            }
        }
        this.active[can] = true;
    };

    // One step of the thin film. Cells are visited from the bottom row up, so paint moves at most one cell a step.
    Pour.prototype.flow = function () {
        var cans = [], c;
        for (c = 0; c < CANS.length; ++c) if (this.active[c]) cans.push(this.h[c]);
        if (cans.length === 0) return;
        this.flip = !this.flip;
        var ht = this.ht, chan = this.chan, reveal = this.reveal, momentOf = this.momentOf, moment = this.moment;
        var sticking = this.phase === 'pouring' || this.phase === 'filling', qr = this.h[MOMENT_CAN[moment]], any = false, n = cans.length, k, q, part;

        for (var y = GT - 1; y >= 0; --y) {
            var onCanvas = y < GH, lip = y === GH - 1;
            for (var s = 0; s < GW; ++s) {
                var x = this.flip ? s : GW - 1 - s, i = y * GW + x, v = ht[i];
                if (v <= 0) continue;
                if (v < 0.006) { for (k = 0; k < n; ++k) cans[k][i] = 0; ht[i] = 0; continue; }      // the last trace dries off
                any = true;
                var below = i + GW;

                if (!onCanvas) {                   // past the bottom edge: it falls away, faster and faster
                    var gone = v * 0.9;
                    for (k = 0; k < n; ++k) { q = cans[k][i]; if (q <= 0) continue; part = q * 0.9; cans[k][i] = q - part; if (y < GT - 1) cans[k][below] += part; }
                    ht[i] = v - gone; if (y < GT - 1) ht[below] += gone;
                    continue;
                }

                // this moment's paint, on this moment's part of the picture, soaks into the canvas and stays
                var mine = sticking && momentOf[i] === moment;
                if (mine && qr[i] > 0 && reveal[i] < 1) {
                    var take = Math.min(qr[i], (1 - reveal[i]) * NEED), before = reveal[i];
                    reveal[i] = Math.min(1, before + take / NEED);
                    if (before < 0.8 && reveal[i] >= 0.8) this.doneCells += 1;
                    this.wet[i] = 1; this.surfaceDirty = true;
                    qr[i] -= take; v -= take; ht[i] = v;
                    if (v < 0.006) continue;
                }
                var wets = mine && qr[i] > 0.5 * v;    // where it belongs it moves as a clinging film; anywhere else it will not wet the surface and slides

                // a dry edge holds the paint back until there is enough depth behind it; rougher canvas holds it longer
                var ch = chan[i], hold = (lip ? 0.2 : (wets ? 0.03 : 0.075)) * (2 - ch), out = 0;
                if (ht[below] > 0.012 || v > hold) {
                    // speed rises with the square of the depth: the heart of how a film of paint runs
                    var speed = wets ? Math.min(0.5, 0.045 + 1.7 * v * v) : Math.min(0.8, 0.26 + 2.4 * v * v);
                    out = v * speed * ch;
                } else if (!wets) {
                    out = v * 0.03;                // a bead that is too small to run still creeps, so nothing is left behind
                }

                // it levels sideways under its own weight
                var left = 0, rightward = 0, d, give = (wets ? 0.2 : 0.06) * Math.min(1, v * 4);
                if (x > 0) { d = v - ht[i - 1]; if (d > 0.012 && (ht[i - 1] > 0.012 || v > hold * 1.4)) left = d * give; }
                if (x < GW - 1) { d = v - ht[i + 1]; if (d > 0.012 && (ht[i + 1] > 0.012 || v > hold * 1.4)) rightward = d * give; }

                var total = out + left + rightward;
                if (total <= 0) continue;
                if (total > v * 0.9) { var scale = v * 0.9 / total; out *= scale; left *= scale; rightward *= scale; total = v * 0.9; }

                // every pigment in the cell is carried along in proportion
                for (k = 0; k < n; ++k) {
                    q = cans[k][i]; if (q <= 0) continue;
                    var share = q / v;
                    cans[k][i] = q - share * total;
                    cans[k][below] += share * out;
                    if (left > 0) cans[k][i - 1] += share * left;
                    if (rightward > 0) cans[k][i + 1] += share * rightward;
                }
                ht[i] = v - total; ht[below] += out;
                if (left > 0) ht[i - 1] += left;
                if (rightward > 0) ht[i + 1] += rightward;
            }
        }
        if (!any) { for (c = 0; c < CANS.length; ++c) { if (this.active[c]) { this.h[c].fill(0); this.active[c] = false; } } this.ht.fill(0); }
        this.paintDirty = true;
    };

    Pour.prototype.dry = function (dt) {
        var wet = this.wet, k = Math.exp(-dt / 5), changed = false;
        if (this.frameCount % 3 !== 0) return;
        k = k * k * k;
        for (var i = 0; i < wet.length; ++i) { if (wet[i] > 0.004) { wet[i] *= k; changed = true; } else if (wet[i] > 0) { wet[i] = 0; changed = true; } }
        if (changed) this.surfaceDirty = true;
    };

    // has she covered enough of this moment's part? then the last gaps fill by themselves and the next can starts rocking
    Pour.prototype.check = function () {
        if (this.doneCells >= this.momentCells[this.moment] * 0.8) this.phase = 'filling';
    };
    Pour.prototype.fill = function (dt) {
        var left = 0, m = this.moment;
        for (var i = 0; i < GW * GH; ++i) {
            if (this.momentOf[i] !== m || this.reveal[i] >= 1) continue;
            this.reveal[i] = Math.min(1, this.reveal[i] + dt * 1.6);
            this.wet[i] = 1;
            if (this.reveal[i] < 1) left += 1;
        }
        this.surfaceDirty = true;
        if (left > 0) return;
        var emptied = [], next = m + 1;
        for (var c = 0; c < CANS.length; ++c) { if (MOMENT_CAN.lastIndexOf(c) === m) emptied.push(c); }
        this.moment = next; this.doneCells = 0;
        if (next >= MOMENT_CAN.length) {
            this.moment = MOMENT_CAN.length - 1;
            this.phase = 'standing';
            if (this.onMoment) this.onMoment(-1, emptied);
        } else {
            this.phase = 'pouring';
            if (this.onMoment) this.onMoment(next, emptied);
        }
    };

    // droplets thrown up where the rope lands; some of them clear the canvas and spot the floor and cloth
    Pour.prototype.splash = function (can, world) {
        var a = rand(0, Math.PI * 2), sp = rand(0.25, 0.9);
        this.sprites.push({ p: [world[0], world[1], world[2] + 0.01], v: [Math.cos(a) * sp, Math.sin(a) * sp - 0.25, rand(0.5, 1.3)], color: CANS[can], size: rand(0.006, 0.013), turn: 0, kind: 0, born: this.time, life: 60, alpha: 1 });
    };
    Pour.prototype.fly = function (dt) {
        var list = this.sprites, keep = [];
        for (var i = 0; i < list.length; ++i) {
            var s = list[i];
            if (s.v) {
                s.v[2] -= 5.5 * dt;
                s.p[0] += s.v[0] * dt; s.p[1] += s.v[1] * dt; s.p[2] += s.v[2] * dt;
                if (dot(s.p, N) <= 0) continue;                                       // back into the paint, or gone past the edge
            } else if (s.life < 1e8) {
                var age = this.time - s.born;
                if (age > s.life) continue;
                s.alpha = age < 0 ? 0 : s.peak * Math.min(1, age / 0.15) * Math.min(1, (s.life - age) / 1.5);
            }
            keep.push(s);
        }
        if (keep.length > 260) keep.splice(0, keep.length - 260);
        this.sprites = keep;
    };

    // Mitzy walks across the wet paint and off onto the floor
    Pour.prototype.paws = function () {
        this.pawsDone = true;
        var steps = 15;
        for (var k = 0; k < steps; ++k) {
            var t = k / (steps - 1);
            var gx = GW * (0.14 + 0.72 * t) + (k % 2 ? 4.5 : -4.5), gy = GH * (0.5 + 0.47 * t), w = this.worldAt(gx, gy);
            if (gy > GH) continue;
            this.sprites.push({ p: [w[0] + N[0] * 0.003, w[1] + N[1] * 0.003, w[2] + N[2] * 0.003], v: null, color: CANS[3], size: 0.036, turn: -0.72 + (k % 2 ? 0.2 : -0.2), kind: 1,
                                born: this.time + k * 0.26, life: 8, peak: 0.85, alpha: 0 });
        }
    };

    // start again: the canvas has been laid back on the floor, and the whole painting runs off onto the cloth
    Pour.prototype.restart = function () {
        if (this.phase !== 'done') { this.reset(); return; }
        this.phase = 'laying';
        if (this.onReset) this.onReset();
    };
    Pour.prototype.drain = function () {
        for (var i = 0; i < GW * GH; ++i) {
            if (this.reveal[i] > 0.3) { var can = MOMENT_CAN[this.momentOf[i]]; this.h[can][i] += 0.3; this.ht[i] += 0.3; this.active[can] = true; }
            this.reveal[i] = 0; this.wet[i] = 0;
        }
        this.surfaceDirty = true; this.paintDirty = true;
        this.moment = 0; this.doneCells = 0; this.pawsDone = false;
        this.sprites = this.sprites.filter(function (s) { return s.kind === 0; });
        this.phase = 'draining';
        this.drainEnds = this.time + 3.2;
    };
    Pour.prototype.reset = function () {
        var i;
        for (i = 0; i < this.reveal.length; ++i) { this.reveal[i] = 0; this.wet[i] = 0; }
        for (i = 0; i < CANS.length; ++i) { this.h[i].fill(0); this.active[i] = false; }
        this.ht.fill(0);
        this.moment = 0; this.doneCells = 0; this.pawsDone = false; this.stand = 0; this.phase = 'pouring';
        this.sprites = this.sprites.filter(function (s) { return s.kind === 0; });
        this.surfaceDirty = true; this.paintDirty = true;
        if (this.onMoment) this.onMoment(0, []);
    };

    // ---------- draw ----------
    Pour.prototype.upload = function () {
        var gl = this.gl, i, n;
        if (this.surfaceDirty) {
            var sp = this.surfacePixels;
            for (i = 0, n = GW * GH; i < n; ++i) { sp[i * 4] = this.reveal[i] * 255; sp[i * 4 + 1] = this.wet[i] * 255; sp[i * 4 + 3] = 255; }
            gl.bindTexture(gl.TEXTURE_2D, this.surfaceTexture);
            gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, GH, gl.RGBA, gl.UNSIGNED_BYTE, sp);
            this.surfaceDirty = false;
        }
        if (this.paintDirty) {
            var pp = this.paintPixels;
            for (i = 0, n = GW * GT; i < n; ++i) {
                var total = 0, r = 0, g = 0, b = 0;
                for (var c = 0; c < CANS.length; ++c) { var v = this.h[c][i]; if (v > 0) { total += v; r += v * CANS[c][0]; g += v * CANS[c][1]; b += v * CANS[c][2]; } }
                var t = 1 - Math.exp(-total * 4);
                // stored already multiplied by thickness, so the smoothing between cells keeps the colour true at the edges
                if (total > 0) { pp[i * 4] = r / total * t * 255; pp[i * 4 + 1] = g / total * t * 255; pp[i * 4 + 2] = b / total * t * 255; pp[i * 4 + 3] = t * 255; }
                else { pp[i * 4] = 0; pp[i * 4 + 1] = 0; pp[i * 4 + 2] = 0; pp[i * 4 + 3] = 0; }
            }
            gl.bindTexture(gl.TEXTURE_2D, this.paintTexture);
            gl.texSubImage2D(gl.TEXTURE_2D, 0, 0, 0, GW, GT, gl.RGBA, gl.UNSIGNED_BYTE, pp);
            this.paintDirty = false;
        }
    };

    Pour.prototype.draw = function () {
        var gl = this.gl, V = this.view, self = this;
        if (!this.mvp) this.camera();
        this.upload();
        gl.viewport(0, 0, Math.round(V.width * V.dpr), Math.round(V.height * V.dpr));
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);

        var S = this.scene, fade = 1 - ease(Math.min(1, this.stand * 1.25));
        gl.useProgram(S.program);
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, this.imageTexture);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.surfaceTexture);
        gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.paintTexture);
        gl.uniform1i(S.u.u_image, 0); gl.uniform1i(S.u.u_surface, 1); gl.uniform1i(S.u.u_paint, 2);
        gl.uniformMatrix4fv(S.u.u_mvp, false, this.mvp);
        gl.uniform2f(S.u.u_shift, this.shift[0], this.shift[1]);
        gl.uniform1f(S.u.u_fade, fade);
        gl.uniform1f(S.u.u_rows, GH / GT);
        gl.uniform2f(S.u.u_texel, 1 / GW, 1 / GT);
        gl.uniform1f(S.u.u_time, this.time % 1000);
        function mesh (buffer, kind) {
            gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
            gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 20, 0);
            gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 20, 12);
            gl.disableVertexAttribArray(2);
            gl.uniform1f(S.u.u_kind, kind);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }
        mesh(this.meshes.canvas, 2);
        if (fade > 0) mesh(this.meshes.drips, 1);

        // droplets, spots and paw prints
        var list = this.sprites, count = 0, data = new Float32Array(list.length * 10);
        for (var i = 0; i < list.length; ++i) {
            var s = list[i], alpha = s.alpha;
            if (s.wait !== undefined) alpha = this.time >= s.wait ? s.peak * Math.min(1, (this.time - s.wait) / 0.15) : 0;
            if (alpha <= 0.003) continue;
            data.set([s.p[0], s.p[1], s.p[2], s.color[0], s.color[1], s.color[2], alpha, s.size, s.turn, s.kind], count * 10);
            count += 1;
        }
        if (count > 0) {
            var P = this.spriteProgram;
            gl.useProgram(P.program);
            gl.bindBuffer(gl.ARRAY_BUFFER, this.spriteBuffer);
            gl.bufferData(gl.ARRAY_BUFFER, data.subarray(0, count * 10), gl.DYNAMIC_DRAW);
            gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 3, gl.FLOAT, false, 40, 0);
            gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 40, 12);
            gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 3, gl.FLOAT, false, 40, 28);
            gl.uniformMatrix4fv(P.u.u_mvp, false, this.mvp);
            gl.uniform2f(P.u.u_shift, this.shift[0], this.shift[1]);
            gl.uniform1f(P.u.u_scale, this.spriteScale);
            gl.drawArrays(gl.POINTS, 0, count);
        }

        // the rope of paint from her finger down to where it lands
        if (this.pouring >= 0 && this.fingerCss && this.landNow) {
            var from = this.fingerCss, to = this.project(this.landNow), color = CANS[this.pouring];
            var unit = this.view.width / 600, widthTop = Math.max(5, 11 * unit) * Math.min(1.5, 0.7 + (this.held || 0) * 0.5), widthEnd = Math.max(2.5, 5 * unit);
            var ctrl = { x: from.x, y: from.y + (to.y - from.y) * 0.6 };                 // it leaves her finger falling straight, then bends to where the lagging end is
            var shadowTo = this.project([this.landNow[0] + 0.05, this.landNow[1] + 0.03 * U[1], this.landNow[2] + 0.03 * U[2]]);
            var R = this.rope;
            gl.useProgram(R.program);
            gl.uniform2f(R.u.u_view, V.width, V.height);
            gl.bindBuffer(gl.ARRAY_BUFFER, this.ropeBuffer);
            gl.enableVertexAttribArray(0); gl.enableVertexAttribArray(1); gl.disableVertexAttribArray(2);
            var strip = function (a, c, b, w0, w1) {
                var seg = 18, verts = new Float32Array((seg + 1) * 8);
                for (var k = 0; k <= seg; ++k) {
                    var t = k / seg, mt = 1 - t;
                    var x = mt * mt * a.x + 2 * mt * t * c.x + t * t * b.x, y = mt * mt * a.y + 2 * mt * t * c.y + t * t * b.y;
                    var tx = 2 * mt * (c.x - a.x) + 2 * t * (b.x - c.x), ty = 2 * mt * (c.y - a.y) + 2 * t * (b.y - c.y), l = Math.hypot(tx, ty) || 1;
                    var w = (w0 + (w1 - w0) * t) * (1 + 0.12 * Math.sin(t * 9 + self.time * 14)) / 2, nx = -ty / l * w, ny = tx / l * w;
                    verts.set([x + nx, y + ny, -1, t, x - nx, y - ny, 1, t], k * 8);
                }
                gl.bufferData(gl.ARRAY_BUFFER, verts, gl.DYNAMIC_DRAW);
                gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 16, 0); gl.vertexAttribPointer(1, 2, gl.FLOAT, false, 16, 8);
                gl.drawArrays(gl.TRIANGLE_STRIP, 0, (seg + 1) * 2);
            };
            gl.uniform4f(R.u.u_color, 0, 0, 0, 0);                                       // its shadow lying across the canvas
            strip(to, { x: (to.x + shadowTo.x) / 2, y: (to.y + shadowTo.y) / 2 }, { x: shadowTo.x + (from.x - to.x) * 0.25, y: shadowTo.y - Math.abs(to.y - from.y) * 0.12 }, widthEnd * 1.4, widthEnd * 0.5);
            gl.uniform4f(R.u.u_color, color[0], color[1], color[2], 1);
            strip(from, ctrl, to, widthTop, widthEnd);
        }
    };

    root.Pour = Pour;
    if (typeof module !== 'undefined' && module.exports) module.exports = Pour;
}(typeof window !== 'undefined' ? window : globalThis));
