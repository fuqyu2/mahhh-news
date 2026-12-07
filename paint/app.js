'use strict';

// The guided painting: she leads a dot with her finger, the brush rides the dot along a path she never sees,
// and the picture forms part by part. The steps, paths and masks come from steps.json.

var ASPECT = 2 / 3;            // the painting is upright
var SIM_WIDTH = 880;           // the wet paint is simulated at this width on every device

// ---------- brushes: each one really is a different brush in the paint engine ----------
// bristles: how many hairs. size: brush size as a fraction of the painting's width. load: how much paint it lays down.
// wet: how much it drags the paint already there. spread: how far the paint spreads from each hair.
var BRUSHES = {
    liner:  { name: 'Liner',     bristles: 10,  size: 0.012, load: 0.10, wet: 0.004, spread: 1.6 },
    round:  { name: 'Round',     bristles: 40,  size: 0.022, load: 0.07, wet: 0.006, spread: 2.0 },
    dry:    { name: 'Dry brush', bristles: 16,  size: 0.034, load: 0.05, wet: 0.002, spread: 1.5 },
    soft:   { name: 'Soft wash', bristles: 100, size: 0.034, load: 0.05, wet: 0.030, spread: 2.5 },
    dabber: { name: 'Dabber',    bristles: 60,  size: 0.028, load: 0.11, wet: 0.010, spread: 2.2 }
};
var BRUSH_ICON = {
    liner:  '<svg viewBox="0 0 64 64"><path d="M50 6l8 8-30 30-8-8z" fill="#9a5a2c" stroke="#3a2412" stroke-width="2"/><path d="M20 36l8 8-4 4-8-8z" fill="#cfd3d6" stroke="#3a2412" stroke-width="2"/><path d="M16 40l8 8C17 53 10 56 4 60c4-6 7-13 12-20z" fill="#2b2622"/></svg>',
    round:  '<svg viewBox="0 0 64 64"><path d="M46 6l12 12-24 24-12-12z" fill="#9a5a2c" stroke="#3a2412" stroke-width="2"/><path d="M22 30l12 12-5 5-12-12z" fill="#cfd3d6" stroke="#3a2412" stroke-width="2"/><path d="M17 35l12 12c-6 6-14 8-23 11 3-9 5-17 11-23z" fill="#2b2622"/></svg>',
    dry:    '<svg viewBox="0 0 64 64"><path d="M42 4l18 18-16 16-18-18z" fill="#9a5a2c" stroke="#3a2412" stroke-width="2"/><path d="M26 20l18 18-6 6-18-18z" fill="#cfd3d6" stroke="#3a2412" stroke-width="2"/><path d="M20 26l4 4-14 20zM25 31l4 4-18 22zM30 36l4 4-20 20zM35 41l3 3-17 15z" fill="#2b2622"/></svg>',
    soft:   '<svg viewBox="0 0 64 64"><path d="M40 4l20 20-16 16-20-20z" fill="#9a5a2c" stroke="#3a2412" stroke-width="2"/><path d="M24 20l20 20-7 7-20-20z" fill="#cfd3d6" stroke="#3a2412" stroke-width="2"/><path d="M17 27l20 20c-8 10-20 13-33 13 0-13 3-25 13-33z" fill="#2b2622"/></svg>',
    dabber: '<svg viewBox="0 0 64 64"><path d="M44 6l14 14-20 20-14-14z" fill="#9a5a2c" stroke="#3a2412" stroke-width="2"/><path d="M24 26l14 14-5 5-14-14z" fill="#cfd3d6" stroke="#3a2412" stroke-width="2"/><circle cx="17" cy="47" r="12" fill="#2b2622"/></svg>'
};

