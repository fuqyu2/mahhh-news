'use strict';

// The page around the ruined painting: sizes the frame, feeds her finger to the drops, and shows the one button at the end.

var ASPECT = 2 / 3;   // the painting is upright

function layout (W, H) {
    var small = Math.min(W, H) < 560;
    var f = Math.max(12, Math.min(30, Math.min(W, H) * 0.032));   // frame thickness
    var topH = small ? 40 : 48, bottomH = small ? 96 : 120;       // room under the frame for the drips, and later the button
    var availW = W - 2 * (f + (small ? 22 : 40));
    var availH = H - topH - bottomH - 2 * f;
    var w = Math.min(availW, availH * ASPECT);
    return { left: (W - w) / 2, top: topH + f + Math.max(0, (availH - w / ASPECT) / 2), width: w, height: w / ASPECT, f: f };
}

function $ (id) { return document.getElementById(id); }
function tap (el, fn) {
    var go = function (e) { e.preventDefault(); e.stopPropagation(); fn(e); };
    el.addEventListener('touchstart', go, { passive: false });
    el.addEventListener('click', go);
}

(function () {
    var canvas = $('paint'), drops = null, finger = null, box = null, touched = false;

    function place () {
        var W = window.innerWidth, H = window.innerHeight, dpr = Math.min(window.devicePixelRatio || 1, 2);
        box = layout(W, H);
        var frame = $('frame');
        frame.style.left = (box.left - box.f) + 'px';
        frame.style.top = (box.top - box.f) + 'px';
        frame.style.width = (box.width + 2 * box.f) + 'px';
        frame.style.height = (box.height + 2 * box.f) + 'px';
        frame.style.borderWidth = box.f + 'px';
        frame.style.setProperty('--f', box.f + 'px');
        $('row').style.top = (box.top + box.height + box.f + 14) + 'px';
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        if (drops) {
            drops.view = { width: W, height: H, dpr: dpr };
            drops.rect = { left: box.left, top: box.top, width: box.width };
            // how far past the picture the paint may go: over the frame at the sides and top, down the wall underneath
            drops.margin = { side: (box.f + 10) / box.width, top: (box.f + 8) / box.width, bottom: Math.min(0.3, (H - box.top - box.height - 14) / box.width) };
        }
    }
    place();
    window.addEventListener('resize', place);
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }); });
    document.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });

    function sorry () { $('sorry').style.display = 'flex'; }

    var gl = null;
    try { gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }) || canvas.getContext('experimental-webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); } catch (e) {}
    if (!gl) { sorry(); return; }

    // her finger
    function at (e) { finger = { x: e.clientX, y: e.clientY }; }
    canvas.addEventListener('pointerdown', function (e) { try { canvas.setPointerCapture(e.pointerId); } catch (err) {} at(e); });
    canvas.addEventListener('pointermove', function (e) { if (finger) at(e); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { canvas.addEventListener(n, function () { finger = null; }); });

    function ruinAgain () {
        if (!drops || drops.phase === 'ruining') return;
        $('row').classList.remove('on');
        if (drops.phase !== 'done') {            // part way through: just start a fresh ruin
            drops.ruin(true);
        } else {
            drops.ruin(false);                   // finished: fling the picture apart as she watches
        }
    }
    tap($('ruin'), ruinAgain);
    tap($('again'), ruinAgain);

    var picture = new Image();
    picture.onload = function () {
        var c = document.createElement('canvas');
        c.width = 800; c.height = 1200;
        var ctx = c.getContext('2d');
        ctx.drawImage(picture, 0, 0, 800, 1200);
        var pixels = ctx.getImageData(0, 0, 800, 1200);
        try {
            drops = new Drops(gl, { width: 800, height: 1200, data: pixels.data });
        } catch (err) { console.error(err); sorry(); return; }
        place();
        drops.ruin(true);                        // lay the ruin out again now that it knows how much wall there is
        drops.onDone = function () { $('row').classList.add('on'); };
        $('hint').classList.add('on');

        (function frame () {
            var brush = null;
            if (finger) {
                brush = { x: (finger.x - box.left) / box.width, y: (finger.y - box.top) / box.width };
                if (!touched) { touched = true; $('hint').classList.remove('on'); }
            }
            drops.step(performance.now() / 1000, brush);
            drops.draw();
            requestAnimationFrame(frame);
        }());
    };
    picture.onerror = sorry;
    picture.src = 'art/mitzy.jpg';
}());
