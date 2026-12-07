'use strict';

// ---------- page layout: where the painting, frame, card, buttons and pots sit ----------
var ASPECT = 3 / 2;

var POT_COUNT = 15;

function layout (W, H) {
    var small = Math.min(W, H) < 560;
    var side = W > H;                                             // landscape: pots in a panel on the right
    var f = Math.max(14, Math.min(34, Math.min(W, H) * 0.036));   // frame thickness
    var topH = small ? 58 : 82;                                   // card strip
    var rowH = small ? 56 : 74;                                   // buttons + plaque
    var pot, panelW = 0, potsH = 0;

    if (side) {
        var cols = H < 560 ? 3 : 2, rows = Math.ceil(POT_COUNT / cols);
        pot = Math.max(28, Math.min(64, (H - 20) / rows - 26));
        panelW = cols * (pot + 22) + 14;
    } else {
        pot = small ? 38 : Math.max(48, Math.min(64, W / 14));
        var perRow = Math.max(1, Math.floor((W - 12) / (pot + 16)));
        potsH = Math.ceil(POT_COUNT / perRow) * (pot + 28) + 16;
    }

    var areaW = W - panelW;
    var availW = areaW - 2 * (f + (small ? 8 : 22));
    var availH = H - topH - rowH - potsH - 2 * f - 12;
    var w = Math.min(availW, availH * ASPECT);
    var h = w / ASPECT;
    var left = (areaW - w) / 2;
    var top = topH + f + Math.max(0, (availH - h) / 2);

    return { left: left, top: top, width: w, height: h, f: f, pot: pot, topH: topH, rowH: rowH, side: side, panelW: panelW,
             fine: Math.max(7, Math.min(13, Math.min(W, H) / 60)), broad: Math.max(14, Math.min(26, Math.min(W, H) / 30)) };
}

function place () {
    var L = layout(window.innerWidth, window.innerHeight);
    var frame = document.getElementById('frame');
    frame.style.left = (L.left - L.f) + 'px';
    frame.style.top = (L.top - L.f) + 'px';
    frame.style.width = (L.width + 2 * L.f) + 'px';
    frame.style.height = (L.height + 2 * L.f) + 'px';
    frame.style.borderWidth = L.f + 'px';
    frame.style.setProperty('--f', L.f + 'px');

    var top = document.getElementById('top'), row = document.getElementById('row'), pots = document.getElementById('pots');
    top.style.height = L.topH + 'px';
    top.style.right = L.panelW + 'px';
    row.style.top = (L.top + L.height + L.f + 6) + 'px';
    row.style.height = L.rowH + 'px';
    row.style.right = L.panelW + 'px';
    pots.className = L.side ? 'side' : '';
    pots.style.width = L.side ? L.panelW + 'px' : '';
    document.documentElement.style.setProperty('--pot', L.pot + 'px');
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
    if (!floatRender && !halfOK) return;

    var W = window.innerWidth, H = window.innerHeight;
    PaintCaps = {
        paintType: fullPaint ? wgl.FLOAT : halfExt.HALF_FLOAT_OES,
        brushType: floatRender ? wgl.FLOAT : halfExt.HALF_FLOAT_OES,
        pack: function (values) { return floatRender ? new Float32Array(values) : toHalf(values); },
        resolutionScale: 1.5,
        brushScale: layout(W, H).fine,
        layout: layout
    };
}());

// ---------- the brushes and the pots ----------
var COLORS = [
    ['Red', [0.80, 0.16, 0.14]], ['Yellow', [0.96, 0.78, 0.16]], ['Blue', [0.16, 0.36, 0.70]],
    ['Green', [0.22, 0.52, 0.27]], ['White', [0.97, 0.95, 0.90]], ['Black', [0.12, 0.10, 0.09]]
];
// real things: each paints its own picture through wherever she brushes
var THINGS = [
    ['Gold', 'art/tex-gold.jpg'], ['Velvet', 'art/tex-velvet.jpg'], ['Ermine', 'art/tex-ermine.jpg'],
    ["Mitzy's fur", 'art/tex-mitzy.jpg'], ['Pond', 'art/place-summer.jpg'], ['Snow', 'art/place-winter.jpg']
];
var BRUSH_SVG = {
    fine: '<svg viewBox="0 0 64 64"><path d="M46 6l12 12-24 24-12-12z" fill="#9a5a2c" stroke="#3a2412" stroke-width="2"/><path d="M22 30l12 12-5 5-12-12z" fill="#cfd3d6" stroke="#3a2412" stroke-width="2"/><path d="M17 35l12 12c-6 6-14 8-23 11 3-9 5-17 11-23z" fill="#2b2622"/></svg>',
    broad: '<svg viewBox="0 0 64 64"><path d="M40 4l20 20-16 16-20-20z" fill="#9a5a2c" stroke="#3a2412" stroke-width="2"/><path d="M24 20l20 20-7 7-20-20z" fill="#cfd3d6" stroke="#3a2412" stroke-width="2"/><path d="M17 27l20 20-14 13-19-19z" fill="#2b2622"/></svg>'
};