// ---------- page layout: the frame is a fixed window, the painting moves and zooms behind it ----------
function layout (W, H) {
    var small = Math.min(W, H) < 560;
    var f = Math.max(12, Math.min(30, Math.min(W, H) * 0.032));   // frame thickness
    var topH = small ? 34 : 40, bottomH = small ? 40 : 52;
    var availW = W - 2 * (f + (small ? 6 : 14));
    var availH = H - topH - bottomH - 2 * f;
    var w = Math.min(availW, availH * ASPECT);
    var h = w / ASPECT;
    return { left: (W - w) / 2, top: topH + f + Math.max(0, (availH - h) / 2), width: w, height: h, f: f };
}

function placeFrame () {
    var L = layout(window.innerWidth, window.innerHeight);
    var frame = document.getElementById('frame');
    frame.style.left = (L.left - L.f) + 'px';
    frame.style.top = (L.top - L.f) + 'px';
    frame.style.width = (L.width + 2 * L.f) + 'px';
    frame.style.height = (L.height + 2 * L.f) + 'px';
    frame.style.borderWidth = L.f + 'px';
    frame.style.setProperty('--f', L.f + 'px');
    return L;
}

// ---------- what this device can do ----------
// iPads and iPhones can't smooth full-precision textures, so there the paint is kept at half precision.
function toHalf (values) {
    var f32 = new Float32Array(1), u32 = new Uint32Array(f32.buffer), out = new Uint16Array(values.length);
    for (var i = 0; i < values.length; ++i) {
        f32[0] = values[i];
        var x = u32[0], sign = (x >> 16) & 0x8000, exp = ((x >> 23) & 0xff) - 112, man = x & 0x7fffff;
        if (exp <= 0) out[i] = sign;
        else if (exp >= 31) out[i] = sign | 0x7c00;
        else out[i] = sign | (exp << 10) | (man >> 13);
    }
    return out;
}

var canvas = document.createElement('canvas');
canvas.id = 'paint';
var wgl = WrappedGL.create(canvas, { alpha: false, antialias: false });
var PaintCaps = null;
var painter = null;

(function () {
    if (wgl === null) return;
    var gl = wgl.gl;
    ['WEBGL_color_buffer_float', 'EXT_color_buffer_half_float', 'EXT_float_blend'].forEach(function (n) { gl.getExtension(n); });

    var off = /nofloatlinear/.test(location.search); // test switch: behave like an iPad
    var floatExt = wgl.getExtension('OES_texture_float');
    var floatLinear = off ? null : wgl.getExtension('OES_texture_float_linear');
    var halfExt = wgl.getExtension('OES_texture_half_float');
    var halfOK = wgl.hasHalfFloatTextureSupport();
    var floatRender = floatExt !== null && wgl.canRenderToTexture(wgl.FLOAT);

    var fullPaint = floatRender && floatLinear !== null;
    if (!fullPaint && !halfOK) return;

    var L = layout(window.innerWidth, window.innerHeight);
    PaintCaps = {
        paintType: fullPaint ? wgl.FLOAT : halfExt.HALF_FLOAT_OES,
        brushType: floatRender ? wgl.FLOAT : halfExt.HALF_FLOAT_OES,
        pack: function (values) { return floatRender ? new Float32Array(values) : toHalf(values); },
        resolutionScale: SIM_WIDTH / L.width,
        brushScale: 12,
        layout: layout
    };
}());

