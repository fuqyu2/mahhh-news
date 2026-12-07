// The ruined painting, made of drops.
//
// The portrait is cut into about 33,000 drops of its own paint. Each drop has a home in the finished picture.
// "Ruined" means every drop has been flung somewhere else: dripped lines, pools, spatter, a Pollock made of the
// portrait's own paint. Her brush sends drops home, and they fly back and land where they belong.
//
// Painting units: x runs 0..1 across the picture, y runs 0..1.5 down it. Drops may sit outside that (on the frame, down the wall).

(function (root) {
    'use strict';

    var COLS = 150, ROWS = 225;                 // one drop per cell of the picture
    var CELL = 1 / COLS;
    var HOME_SIZE = CELL * 2.3;                 // a landed drop covers a bit more than its cell, so neighbours overlap
    var H = 1.5;

    var PEEL_GAP = 0.3;                         // seconds before the same patch will give up another layer

    var EYES = [[0.455, 0.232 * H, 0.036, 0.024], [0.568, 0.229 * H, 0.036, 0.024]];   // the two eyes land last

    var VERT = [
        'precision highp float;',
        'attribute vec4 a_color;',              // rgb, and a random number
        'attribute vec4 a_move;',               // where it is coming from, where it is going
        'attribute vec4 a_state;',              // start time, duration, kind (0 ruined, 1 going home, 2 being flung), ruined size
        'uniform float u_time;',
        'uniform mediump float u_pass;',        // 0 landed drops, 1 resting ruined drops, 2 shadows of flying drops, 3 flying drops
        'uniform vec3 u_rect;',                 // painting left, top, width in css pixels
        'uniform vec2 u_view;',                 // canvas size in css pixels
        'uniform float u_dpr;',
        'uniform float u_homeSize;',
        'uniform vec3 u_brush;',                // brush x, y, and whether it is down
        'uniform float u_reach;',
        'varying vec3 v_color;',
        'varying float v_age;',
        'varying float v_lift;',
        'void main () {',
        '    float t0 = a_state.x, dur = a_state.y, kind = a_state.z;',
        '    float p = clamp((u_time - t0) / dur, 0.0, 1.0);',
        '    bool atHome = (kind > 0.5 && kind < 1.5 && p >= 1.0) || (kind > 1.5 && p <= 0.0);',
        '    bool flying = p > 0.0 && p < 1.0;',
        '    bool resting = !atHome && !flying;',
        '    bool show = (u_pass < 0.5 && atHome) || (u_pass > 0.5 && u_pass < 1.5 && resting) || (u_pass > 1.5 && flying);',
        '    if (!show) { gl_Position = vec4(3.0, 3.0, 0.0, 1.0); gl_PointSize = 1.0; v_color = vec3(0.0); v_age = 0.0; v_lift = 0.0; return; }',
        '    float seed = a_color.a;',
        '    float e = p * p * (3.0 - 2.0 * p);',
        '    vec2 pos = mix(a_move.xy, a_move.zw, e);',
        '    float size = a_state.w;',
        '    float lift = 0.0;',
        '    float age = 100.0;',
        '    if (atHome) {',
        '        if (kind < 1.5) age = u_time - (t0 + dur);',
        '        size = u_homeSize * (1.0 + 0.8 * exp(-age * 8.0));',          // lands with a little splat, then settles
        '    } else if (flying) {',
        '        lift = sin(3.14159 * p);',
        '        float fromSize = kind > 1.5 ? u_homeSize : a_state.w;',
        '        float toSize = kind > 1.5 ? a_state.w : u_homeSize;',
        '        size = mix(fromSize, toSize, e) * (1.0 + 0.55 * lift);',       // comes toward you as it rises
        '        float arc = (0.05 + 0.32 * distance(a_move.xy, a_move.zw)) * (0.6 + 0.8 * fract(seed * 17.3));',
        '        if (u_pass > 2.5) pos += vec2((seed - 0.5) * 0.45, -1.0) * lift * arc;',
        '        else pos += vec2(0.012, 0.02) * lift;',                        // its shadow stays on the canvas
        '    } else {',
        '        float d = distance(pos, u_brush.xy);',
        '        float f = u_brush.z * max(0.0, 1.0 - d / u_reach);',
        '        pos += normalize(u_brush.xy - pos + vec2(0.0001)) * f * f * 0.014;',                      // leans toward her finger
        '        pos += vec2(sin(u_time * 37.0 + seed * 90.0), cos(u_time * 41.0 + seed * 70.0)) * f * 0.004;',   // and trembles
        '    }',
        '    vec2 css = u_rect.xy + pos * u_rect.z;',
        '    gl_Position = vec4(css.x / u_view.x * 2.0 - 1.0, 1.0 - css.y / u_view.y * 2.0, 0.0, 1.0);',
        '    gl_PointSize = max(1.5, size * u_rect.z * u_dpr);',
        '    v_color = a_color.rgb;',
        '    v_age = age;',
        '    v_lift = lift;',
        '}'
    ].join('\n');

    var FRAG = [
        '#ifdef GL_FRAGMENT_PRECISION_HIGH',
        'precision highp float;',
        '#else',
        'precision mediump float;',
        '#endif',
        'uniform mediump float u_pass;',
        'uniform sampler2D u_image;',
        'uniform vec3 u_frect;',                // painting left, top, width in css pixels
        'uniform vec2 u_fview;',                // canvas height in css pixels, device pixel ratio
        'varying vec3 v_color;',
        'varying float v_age;',
        'varying float v_lift;',
        'void main () {',
        '    vec2 q = gl_PointCoord * 2.0 - 1.0;',
        '    float r = length(q);',
        '    if (r > 1.0) discard;',
        '    float shine = smoothstep(0.5, 0.0, length(q - vec2(-0.3, -0.36)));',
        '    if (u_pass < 0.5) {',              // landed: a window onto the finished picture, glossy while it is wet
        '        vec2 css = vec2(gl_FragCoord.x / u_fview.y, u_fview.x - gl_FragCoord.y / u_fview.y);',
        '        vec2 uv = (css - u_frect.xy) / vec2(u_frect.z, u_frect.z * 1.5);',
        '        if (uv.x < 0.0 || uv.x > 1.0 || uv.y < 0.0 || uv.y > 1.0) discard;',
        '        vec3 c = texture2D(u_image, uv).rgb;',
        '        float a = smoothstep(1.0, 0.5, r);',
        '        c += exp(-v_age / 2.5) * 0.3 * shine;',
        '        gl_FragColor = vec4(c * a, a);',
        '    } else if (u_pass > 1.5 && u_pass < 2.5) {',     // the shadow a flying drop throws
        '        float a = 0.3 * v_lift * smoothstep(1.0, 0.1, r);',
        '        gl_FragColor = vec4(0.0, 0.0, 0.0, a);',
        '    } else if (u_pass > 2.5) {',       // a drop in the air: round and wet
        '        float a = smoothstep(1.0, 0.8, r);',
        '        vec3 c = v_color * (0.82 + 0.18 * (1.0 - r * r)) + 0.26 * shine * v_lift;',
        '        gl_FragColor = vec4(c * a, a);',
        '    } else {',                         // paint lying in the ruin: flat enamel, so the drops of a line run together
        '        float a = smoothstep(1.0, 0.86, r);',
        '        vec3 c = v_color * (0.94 + 0.06 * (1.0 - r * r));',
        '        gl_FragColor = vec4(c * a, a);',
        '    }',
        '}'
    ].join('\n');

    var QUAD_VERT = [
        'precision highp float;',
        'attribute vec2 a_corner;',             // 0..1
        'uniform vec3 u_rect;',
        'uniform vec2 u_view;',
        'varying vec2 v_uv;',
        'void main () {',
        '    v_uv = a_corner;',
        '    vec2 css = u_rect.xy + a_corner * vec2(u_rect.z, u_rect.z * 1.5);',
        '    gl_Position = vec4(css.x / u_view.x * 2.0 - 1.0, 1.0 - css.y / u_view.y * 2.0, 0.0, 1.0);',
        '}'
    ].join('\n');

    var QUAD_FRAG = [
        '#ifdef GL_FRAGMENT_PRECISION_HIGH',
        'precision highp float;',
        '#else',
        'precision mediump float;',
        '#endif',
        'uniform sampler2D u_image;',
        'uniform float u_alpha;',               // 0 draws bare linen, above 0 fades the finished picture in
        'uniform float u_sweep;',               // a band of light that crosses the finished picture once
        'varying vec2 v_uv;',
        'float hash (vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }',
        'void main () {',
        '    if (u_alpha <= 0.0) {',
        '        vec2 px = v_uv * vec2(600.0, 900.0);',
        '        float weave = sin(px.x * 3.1) * sin(px.y * 3.1) * 0.025 + (hash(floor(px)) - 0.5) * 0.035;',
        '        float edge = 1.0 - 0.1 * pow(length(v_uv - 0.5) * 1.3, 2.0);',
        '        gl_FragColor = vec4(vec3(0.91, 0.87, 0.77) * (1.0 + weave) * edge, 1.0);',
        '    } else {',
        '        vec3 c = texture2D(u_image, v_uv).rgb;',
        '        float band = 1.0 - smoothstep(0.0, 0.16, abs((v_uv.x * 0.6 + v_uv.y) / 1.6 - u_sweep));',
        '        c += band * 0.22;',
        '        gl_FragColor = vec4(c * u_alpha, u_alpha);',
        '    }',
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

    // gl: a WebGL context. image: { width, height, data } rgba pixels of the finished picture, top row first.
    function Drops (gl, image) {
        this.gl = gl;
        this.image = image;
        this.rect = { left: 0, top: 0, width: 100 };
        this.view = { width: 100, height: 100, dpr: 1 };
        this.time = 0;
        this.phase = 'ruined';                  // ruined, finale, settling, done, ruining
        this.brush = { x: 0, y: 0, down: false, speed: 0 };
        this.finalAlpha = 0; this.sweep = -1;
        this.onDone = null;
        this.margin = { side: 0.07, top: 0.05, bottom: 0.16 };    // how far past the picture the paint is allowed to go

        this.build();
        this.setup();
        this.ruin(true);
    }

    // ---------- cut the picture into drops ----------
    Drops.prototype.build = function () {
        var img = this.image, list = [], gx, gy;
        for (gy = 0; gy < ROWS; ++gy) {
            for (gx = 0; gx < COLS; ++gx) {
                var hx = (gx + 0.5 + rand(-0.35, 0.35)) * CELL, hy = (gy + 0.5 + rand(-0.35, 0.35)) * CELL;
                var px = Math.min(img.width - 1, Math.floor(hx * img.width)), py = Math.min(img.height - 1, Math.floor(hy / H * img.height));
                var o = (py * img.width + px) * 4, r = img.data[o], g = img.data[o + 1], b = img.data[o + 2];
                var mx = Math.max(r, g, b), mn = Math.min(r, g, b), v = mx / 255, s = mx === 0 ? 0 : (mx - mn) / mx, hue = 0;
                if (mx !== mn) {
                    if (mx === r) hue = ((g - b) / (mx - mn) + 6) % 6; else if (mx === g) hue = (b - r) / (mx - mn) + 2; else hue = (r - g) / (mx - mn) + 4;
                    hue *= 60;
                }
                // which paint is it: 0 dark (goes down first, comes home last), 1 red, 2 cream, 3 gold (on top, comes home first)
                var layer = 0;
                if (hue > 22 && hue < 58 && s > 0.38 && v > 0.33) layer = 3;
                else if ((hue < 16 || hue > 342) && s > 0.5 && v > 0.16) layer = 1;
                else if (v > 0.6 && s < 0.36) layer = 2;
                var eye = false;
                for (var k = 0; k < EYES.length; ++k) {
                    var E = EYES[k];
                    if (Math.pow((hx - E[0]) / E[2], 2) + Math.pow((hy - E[1]) / E[3], 2) <= 1) eye = true;
                }
                list.push({ x: hx, y: hy, r: r, g: g, b: b, layer: layer, eye: eye });
            }
        }
        list.sort(function (a, b) { return a.layer - b.layer; });      // drawn bottom layer first

        var n = this.count = list.length;
        this.home = new Float32Array(n * 2);
        this.color = new Uint8Array(n * 4);
        this.move = new Float32Array(n * 4);
        this.state = new Float32Array(n * 4);
        this.layer = new Uint8Array(n);
        this.eye = new Uint8Array(n);
        this.released = new Uint8Array(n);
        this.next = new Int32Array(n);          // the drop after this one on the same dripped line, or -1
        this.prev = new Int32Array(n);
        this.layerStart = [0, 0, 0, 0, n];
        for (var i = 0; i < n; ++i) {
            var d = list[i];
            this.home[i * 2] = d.x; this.home[i * 2 + 1] = d.y;
            this.color[i * 4] = d.r; this.color[i * 4 + 1] = d.g; this.color[i * 4 + 2] = d.b; this.color[i * 4 + 3] = Math.floor(Math.random() * 256);
            this.layer[i] = d.layer; this.eye[i] = d.eye ? 1 : 0;
        }
        for (var L = 3; L >= 1; --L) { var first = n; for (i = 0; i < n; ++i) { if (this.layer[i] >= L) { first = i; break; } } this.layerStart[L] = first; }
    };

    // ---------- lay the paint out as a ruin: dripped lines, pools, spatter ----------
    // Fills this.ruinPos / this.ruinSize and the line links. Each layer is flung separately, in its own paint.
    Drops.prototype.layout = function () {
        var n = this.count, m = this.margin, self = this;
        var pos = this.ruinPos = new Float32Array(n * 2), size = this.ruinSize = new Float32Array(n);
        var order = this.flingOrder = new Float32Array(n);      // when, in the fling, this drop goes (0..1)
        for (var i = 0; i < n; ++i) { this.next[i] = -1; this.prev[i] = -1; }
        var x0 = -m.side, x1 = 1 + m.side, y0 = -m.top, y1 = H + m.bottom * 0.35;

        for (var L = 0; L < 4; ++L) {
            var a = this.layerStart[L], b = this.layerStart[L + 1], ids = [];
            for (i = a; i < b; ++i) ids.push(i);
            for (i = ids.length - 1; i > 0; --i) { var j = Math.floor(Math.random() * (i + 1)), t = ids[i]; ids[i] = ids[j]; ids[j] = t; }
            var at = 0, total = ids.length;
            var when = function () { return Math.min(1, at / Math.max(1, total)); };

            // dripped lines: most of the paint
            var lineBudget = Math.floor(total * 0.62);
            while (at < lineBudget) {
                var thick = Math.random() < 0.22 ? rand(0.016, 0.03) : rand(0.005, 0.013);
                var x = rand(x0, x1), y = rand(y0, y1), heading = rand(0, Math.PI * 2), turn = 0;
                var length = rand(0.8, 2.6), travelled = 0, startAt = when(), last = -1;
                var spacing = thick * 0.3;
                while (travelled < length && at < lineBudget) {
                    turn = turn * 0.93 + rand(-0.16, 0.16);
                    heading += turn * 0.22;
                    if (x < x0 + 0.05) heading += (Math.cos(heading) < 0 ? 0.25 : 0) * (Math.sin(heading) > 0 ? -1 : 1);
                    if (x > x1 - 0.05) heading += (Math.cos(heading) > 0 ? 0.25 : 0) * (Math.sin(heading) > 0 ? 1 : -1);
                    if (y < y0 + 0.05) heading += (Math.sin(heading) < 0 ? 0.25 : 0) * (Math.cos(heading) > 0 ? 1 : -1);
                    if (y > y1 - 0.05) heading += (Math.sin(heading) > 0 ? 0.25 : 0) * (Math.cos(heading) > 0 ? -1 : 1);
                    x += Math.cos(heading) * spacing; y += Math.sin(heading) * spacing; travelled += spacing;
                    x = Math.max(x0, Math.min(x1, x)); y = Math.max(y0, Math.min(y1, y));
                    var id = ids[at++], wob = 0.8 + 0.35 * Math.sin(travelled * 17 + L) + 0.15 * Math.sin(travelled * 61);
                    pos[id * 2] = x + rand(-1, 1) * thick * 0.05; pos[id * 2 + 1] = y + rand(-1, 1) * thick * 0.05;
                    size[id] = thick * wob;
                    order[id] = startAt * 0.75 + (travelled / length) * 0.22;
                    if (last >= 0) { self.next[last] = id; self.prev[id] = last; }
                    last = id;
                }
            }

            // pools where the paint was poured, each with a ring of thrown droplets
            var poolBudget = Math.floor(total * 0.86);
            while (at < poolBudget) {
                var cx = rand(x0 + 0.05, x1 - 0.05), cy = rand(y0 + 0.05, y1 - 0.05), rad = rand(0.02, 0.06), drops = Math.floor(rand(30, 150)), stamp = when();
                for (var k = 0; k < drops && at < poolBudget; ++k) {
                    var id2 = ids[at++], ang = rand(0, Math.PI * 2), far = Math.random() < 0.22;
                    var dist = far ? rad * rand(1.2, 3.2) : rad * Math.sqrt(Math.random());
                    pos[id2 * 2] = cx + Math.cos(ang) * dist; pos[id2 * 2 + 1] = cy + Math.sin(ang) * dist;
                    size[id2] = far ? rand(0.004, 0.011) : rand(0.014, 0.026);
                    order[id2] = stamp * 0.75 + (far ? 0.03 : 0);
                }
            }

            // drips that ran off the bottom of the picture, over the frame and down the wall
            var runBudget = Math.floor(total * 0.9);
            while (at < runBudget) {
                var rx = rand(0.03, 0.97), ry = rand(H - 0.12, H), runLength = rand(0.08, 0.14 + m.bottom), runThick = rand(0.007, 0.013), went = 0, lastRun = -1, runAt = when();
                while (went < runLength && at < runBudget) {
                    var id3 = ids[at++];
                    pos[id3 * 2] = rx + Math.sin(went * 30) * 0.002; pos[id3 * 2 + 1] = ry + went;
                    size[id3] = runThick * (went > runLength * 0.88 ? 1.7 : 1);      // a bead of paint at the bottom of the run
                    order[id3] = runAt * 0.75 + (went / runLength) * 0.2;
                    if (lastRun >= 0) { self.next[lastRun] = id3; self.prev[id3] = lastRun; }
                    lastRun = id3;
                    went += runThick * 0.3;
                }
            }

            // and fine spatter everywhere
            while (at < total) {
                var id4 = ids[at++];
                pos[id4 * 2] = rand(x0, x1); pos[id4 * 2 + 1] = rand(y0, y1);
                size[id4] = rand(0.0035, 0.009);
                order[id4] = Math.random() * 0.97;
            }
        }

        // a grid over the ruin so the brush can find the drops near it quickly
        var G = this.gridCell = 0.04;
        this.gridW = Math.ceil((x1 - x0) / G) + 1; this.gridH = Math.ceil((H + m.bottom + m.top) / G) + 2;
        this.gridX0 = x0; this.gridY0 = y0;
        var cells = this.grid = [];
        for (i = 0; i < this.gridW * this.gridH; ++i) cells.push([]);
        for (i = 0; i < n; ++i) cells[this.cellOf(pos[i * 2], pos[i * 2 + 1])].push(i);
        this.peeled = new Float32Array(this.gridW * this.gridH);
        for (i = 0; i < this.peeled.length; ++i) this.peeled[i] = -10;
    };
    Drops.prototype.cellOf = function (x, y) {
        var cx = Math.max(0, Math.min(this.gridW - 1, Math.floor((x - this.gridX0) / this.gridCell)));
        var cy = Math.max(0, Math.min(this.gridH - 1, Math.floor((y - this.gridY0) / this.gridCell)));
        return cy * this.gridW + cx;
    };

    // ---------- gl ----------
    Drops.prototype.setup = function () {
        var gl = this.gl;
        this.points = program(gl, VERT, FRAG, ['a_color', 'a_move', 'a_state']);
        this.quad = program(gl, QUAD_VERT, QUAD_FRAG, ['a_corner']);

        this.colorBuffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.colorBuffer); gl.bufferData(gl.ARRAY_BUFFER, this.color, gl.STATIC_DRAW);
        this.moveBuffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.moveBuffer); gl.bufferData(gl.ARRAY_BUFFER, this.move, gl.DYNAMIC_DRAW);
        this.stateBuffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.stateBuffer); gl.bufferData(gl.ARRAY_BUFFER, this.state, gl.DYNAMIC_DRAW);
        this.cornerBuffer = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, this.cornerBuffer);
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW);

        this.texture = gl.createTexture();
        gl.bindTexture(gl.TEXTURE_2D, this.texture);
        gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, false);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, this.image.width, this.image.height, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array(this.image.data.buffer, this.image.data.byteOffset, this.image.data.length));
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
        gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
        this.dirty = true;
    };

    // ---------- ruin it ----------
    // first: it simply opens ruined. Otherwise the finished picture is flung apart as she watches.
    Drops.prototype.ruin = function (first) {
        this.layout();
        var n = this.count, i;
        this.landedCount = 0; this.releasedCount = 0;
        this.sweep = -1; this.liftTime = -10; this.lastBrush = null;
        if (first) {
            for (i = 0; i < n; ++i) this.rest(i);
            this.finalAlpha = 0;
            this.phase = 'ruined';
        } else {
            var longest = 0;
            for (i = 0; i < n; ++i) {
                var hx = this.home[i * 2], hy = this.home[i * 2 + 1], rx = this.ruinPos[i * 2], ry = this.ruinPos[i * 2 + 1];
                var t0 = this.time + 0.35 + this.flingOrder[i] * 3.0, dur = 0.45 + Math.hypot(rx - hx, ry - hy) * 0.5;
                this.move[i * 4] = hx; this.move[i * 4 + 1] = hy; this.move[i * 4 + 2] = rx; this.move[i * 4 + 3] = ry;
                this.state[i * 4] = t0; this.state[i * 4 + 1] = dur; this.state[i * 4 + 2] = 2; this.state[i * 4 + 3] = this.ruinSize[i];
                longest = Math.max(longest, t0 + dur);
            }
            this.finalAlpha = 0;
            this.ruinEnds = longest;
            this.phase = 'ruining';
        }
        this.dirty = true;
    };
    Drops.prototype.rest = function (i) {       // sitting in the ruin, waiting for her
        var rx = this.ruinPos[i * 2], ry = this.ruinPos[i * 2 + 1];
        this.move[i * 4] = rx; this.move[i * 4 + 1] = ry; this.move[i * 4 + 2] = rx; this.move[i * 4 + 3] = ry;
        this.state[i * 4] = -100; this.state[i * 4 + 1] = 1; this.state[i * 4 + 2] = 0; this.state[i * 4 + 3] = this.ruinSize[i];
        this.released[i] = 0;
    };

    // ---------- send a drop home ----------
    Drops.prototype.release = function (i, delay, spray) {
        if (this.released[i]) return false;
        this.released[i] = 1; this.releasedCount += 1;
        var hx = this.home[i * 2], hy = this.home[i * 2 + 1], rx = this.ruinPos[i * 2], ry = this.ruinPos[i * 2 + 1];
        this.move[i * 4] = rx; this.move[i * 4 + 1] = ry; this.move[i * 4 + 2] = hx; this.move[i * 4 + 3] = hy;
        this.state[i * 4] = this.time + delay;
        this.state[i * 4 + 1] = (spray ? 0.4 : 0.6) + Math.hypot(rx - hx, ry - hy) * (spray ? 0.55 : 0.85) + Math.random() * 0.25;
        this.state[i * 4 + 2] = 1;
        this.dirty = true;
        return true;
    };
    // a dripped line comes home along itself, like film of it being poured run backwards
    Drops.prototype.zip = function (i, reach, delay) {
        var step = 0.012, k, j = i;
        for (k = 1; k <= reach; ++k) { j = this.next[j]; if (j < 0) break; if (!this.eye[j]) this.release(j, delay + k * step, false); }
        j = i;
        for (k = 1; k <= reach; ++k) { j = this.prev[j]; if (j < 0) break; if (!this.eye[j]) this.release(j, delay + k * step, false); }
    };

    // her brush at (x, y), moving at speed (painting widths a second)
    Drops.prototype.sweepAt = function (x, y, speed, radius, slowOnly) {
        var fast = !slowOnly && speed > 1.3, G = this.gridCell;
        var cx0 = Math.floor((x - radius - this.gridX0) / G), cx1 = Math.floor((x + radius - this.gridX0) / G);
        var cy0 = Math.floor((y - radius - this.gridY0) / G), cy1 = Math.floor((y + radius - this.gridY0) / G);
        for (var cy = Math.max(0, cy0); cy <= Math.min(this.gridH - 1, cy1); ++cy) {
            for (var cx = Math.max(0, cx0); cx <= Math.min(this.gridW - 1, cx1); ++cx) {
                var index = cy * this.gridW + cx;
                // one pass of the brush takes one layer of paint off a patch; a slow brush that lingers takes more
                if (this.time - this.peeled[index] < PEEL_GAP) continue;
                var cell = this.grid[index], found = [], top = -1;
                for (var c = 0; c < cell.length; ++c) {
                    var i = cell[c];
                    if (this.released[i] || this.eye[i]) continue;
                    if (Math.hypot(this.ruinPos[i * 2] - x, this.ruinPos[i * 2 + 1] - y) > radius) continue;
                    found.push(i);
                    if (this.layer[i] > top) top = this.layer[i];
                }
                if (found.length === 0) continue;
                this.peeled[index] = this.time;
                // the paint comes off in the order it went on: whatever is on top here goes first
                for (var f = 0; f < found.length; ++f) {
                    var id = found[f];
                    if (this.layer[id] !== top && Math.random() > (fast ? 0.2 : 0.06)) continue;
                    var delay = fast ? Math.random() * 0.08 : Math.random() * 0.45;      // a flick flings them all at once, a slow stroke sends them one by one
                    if (this.release(id, delay, fast) && Math.random() < 0.14) this.zip(id, fast ? 18 : 9, delay);
                }
            }
        }
    };

    // after it is finished: paint she disturbs hops up and drops straight back into place
    Drops.prototype.hopAt = function (x, y, radius) {
        var n = this.count, changed = false;
        for (var i = 0; i < n; i += 1) {
            var hx = this.home[i * 2], hy = this.home[i * 2 + 1];
            if (Math.abs(hx - x) > radius || Math.abs(hy - y) > radius) continue;
            if (Math.hypot(hx - x, hy - y) > radius) continue;
            if (this.time < this.state[i * 4] + this.state[i * 4 + 1] + 0.15) continue;      // still in the air
            if (Math.random() > 0.1) continue;
            this.move[i * 4] = hx + rand(-0.012, 0.012); this.move[i * 4 + 1] = hy + rand(-0.012, 0.012); this.move[i * 4 + 2] = hx; this.move[i * 4 + 3] = hy;
            this.state[i * 4] = this.time + Math.random() * 0.1; this.state[i * 4 + 1] = rand(0.4, 0.65); this.state[i * 4 + 2] = 1; this.state[i * 4 + 3] = HOME_SIZE;
            changed = true;
        }
        if (changed) this.dirty = true;
    };

    // ---------- every frame ----------
    // brush: { x, y } in painting units, or null when her finger is up
    Drops.prototype.step = function (time, brush) {
        var dt = Math.min(0.05, Math.max(0, time - this.time));
        this.time = time;
        var n = this.count, i;

        // her brush
        var speed = 0;
        if (brush) {
            if (this.lastBrush) speed = Math.hypot(brush.x - this.lastBrush.x, brush.y - this.lastBrush.y) / Math.max(dt, 0.001);
            this.speed = this.speed === undefined ? speed : this.speed * 0.7 + speed * 0.3;
            if (this.phase === 'ruined' && this.lastBrush && speed > 0.01) {
                var radius = 0.045 + Math.min(0.045, this.speed * 0.03);
                // cover the ground between this frame and the last so a quick stroke leaves no gaps
                var gap = Math.hypot(brush.x - this.lastBrush.x, brush.y - this.lastBrush.y), steps = Math.max(1, Math.ceil(gap / (radius * 0.7)));
                for (var s = 1; s <= steps; ++s) {
                    this.sweepAt(this.lastBrush.x + (brush.x - this.lastBrush.x) * s / steps, this.lastBrush.y + (brush.y - this.lastBrush.y) * s / steps, this.speed, radius, false);
                }
            } else if (this.phase === 'done' && this.lastBrush && speed > 0.01) {
                this.hopAt(brush.x, brush.y, 0.05);
            }
            this.lastBrush = { x: brush.x, y: brush.y };
            this.liftTime = time;
        } else if (this.lastBrush) {
            // she has lifted: it keeps going for a moment, rippling out from where she left off
            var since = time - this.liftTime;
            if (this.phase === 'ruined' && since < 0.9) this.sweepAt(this.lastBrush.x, this.lastBrush.y, 0, 0.04 + since * 0.07, true);
            else this.lastBrush = null;
        }
        this.brush = { x: brush ? brush.x : (this.lastBrush ? this.lastBrush.x : 0), y: brush ? brush.y : (this.lastBrush ? this.lastBrush.y : 0), down: !!brush, speed: speed };

        if (this.phase === 'ruined' && this.releasedCount >= n * 0.72) this.finale();

        if (this.phase === 'finale' && time >= this.finaleEnds) { this.phase = 'settling'; this.settleFrom = time; }
        if (this.phase === 'settling') {
            var t = time - this.settleFrom;
            this.finalAlpha = Math.min(1, Math.max(0.0001, t / 0.9));                     // the last gaps between drops close up
            this.sweep = t > 0.5 ? (t - 0.5) / 1.5 * 1.5 - 0.25 : -1;                     // one band of light across the finished picture
            if (t > 2.1) { this.phase = 'done'; this.sweep = -1; this.finalAlpha = 1; if (this.onDone) this.onDone(); }
        }
        if (this.phase === 'ruining' && time >= this.ruinEnds) {
            for (i = 0; i < n; ++i) this.rest(i);
            this.releasedCount = 0;
            this.phase = 'ruined';
            this.dirty = true;
        }
    };

    // most of it is home: everything left leaps back at once, and the two eyes land last
    Drops.prototype.finale = function () {
        var n = this.count, latest = this.time;
        for (var i = 0; i < n; ++i) {
            if (this.released[i] || this.eye[i]) { if (this.released[i]) latest = Math.max(latest, this.state[i * 4] + this.state[i * 4 + 1]); continue; }
            this.release(i, 0.15 + Math.random() * 1.3, true);
            latest = Math.max(latest, this.state[i * 4] + this.state[i * 4 + 1]);
        }
        var eyesLand = latest + 0.55;
        for (i = 0; i < n; ++i) {
            if (!this.eye[i] || this.released[i]) continue;
            this.release(i, 0, false);
            this.state[i * 4 + 1] = 0.85 + Math.random() * 0.1;
            this.state[i * 4] = eyesLand - this.state[i * 4 + 1];
        }
        this.finaleEnds = eyesLand + 0.45;
        this.phase = 'finale';
        this.dirty = true;
    };

    // ---------- draw ----------
    Drops.prototype.draw = function () {
        var gl = this.gl, R = this.rect, V = this.view, n = this.count;
        gl.viewport(0, 0, Math.round(V.width * V.dpr), Math.round(V.height * V.dpr));
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.activeTexture(gl.TEXTURE0);
        gl.bindTexture(gl.TEXTURE_2D, this.texture);

        var self = this;
        function quad (alpha) {
            var q = self.quad;
            gl.useProgram(q.program);
            gl.bindBuffer(gl.ARRAY_BUFFER, self.cornerBuffer);
            gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
            gl.disableVertexAttribArray(1); gl.disableVertexAttribArray(2);
            gl.uniform3f(q.u.u_rect, R.left, R.top, R.width);
            gl.uniform2f(q.u.u_view, V.width, V.height);
            gl.uniform1i(q.u.u_image, 0);
            gl.uniform1f(q.u.u_alpha, alpha);
            gl.uniform1f(q.u.u_sweep, self.sweep);
            gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        }

        quad(0);                                // bare linen

        var p = this.points;
        gl.useProgram(p.program);
        if (this.dirty) {
            gl.bindBuffer(gl.ARRAY_BUFFER, this.moveBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.move);
            gl.bindBuffer(gl.ARRAY_BUFFER, this.stateBuffer); gl.bufferSubData(gl.ARRAY_BUFFER, 0, this.state);
            this.dirty = false;
        }
        function bindPoints () {
            gl.useProgram(p.program);
            gl.bindBuffer(gl.ARRAY_BUFFER, self.colorBuffer); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 4, gl.UNSIGNED_BYTE, true, 0, 0);
            gl.bindBuffer(gl.ARRAY_BUFFER, self.moveBuffer); gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1, 4, gl.FLOAT, false, 0, 0);
            gl.bindBuffer(gl.ARRAY_BUFFER, self.stateBuffer); gl.enableVertexAttribArray(2); gl.vertexAttribPointer(2, 4, gl.FLOAT, false, 0, 0);
            gl.uniform1f(p.u.u_time, self.time);
            gl.uniform3f(p.u.u_rect, R.left, R.top, R.width);
            gl.uniform2f(p.u.u_view, V.width, V.height);
            gl.uniform1f(p.u.u_dpr, V.dpr);
            gl.uniform1f(p.u.u_homeSize, HOME_SIZE);
            gl.uniform3f(p.u.u_brush, self.brush.x, self.brush.y, self.brush.down && self.phase === 'ruined' ? 1 : 0);
            gl.uniform1f(p.u.u_reach, 0.16);
            gl.uniform1i(p.u.u_image, 0);
            gl.uniform3f(p.u.u_frect, R.left, R.top, R.width);
            gl.uniform2f(p.u.u_fview, V.height, V.dpr);
        }
        bindPoints();
        gl.uniform1f(p.u.u_pass, 0); gl.drawArrays(gl.POINTS, 0, n);         // drops that are home

        if (this.finalAlpha > 0) { quad(this.finalAlpha); bindPoints(); }    // the finished picture closing over them

        gl.uniform1f(p.u.u_pass, 1); gl.drawArrays(gl.POINTS, 0, n);         // the ruin
        gl.uniform1f(p.u.u_pass, 2); gl.drawArrays(gl.POINTS, 0, n);         // shadows
        gl.uniform1f(p.u.u_pass, 3); gl.drawArrays(gl.POINTS, 0, n);         // drops in the air
    };

    root.Drops = Drops;
    if (typeof module !== 'undefined' && module.exports) module.exports = Drops;
}(typeof window !== 'undefined' ? window : globalThis));