function buildPots () {
    var pots = document.getElementById('pots');

    function add (group, label, cls, style, onPick, html) {
        var b = document.createElement('button');
        b.className = 'pot ' + cls;
        var s = document.createElement('span');
        if (html) s.innerHTML = html;
        for (var k in style) s.style[k] = style[k];
        b.appendChild(s);
        b.appendChild(document.createTextNode(label));
        var pick = function (e) {
            if (e) e.preventDefault();
            group.forEach(function (o) { o.classList.remove('on'); });
            b.classList.add('on');
            onPick();
        };
        b.addEventListener('touchstart', pick, { passive: false });
        b.addEventListener('click', pick);
        pots.appendChild(b);
        group.push(b);
        return pick;
    }

    // two brushes on the ledge
    var brushes = [];
    var L = layout(window.innerWidth, window.innerHeight);
    var fine = add(brushes, 'Fine', 'brush', {}, function () { painter.brushScale = layout(window.innerWidth, window.innerHeight).fine; }, BRUSH_SVG.fine);
    add(brushes, 'Broad', 'brush', {}, function () { painter.brushScale = layout(window.innerWidth, window.innerHeight).broad; }, BRUSH_SVG.broad);
    fine();

    // what is on the brush
    var paints = [];
    var first = null;
    COLORS.forEach(function (c, n) {
        var rgb = c[1];
        var pick = add(paints, c[0], 'color', { background: 'rgb(' + rgb.map(function (v) { return Math.round(v * 255); }).join(',') + ')' },
            function () { painter.setTool({ rgb: rgb, alpha: 0.045, push: 0.008, place: null }); });
        if (n === 0) first = pick;
    });
    add(paints, 'Smudge', 'smudge', {}, function () { painter.setTool({ rgb: null, alpha: 0, push: 0.034, place: null }); }, '\u261D\uFE0F');
    THINGS.forEach(function (p) {
        var texture = null;
        var image = new Image();
        image.onload = function () { texture = painter.imageTexture(image, 1200, 800); };
        image.src = p[1];
        add(paints, p[0], 'place', { backgroundImage: 'url(' + p[1] + ')' }, function () {
            painter.setTool({ rgb: [1, 1, 1], alpha: 0.07, push: 0.005, place: texture });
        });
    });
    first(); // she starts with real paint on a fine brush
}

// ---------- the card ----------
function buildCard () {
    var lines = window.PAINT_CARDS || [];
    var card = document.getElementById('card'), b = card.querySelector('b'), i = card.querySelector('i');
    var n = 0;
    function show () {
        b.textContent = lines[n] || '';
        i.textContent = lines.length > 1 ? (n === 0 ? 'tap this card for a dare from Matt' : 'tap for the next one') : '';
    }
    var next = function (e) { e.preventDefault(); n = (n + 1) % lines.length; if (n === 0 && lines.length > 1) n = 1; show(); };
    card.addEventListener('touchstart', next, { passive: false });
    card.addEventListener('click', next);
    show();
}

// ---------- the wall of her versions ----------
var WALL_KEY = 'mahhh_paint_wall', WALL_MAX = 24;

function readWall () { try { return JSON.parse(localStorage.getItem(WALL_KEY)) || []; } catch (e) { return []; } }
function writeWall (list) {
    while (list.length > 0) {
        try { localStorage.setItem(WALL_KEY, JSON.stringify(list)); return; } catch (e) { list.shift(); } // full: let the oldest go
    }
}

function showWall (isNew) {
    var hung = document.getElementById('hung');
    hung.innerHTML = '';
    function figure (src, caption, cls) {
        var f = document.createElement('figure');
        if (cls) f.className = cls;
        var img = document.createElement('img'); img.src = src; img.alt = '';
        var c = document.createElement('figcaption'); c.textContent = caption;
        f.appendChild(img); f.appendChild(c); hung.appendChild(f);
        return f;
    }
    var list = readWall(), last = null;
    for (var i = list.length - 1; i >= 0; --i) {
        var f = figure(list[i].img, 'by Maryellen · ' + list[i].day, isNew && i === list.length - 1 ? 'new' : '');
        if (i === list.length - 1) last = f;
    }
    figure('art/portrait.jpg', 'The Family');
    document.getElementById('wall').classList.add('on');
    hung.scrollTop = 0;
}

function hangIt () {
    var full = painter.save();
    var w = Math.min(720, full.width), h = Math.round(w * full.height / full.width);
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

function tap (id, fn) {
    var el = document.getElementById(id);
    var go = function (e) { e.preventDefault(); fn(); };
    el.addEventListener('touchstart', go, { passive: false });
    el.addEventListener('click', go);
}

// ---------- start ----------
(function () {
    place();
    window.addEventListener('resize', place);
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }); });
    document.addEventListener('touchmove', function (e) { if (!e.target.closest || !e.target.closest('#hung')) e.preventDefault(); }, { passive: false });

    if (PaintCaps === null) {
        document.getElementById('sorry').style.display = 'flex';
        return;
    }

    document.body.insertBefore(canvas, document.body.firstChild);
    painter = new Paint(canvas, wgl);

    buildCard();

    // the engine loads its shaders first, so wait until the simulator exists
    var wait = setInterval(function () {
        if (!painter.simulator || !painter.tool) return;
        clearInterval(wait);
        buildPots();
        var portrait = new Image();
        portrait.onload = function () { painter.setPortrait(portrait); };
        portrait.src = 'art/portrait.jpg';
        tap('fix', function () { painter.fixIt(); });
        tap('hang', hangIt);
        tap('back', function () { document.getElementById('wall').classList.remove('on'); });
    }, 50);
}());
