'use strict';

// The page around the pour: the cans, her finger, the frame that closes round the finished painting.

var ASPECT = 2 / 3;
var CAN_NAMES = ['black', 'gold', 'crimson', 'cream', 'green'];

function layout (W, H) {                        // where the finished painting hangs
    var small = Math.min(W, H) < 560;
    var f = Math.max(12, Math.min(30, Math.min(W, H) * 0.032));
    var topH = small ? 30 : 44, bottomH = small ? 84 : 104;
    var availW = W - 2 * (f + (small ? 10 : 26)), availH = H - topH - bottomH - 2 * f;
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
    var canvas = $('paint'), pour = null, finger = null, box = null, selected = -1, wanted = 0, poured = false, cans = [];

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
        $('row').style.top = (box.top + box.height + box.f + 12) + 'px';
        canvas.width = Math.round(W * dpr);
        canvas.height = Math.round(H * dpr);
        if (pour) {
            pour.view = { width: W, height: H, dpr: dpr };
            pour.finalRect = { left: box.left, top: box.top, width: box.width };
            pour.bottomRoom = ($('cans').offsetHeight + 18) / H;
        }
    }
    window.addEventListener('resize', place);
    ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (n) { document.addEventListener(n, function (e) { e.preventDefault(); }); });
    document.addEventListener('touchmove', function (e) { e.preventDefault(); }, { passive: false });

    function sorry () { $('sorry').style.display = 'flex'; }

    // the cans, mixed from the portrait's own colours
    function buildCans () {
        var holder = $('cans');
        Pour.CANS.forEach(function (c, i) {
            var b = document.createElement('button');
            b.className = 'can';
            var css = 'rgb(' + c.map(function (v) { return Math.round(v * 255); }).join(',') + ')';
            b.innerHTML = '<span class="tin"><i class="top" style="background:' + css + '"></i><i class="drip" style="background:' + css + '"></i></span>';
            b.setAttribute('aria-label', CAN_NAMES[i]);
            tap(b, function () { if (b.classList.contains('empty')) return; selected = i; showCans(); });
            holder.appendChild(b);
            cans.push(b);
        });
    }
    function showCans () {
        cans.forEach(function (b, i) {
            b.classList.toggle('on', i === selected);
            b.classList.toggle('rock', i === wanted && i !== selected);
        });
    }

    var gl = null;
    try { gl = canvas.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false }) || canvas.getContext('experimental-webgl', { alpha: true, premultipliedAlpha: true, antialias: false }); } catch (e) {}
    if (!gl) { sorry(); return; }

    // her finger
    function at (e) { finger = { x: e.clientX, y: e.clientY }; }
    canvas.addEventListener('pointerdown', function (e) { try { canvas.setPointerCapture(e.pointerId); } catch (err) {} at(e); });
    canvas.addEventListener('pointermove', function (e) { if (finger) at(e); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (n) { canvas.addEventListener(n, function () { finger = null; }); });

    function load (src) { return new Promise(function (ok, no) { var im = new Image(); im.onload = function () { ok(im); }; im.onerror = no; im.src = src; }); }
    function pixels (im, w, h) { var c = document.createElement('canvas'); c.width = w; c.height = h; var x = c.getContext('2d'); x.drawImage(im, 0, 0, w, h); return x.getImageData(0, 0, w, h); }

    Promise.all([load('art/mitzy.jpg'), load('art/moments.png')]).then(function (loaded) {
        var picture = pixels(loaded[0], 800, 1200), raw = pixels(loaded[1], Pour.GW, Pour.GH);
        var moments = new Uint8Array(Pour.GW * Pour.GH);
        for (var i = 0; i < moments.length; ++i) moments[i] = Math.min(6, raw.data[i * 4]);
        try { pour = new Pour(gl, { width: 800, height: 1200, data: picture.data }, { width: Pour.GW, height: Pour.GH, data: moments }); }
        catch (err) { console.error(err); sorry(); return; }

        buildCans();
        place();
        showCans();
        $('hint').classList.add('on');

        pour.onMoment = function (next, emptied) {
            emptied.forEach(function (i) { cans[i].classList.add('empty'); if (selected === i) selected = -1; });
            if (next < 0) { wanted = -1; $('cans').classList.add('away'); }                     // the painting is finished and standing up
            else {
                wanted = Pour.MOMENT_CAN[next];
                if (next === 0) { cans.forEach(function (b) { b.classList.remove('empty'); }); selected = -1; $('cans').classList.remove('away'); }
            }
            showCans();
        };
        pour.onDone = function () { $('frame').classList.add('on'); $('row').classList.add('on'); };
        pour.onReset = function () { $('frame').classList.remove('on'); $('row').classList.remove('on'); };
        tap($('restart'), function () { pour.restart(); });
        tap($('again'), function () { if (pour.phase === 'done') pour.restart(); else if (pour.phase === 'pouring' || pour.phase === 'filling') pour.reset(); });

        (function frame () {
            var can = selected >= 0 ? selected : wanted;                                          // press without picking and she gets the can that is rocking
            if (finger && !poured && can >= 0) { poured = true; $('hint').classList.remove('on'); }
            pour.step(performance.now() / 1000, finger, finger ? can : -1);
            pour.draw();
            requestAnimationFrame(frame);
        }());
    }).catch(function (err) { console.error(err); sorry(); });
}());