// ---------- small helpers ----------
function $ (id) { return document.getElementById(id); }
function tap (el, fn) {
    var go = function (e) { e.preventDefault(); e.stopPropagation(); fn(e); };
    el.addEventListener('touchstart', go, { passive: false });
    el.addEventListener('click', go);
}
function ease (t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
function loadImage (src) {
    return new Promise(function (resolve, reject) {
        var image = new Image();
        image.onload = function () { resolve(image); };
        image.onerror = function () { reject(new Error('could not load ' + src)); };
        image.src = src;
    });
}

// ---------- the wall of her finished paintings ----------
var WALL_KEY = 'mahhh_paint_wall', WALL_MAX = 24;
function readWall () { try { return JSON.parse(localStorage.getItem(WALL_KEY)) || []; } catch (e) { return []; } }
function writeWall (list) {
    while (list.length > 0) {
        try { localStorage.setItem(WALL_KEY, JSON.stringify(list)); return; } catch (e) { list.shift(); } // full: let the oldest go
    }
}
function showWall (isNew) {
    var hung = $('hung');
    hung.innerHTML = '';
    var list = readWall();
    for (var i = list.length - 1; i >= 0; --i) {
        var f = document.createElement('figure');
        if (isNew && i === list.length - 1) f.className = 'new';
        var img = document.createElement('img'); img.src = list[i].img; img.alt = '';
        var c = document.createElement('figcaption'); c.textContent = 'by Maryellen · ' + list[i].day;
        f.appendChild(img); f.appendChild(c); hung.appendChild(f);
    }
    $('wall').classList.add('on');
    hung.scrollTop = 0;
}

// ---------- the guide ----------
var Guide = {
    data: null, finalTexture: null, masks: [], restMask: null, baseTexture: null,
    base: null,                                   // the frame's window, css pixels from the top left
    cam: { u: 0.5, v: 0.5, z: 1 }, camFrom: null, camTo: null, camT: 1, camDur: 1,
    step: -1, phase: 'loading',                   // loading, choose, travel, paint, hop, settle, finish, done
    brush: null, color: null,
    stroke: 0, s: 0, along: [0],                  // which stroke, and how far along it the dot is (css pixels)
    dot: { u: 0.5, v: 0.5 }, hopFrom: null, hopTo: null, hopT: 0, prev: null, credit: 0,
    finger: null,                                 // css pixels, or null when lifted
    settleFrames: 0, lastTime: 0, moved: false,

    // --- camera ---
    rectFor: function (cam) {
        var B = this.base, w = B.width * cam.z, h = B.height * cam.z;
        var left = B.left + B.width / 2 - cam.u * w, top = B.top + B.height / 2 - cam.v * h;
        left = Math.min(B.left, Math.max(B.left + B.width - w, left));
        top = Math.min(B.top, Math.max(B.top + B.height - h, top));
        return { left: left, top: top, width: w, height: h };
    },
    moveCamera: function (to, seconds) {
        this.camFrom = { u: this.cam.u, v: this.cam.v, z: this.cam.z };
        this.camTo = to; this.camT = 0; this.camDur = seconds;
    },
    cameraForStep: function (s) {
        var b = s.bbox, bw = b[2] - b[0], bh = b[3] - b[1];
        var z = Math.max(1, Math.min(3, Math.min(1 / (bw * 1.7), 1 / (bh * 1.7))));
        return { u: (b[0] + b[2]) / 2, v: (b[1] + b[3]) / 2, z: z };
    },
    cameraForStroke: function (s, index) {         // small parts get the camera right up close, one at a time
        if (!s.follow) return this.cameraForStep(s);
        var line = s.strokes[index], u0 = 1, v0 = 1, u1 = 0, v1 = 0;
        line.forEach(function (p) { u0 = Math.min(u0, p[0]); u1 = Math.max(u1, p[0]); v0 = Math.min(v0, p[1]); v1 = Math.max(v1, p[1]); });
        var bw = Math.max(0.1, u1 - u0 + 2 * s.sw), bh = Math.max(0.07, v1 - v0 + 2 * s.sw);
        var z = Math.max(1, Math.min(3, Math.min(1 / (bw * 2.2), 1 / (bh * 2.2))));
        return { u: (u0 + u1) / 2, v: (v0 + v1) / 2, z: z };
    },
    screen: function (u, v) {                     // painting coordinates to css pixels
        var r = this.rectFor(this.cam);
        return { x: r.left + u * r.width, y: r.top + v * r.height };
    },

    // --- starting and restarting ---
    begin: function () {
        this.step = -1; this.cam = { u: 0.5, v: 0.5, z: 1 }; this.camT = 1;
        painter.setPainting(false);
        painter.simulator.blendToImage(this.baseTexture, 1.0);
        painter.needsRedraw = true;
        $('dot').classList.remove('on');
        this.nextStep();
    },
    nextStep: function () {
        this.step += 1;
        this.brush = null; this.color = null;
        if (this.step >= this.data.steps.length) { this.phase = 'finish'; this.settleFrames = 46; this.moveCamera({ u: 0.5, v: 0.5, z: 1 }, 1.4); Panel.hide(); return; }
        this.phase = 'choose';
        this.moveCamera({ u: 0.5, v: 0.5, z: 1 }, 1.0);
        Panel.showChoices(this.data.steps[this.step], this.step, this.data.steps.length);
    },
    chosen: function () {                         // she has picked a brush and a colour
        if (this.phase !== 'choose') return;
        var s = this.data.steps[this.step], b = BRUSHES[this.brush];
        painter.brush.setBristleCount(b.bristles);
        painter.setTool({ rgb: [1, 1, 1], alpha: b.load, push: b.wet, spread: b.spread, place: this.finalTexture,
                          mask: this.masks[this.step], tint: this.color.tint, tintAmount: this.color.amt });
        this.stroke = 0;
        var p = s.strokes[0][0];
        this.dot = { u: p[0], v: p[1] };
        this.phase = 'travel';
        this.moveCamera(this.cameraForStroke(s, 0), 1.2);
        Panel.minimize(true);
    },

    // --- every frame ---
    frame: function () {
        var now = performance.now(), dt = Math.min(0.05, (now - (this.lastTime || now)) / 1000);
        this.lastTime = now;
        if (!this.base) return;

        // camera
        if (this.camT < 1) {
            this.camT = Math.min(1, this.camT + dt / this.camDur);
            var e = ease(this.camT), a = this.camFrom, b = this.camTo;
            this.cam = { u: a.u + (b.u - a.u) * e, v: a.v + (b.v - a.v) * e, z: a.z + (b.z - a.z) * e };
            painter.needsRedraw = true;
        }
        var r = this.rectFor(this.cam), H = window.innerHeight;
        painter.paintingRectangle = new Rectangle(r.left, H - r.top - r.height, r.width, r.height);
        painter.clipRectangle = new Rectangle(Math.round(this.base.left), Math.round(H - this.base.top - this.base.height), Math.round(this.base.width), Math.round(this.base.height));

        var dotEl = $('dot');
        this.moved = false;

        if (this.phase === 'travel' && this.camT >= 1) {       // arrived at the part: set the brush down on the dot
            this.phase = 'paint';
            this.setBrushSize();
            this.prepStroke();
            var p0 = this.screen(this.dot.u, this.dot.v);
            painter.placeBrush(p0.x, H - p0.y);
            dotEl.classList.add('on');
            $('hint').classList.add('on');
        }

        if (this.phase === 'paint') this.advance(dt);
        else if (this.phase === 'hop') this.hop(dt);
        else if (this.phase === 'settle') this.settle();
        else if (this.phase === 'finish') this.finish();

        painter.setPainting(this.phase === 'paint' && this.moved);

        // the dot on screen
        if (this.phase === 'paint' || this.phase === 'hop' || this.phase === 'travel') {
            var p = this.screen(this.dot.u, this.dot.v);
            dotEl.style.transform = 'translate(' + p.x + 'px,' + p.y + 'px)';
            dotEl.classList.toggle('lead', this.phase === 'paint' && this.moved);
        }
    },
    setBrushSize: function () {
        var r = this.rectFor(this.cam);
        painter.brushScale = Math.max(5, BRUSHES[this.brush].size * r.width);
    },
    reach: function () { return Math.max(70, this.base.width * 0.2); },
    lead: function () { return 26; },             // how far ahead of her finger the dot sits, so she can see it

    prepStroke: function () {                     // measure the current stroke on screen, for the view as it is now
        var line = this.data.steps[this.step].strokes[this.stroke], r = this.rectFor(this.cam);
        this.along = [0];
        for (var i = 1; i < line.length; ++i) {
            this.along.push(this.along[i - 1] + Math.hypot((line[i][0] - line[i - 1][0]) * r.width, (line[i][1] - line[i - 1][1]) * r.height));
        }
        this.s = 0; this.prev = null; this.credit = 0;
    },
    pointAt: function (s) {                       // painting coordinates of the point s css pixels along the stroke
        var line = this.data.steps[this.step].strokes[this.stroke], along = this.along, n = along.length - 1;
        if (s <= 0) return { u: line[0][0], v: line[0][1] };
        if (s >= along[n]) return { u: line[n][0], v: line[n][1] };
        var i = 1;
        while (along[i] < s) i += 1;
        var t = (s - along[i - 1]) / Math.max(0.0001, along[i] - along[i - 1]);
        return { u: line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, v: line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t };
    },
    topSpeed: function () { return Math.max(90, this.base.width * 0.3); },   // only a ceiling so a darting finger can't tear the stroke

    // The dot never moves by itself. It moves only as far as her finger moves toward it:
    // a slow finger makes a slow dot, a still finger makes a still dot.
    advance: function (dt) {
        if (!this.finger) { this.prev = null; this.credit = 0; return; }
        var f = this.finger;
        if (!this.prev) { this.prev = { x: f.x, y: f.y }; return; }
        var mx = f.x - this.prev.x, my = f.y - this.prev.y;
        this.prev = { x: f.x, y: f.y };
        if (mx === 0 && my === 0) return;

        var total = this.along[this.along.length - 1], R = this.reach(), lead = this.lead();
        var p = this.screen(this.dot.u, this.dot.v);
        var dx = p.x - f.x, dy = p.y - f.y, d = Math.hypot(dx, dy);
        if (d > R) { this.credit = 0; return; }                 // too far from the dot: it waits for her

        // which way counts as forward: along the path when her finger is on the dot or has got ahead of it, otherwise toward the dot
        var n = this.pointAt(Math.min(total, this.s + 4)), b = this.screen(n.u, n.v), t = Math.hypot(b.x - p.x, b.y - p.y);
        var tx = t < 0.01 ? 0 : (b.x - p.x) / t, ty = t < 0.01 ? 0 : (b.y - p.y) / t;
        var fingerAhead = (-dx * tx - dy * ty) > 0;
        var ux, uy;
        if ((d <= 10 || fingerAhead) && t >= 0.01) { ux = tx; uy = ty; }
        else if (d > 0.01) { ux = dx / d; uy = dy / d; }
        else { var m = Math.hypot(mx, my); ux = mx / m; uy = my / m; }
        this.credit = Math.max(-12, this.credit + mx * ux + my * uy);   // going back a little cancels out, so a trembling finger can't creep it along
        if (this.credit <= 0) return;

        var go = Math.min(this.credit * (fingerAhead ? 1.6 : (d < lead ? 1.35 : 1.0)), this.topSpeed() * dt);   // a touch quicker while it is under or behind her finger
        this.credit = 0;
        if (this.s < total) {
            this.s = Math.min(total, this.s + go);
            this.dot = this.pointAt(this.s);
            var q = this.screen(this.dot.u, this.dot.v);
            painter.brushX = q.x; painter.brushY = window.innerHeight - q.y;
            this.moved = true;
            $('hint').classList.remove('on');
        }
        if (this.s >= total) { this.prev = null; this.credit = 0; this.endStroke(); }
    },
    endStroke: function () {
        var s = this.data.steps[this.step];
        if (this.stroke + 1 >= s.strokes.length) {             // this part is done: the paint settles in
            this.phase = 'settle'; this.settleFrames = 46;
            $('dot').classList.remove('on');
            return;
        }
        this.stroke += 1;
        var n = s.strokes[this.stroke][0];
        this.hopFrom = { u: this.dot.u, v: this.dot.v }; this.hopTo = { u: n[0], v: n[1] }; this.hopT = 0;
        if (s.follow) this.moveCamera(this.cameraForStroke(s, this.stroke), 0.9);
        this.phase = 'hop';
    },
    hop: function (dt) {                          // brush lifted, the dot glides to where the next stroke starts
        this.hopT = Math.min(1, this.hopT + dt / 0.45);
        var e = ease(this.hopT), a = this.hopFrom, b = this.hopTo;
        this.dot = { u: a.u + (b.u - a.u) * e, v: a.v + (b.v - a.v) * e };
        if (this.hopT >= 1 && this.camT >= 1) {
            this.setBrushSize();
            var p = this.screen(this.dot.u, this.dot.v);
            painter.placeBrush(p.x, window.innerHeight - p.y);
            this.prepStroke();
            this.phase = 'paint';
        }
    },
    settle: function () {                         // whatever her strokes missed in this part fills in softly
        this.settleFrames -= 1;
        painter.simulator.blendToImage(this.finalTexture, this.settleFrames <= 0 ? 1.0 : 0.085,
            { mask: this.masks[this.step], tint: this.color.tint, tintAmount: this.color.amt });
        painter.needsRedraw = true;
        if (this.settleFrames <= 0) this.nextStep();
    },
    finish: function () {                         // the last bits between the parts, then it is hers to hang
        this.settleFrames -= 1;
        painter.simulator.blendToImage(this.finalTexture, this.settleFrames <= 0 ? 1.0 : 0.085, { mask: this.restMask });
        painter.needsRedraw = true;
        if (this.settleFrames <= 0 && this.camT >= 1) { this.phase = 'done'; Panel.showDone(); }
    }
};

// ---------- the glass panel ----------
var Panel = {
    el: null, body: null, tab: null,
    init: function () {
        this.el = $('panel'); this.body = $('panelBody'); this.tab = $('panelTab');
        var self = this;
        tap($('panelFold'), function () { self.minimize(true); });
        tap(this.tab, function () { self.minimize(false); });
    },
    minimize: function (yes) { this.el.classList.toggle('min', yes); },
    hide: function () { this.el.classList.add('gone'); },
    showChoices: function (step, index, count) {
        var self = this, body = this.body;
        this.el.classList.remove('gone');
        body.innerHTML = '';
        var h = document.createElement('div'); h.className = 'part'; h.textContent = 'Part ' + (index + 1) + ' of ' + count;
        body.appendChild(h);

        function section (title) { var t = document.createElement('div'); t.className = 'ask'; t.textContent = title; body.appendChild(t);
            var row = document.createElement('div'); row.className = 'choices'; body.appendChild(row); return row; }
        function done () { if (Guide.brush && Guide.color) { setTimeout(function () { Guide.chosen(); }, 350); } }

        var brushRow = section('Pick a brush');
        var brushButtons = [];
        step.brushes.forEach(function (id) {
            var b = document.createElement('button'); b.className = 'pick brush';
            b.innerHTML = '<span>' + BRUSH_ICON[id] + '</span>' + BRUSHES[id].name;
            tap(b, function () {
                if (Guide.phase !== 'choose') return;
                brushButtons.forEach(function (o) { o.classList.remove('on'); }); b.classList.add('on');
                Guide.brush = id; done();
            });
            brushRow.appendChild(b); brushButtons.push(b);
        });

        var colorRow = section('Pick a color');
        var colorButtons = [];
        step.colors.forEach(function (c) {
            var b = document.createElement('button'); b.className = 'pick color';
            b.innerHTML = '<span style="background:' + c.css + '"></span>' + c.name;
            tap(b, function () {
                if (Guide.phase !== 'choose') return;
                colorButtons.forEach(function (o) { o.classList.remove('on'); }); b.classList.add('on');
                Guide.color = c; done();
            });
            colorRow.appendChild(b); colorButtons.push(b);
        });

        var tip = document.createElement('div'); tip.className = 'tip';
        tip.textContent = 'Then put your finger on the dot and push it along. It only moves when you do.';
        body.appendChild(tip);

        this.tab.textContent = (index + 1) + ' / ' + count;
        this.minimize(false);
    },
    showDone: function () {
        var body = this.body;
        this.el.classList.remove('gone');
        body.innerHTML = '<div class="part">Finished</div>';
        var hang = document.createElement('button'); hang.className = 'btn'; hang.innerHTML = '<b>Hang It</b><i>puts it on your wall</i>';
        tap(hang, hangIt);
        var again = document.createElement('button'); again.className = 'btn'; again.innerHTML = '<b>Paint it again</b><i>with different colors</i>';
        tap(again, function () { Guide.begin(); });
        body.appendChild(hang); body.appendChild(again);
        this.tab.textContent = '✓';
        this.minimize(false);
    }
};

function hangIt () {
    var full = painter.save();
    var w = Math.min(600, full.width), h = Math.round(w * full.height / full.width);
    var small = document.createElement('canvas');
    small.width = w; small.height = h;
    small.getContext('2d').drawImage(full, 0, 0, w, h);
    var list = readWall();
    var d = new Date();
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    list.push({ img: small.toDataURL('image/jpeg', 0.82), day: months[d.getMonth()] + ' ' + d.getDate() });
    if (list.length > WALL_MAX) list = list.slice(list.length - WALL_MAX);
    writeWall(list);
    showWall(true);
}

// ---------- start ----------
(function () {
    Guide.base = placeFrame();
    window.addEventListener('resize', function () { Guide.base = placeFrame(); if (painter) painter.needsRedraw = true; });
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }); });
    document.addEventListener('touchmove', function (e) { if (!e.target.closest || !e.target.closest('#hung')) e.preventDefault(); }, { passive: false });

    if (PaintCaps === null) { $('sorry').style.display = 'flex'; return; }

    document.body.insertBefore(canvas, document.body.firstChild);
    painter = new Paint(canvas, wgl);
    painter.guided = true;

    // her finger
    function finger (e) { Guide.finger = { x: e.clientX, y: e.clientY }; }
    canvas.addEventListener('pointerdown', function (e) { try { canvas.setPointerCapture(e.pointerId); } catch (err) {} finger(e); });
    canvas.addEventListener('pointermove', function (e) { if (Guide.finger || e.pointerType === 'mouse' && e.buttons) finger(e); });
    ['pointerup', 'pointercancel'].forEach(function (n) { canvas.addEventListener(n, function () { Guide.finger = null; }); });

    Panel.init();
    tap($('again'), function () { if (Guide.phase !== 'loading') Guide.begin(); });
    tap($('back'), function () { $('wall').classList.remove('on'); });

    var ready = new Promise(function (resolve) {       // the engine loads its shaders first
        var wait = setInterval(function () { if (painter.simulator && painter.tool) { clearInterval(wait); resolve(); } }, 50);
    });

    fetch('steps.json?v=7').then(function (r) { return r.json(); }).then(function (data) {
        Guide.data = data;
        var sources = [data.image, data.rest].concat(data.steps.map(function (s) { return s.mask; }));
        return Promise.all([ready].concat(sources.map(loadImage)));
    }).then(function (loaded) {
        var data = Guide.data;
        Guide.finalTexture = painter.imageTexture(loaded[1], 800, 1200);
        Guide.restMask = painter.imageTexture(loaded[2], 512, 768);
        Guide.masks = loaded.slice(3).map(function (image) { return painter.imageTexture(image, 512, 768); });

        // the bare canvas: the picture's own dark background colour
        var c = document.createElement('canvas'); c.width = 8; c.height = 12;
        var ctx = c.getContext('2d');
        ctx.fillStyle = 'rgb(' + data.bg.map(function (v) { return Math.round(v * 255); }).join(',') + ')';
        ctx.fillRect(0, 0, 8, 12);
        Guide.baseTexture = painter.imageTexture(c, 8, 12);

        painter.onFrame = function () { Guide.frame(); };
        Guide.begin();
    }).catch(function (err) {
        console.error(err);
        $('sorry').style.display = 'flex';
    });
}());
