/**
 * 3D 바벨 (WebGL, 외부 라이브러리 없음)
 *
 *   var bar = Barbell3D.create(canvas);   // WebGL 을 쓸 수 없으면 null
 *   bar.setProgress(p);                   // 0~1: 플레이트가 차례로 끼워진다
 *   bar.setTilt(x, y);                    // -1~1: 마우스·기기 기울기에 따른 각도
 *
 * 모든 부품은 X축 방향 원기둥 하나를 크기·위치만 바꿔 여러 번 그린다.
 */
var Barbell3D = (function () {
    'use strict';

    var VERT = [
        'attribute vec3 aPos;',
        'attribute vec3 aNormal;',
        'uniform mat4 uProj;',
        'uniform mat4 uView;',
        'uniform vec3 uScale;',
        'uniform vec3 uOffset;',
        'varying vec3 vNormal;',
        'varying vec3 vView;',
        'varying vec3 vLocal;',
        'void main() {',
        '  vec4 world = uView * vec4(aPos * uScale + uOffset, 1.0);',
        '  vNormal = mat3(uView) * aNormal;',
        '  vView = -world.xyz;',
        '  vLocal = aPos;',
        '  gl_Position = uProj * world;',
        '}'
    ].join('\n');

    var FRAG = [
        'precision mediump float;',
        'uniform vec3 uColor;',
        'uniform float uGloss;',
        'uniform float uRing;',
        'varying vec3 vNormal;',
        'varying vec3 vView;',
        'varying vec3 vLocal;',
        'void main() {',
        '  vec3 n = normalize(vNormal);',
        '  vec3 v = normalize(vView);',
        '  vec3 l1 = normalize(vec3(0.5, 0.8, 0.7));',
        '  vec3 l2 = normalize(vec3(-0.7, 0.2, 0.5));',
        '  float diff = max(dot(n, l1), 0.0) * 0.75 + max(dot(n, l2), 0.0) * 0.3;',
        '  float spec = pow(max(dot(n, normalize(l1 + v)), 0.0), 36.0) * uGloss;',
        '  float rim = pow(1.0 - max(dot(n, v), 0.0), 3.0) * 0.35;',
        '  vec3 color = uColor;',
        // 플레이트 옆면에 동심원 홈을 넣어 범퍼 플레이트처럼 보이게 한다
        '  if (uRing > 0.5) {',
        '    float r = length(vLocal.yz);',
        '    float groove = smoothstep(0.03, 0.0, abs(r - 0.62)) + smoothstep(0.03, 0.0, abs(r - 0.34));',
        '    color *= 1.0 - groove * 0.28;',
        '    if (r < 0.2) color = mix(color, vec3(0.72, 0.74, 0.78), 0.85);',
        '  }',
        '  gl_FragColor = vec4(color * (0.22 + diff) + spec + rim * uColor, 1.0);',
        '}'
    ].join('\n');

    // X축 방향 원기둥: x ∈ [-0.5, 0.5], 반지름 1
    function cylinder(segments) {
        var pos = [], nor = [];
        function tri(a, b, c, na, nb, nc) {
            pos.push.apply(pos, a); pos.push.apply(pos, b); pos.push.apply(pos, c);
            nor.push.apply(nor, na); nor.push.apply(nor, nb); nor.push.apply(nor, nc);
        }
        for (var i = 0; i < segments; i++) {
            var a0 = i / segments * Math.PI * 2, a1 = (i + 1) / segments * Math.PI * 2;
            var y0 = Math.cos(a0), z0 = Math.sin(a0), y1 = Math.cos(a1), z1 = Math.sin(a1);
            // 옆면
            tri([-0.5, y0, z0], [0.5, y0, z0], [0.5, y1, z1], [0, y0, z0], [0, y0, z0], [0, y1, z1]);
            tri([-0.5, y0, z0], [0.5, y1, z1], [-0.5, y1, z1], [0, y0, z0], [0, y1, z1], [0, y1, z1]);
            // 양쪽 뚜껑
            tri([0.5, 0, 0], [0.5, y1, z1], [0.5, y0, z0], [1, 0, 0], [1, 0, 0], [1, 0, 0]);
            tri([-0.5, 0, 0], [-0.5, y0, z0], [-0.5, y1, z1], [-1, 0, 0], [-1, 0, 0], [-1, 0, 0]);
        }
        return { pos: new Float32Array(pos), nor: new Float32Array(nor), count: pos.length / 3 };
    }

    function perspective(fovy, aspect, near, far) {
        var f = 1 / Math.tan(fovy / 2), nf = 1 / (near - far);
        return new Float32Array([f / aspect, 0, 0, 0, 0, f, 0, 0, 0, 0, (far + near) * nf, -1, 0, 0, 2 * far * near * nf, 0]);
    }

    // 카메라: Z축으로 물러난 뒤 X(pitch), Y(yaw) 회전
    function viewMatrix(yaw, pitch, distance) {
        var cy = Math.cos(yaw), sy = Math.sin(yaw), cp = Math.cos(pitch), sp = Math.sin(pitch);
        return new Float32Array([
            cy, sy * sp, -sy * cp, 0,
            0, cp, sp, 0,
            sy, -cy * sp, cy * cp, 0,
            0, 0, -distance, 1
        ]);
    }

    function compile(gl, type, src) {
        var shader = gl.createShader(type);
        gl.shaderSource(shader, src);
        gl.compileShader(shader);
        if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(shader));
        return shader;
    }

    function clamp01(v) { return v < 0 ? 0 : v > 1 ? 1 : v; }

    // 플레이트: 안쪽부터 [색, 반지름, 두께]
    var PLATES = [
        { color: [0.89, 0.0, 0.11], radius: 0.50, width: 0.085 },   // 25 kg 빨강
        { color: [0.04, 0.39, 0.79], radius: 0.50, width: 0.072 },  // 20 kg 파랑
        { color: [1.0, 0.83, 0.0], radius: 0.46, width: 0.058 },    // 15 kg 노랑
        { color: [0.0, 0.65, 0.32], radius: 0.42, width: 0.046 }    // 10 kg 초록
    ];
    var STEEL = [0.74, 0.76, 0.8];

    function create(canvas) {
        var gl;
        try {
            gl = canvas.getContext('webgl', { alpha: true, antialias: true, premultipliedAlpha: false }) ||
                canvas.getContext('experimental-webgl', { alpha: true, antialias: true });
        } catch (e) { gl = null; }
        if (!gl) return null;

        var program;
        try {
            program = gl.createProgram();
            gl.attachShader(program, compile(gl, gl.VERTEX_SHADER, VERT));
            gl.attachShader(program, compile(gl, gl.FRAGMENT_SHADER, FRAG));
            gl.linkProgram(program);
            if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(program));
        } catch (e) {
            return null;
        }
        gl.useProgram(program);

        var mesh = cylinder(40);
        function bindAttr(name, data) {
            var loc = gl.getAttribLocation(program, name);
            gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
            gl.bufferData(gl.ARRAY_BUFFER, data, gl.STATIC_DRAW);
            gl.enableVertexAttribArray(loc);
            gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0);
        }
        bindAttr('aPos', mesh.pos);
        bindAttr('aNormal', mesh.nor);

        var u = {};
        ['uProj', 'uView', 'uScale', 'uOffset', 'uColor', 'uGloss', 'uRing'].forEach(function (name) {
            u[name] = gl.getUniformLocation(program, name);
        });
        gl.enable(gl.DEPTH_TEST);
        gl.clearColor(0, 0, 0, 0);

        var state = { progress: 0, tiltX: 0, tiltY: 0, dirty: true, frame: 0 };

        function part(x, length, radius, color, gloss, ring) {
            gl.uniform3f(u.uScale, length, radius, radius);
            gl.uniform3f(u.uOffset, x, 0, 0);
            gl.uniform3f(u.uColor, color[0], color[1], color[2]);
            gl.uniform1f(u.uGloss, gloss);
            gl.uniform1f(u.uRing, ring ? 1 : 0);
            gl.drawArrays(gl.TRIANGLES, 0, mesh.count);
        }

        function resize() {
            var dpr = Math.min(window.devicePixelRatio || 1, 2);
            var w = Math.round(canvas.clientWidth * dpr), h = Math.round(canvas.clientHeight * dpr);
            if (w && h && (canvas.width !== w || canvas.height !== h)) {
                canvas.width = w;
                canvas.height = h;
            }
            gl.viewport(0, 0, canvas.width, canvas.height);
        }

        function draw() {
            state.frame = 0;
            state.dirty = false;
            resize();
            gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
            var aspect = canvas.width / Math.max(1, canvas.height);
            // 화면이 좁으면 물러나서 바벨 전체가 들어오게 한다
            var distance = aspect < 1.5 ? 3.3 / Math.max(0.6, aspect) * 1.25 : 3.3;
            gl.uniformMatrix4fv(u.uProj, false, perspective(0.62, aspect, 0.1, 30));
            // 스크롤할수록 천천히 돌고, 마우스 방향으로 살짝 기운다
            var yaw = -0.62 + state.progress * 0.95 + state.tiltX * 0.28;
            var pitch = 0.2 + state.tiltY * 0.16;
            gl.uniformMatrix4fv(u.uView, false, viewMatrix(yaw, pitch, distance));

            // 샤프트, 슬리브, 칼라
            part(0, 2.5, 0.028, STEEL, 0.9, false);
            [-1, 1].forEach(function (dir) {
                part(dir * 1.0, 0.5, 0.048, STEEL, 0.9, false);
                part(dir * 0.735, 0.03, 0.075, STEEL, 0.9, false);

                // 플레이트: 바깥에서 날아와 안쪽부터 차례로 끼워진다
                var x = 0.755;
                PLATES.forEach(function (plate, k) {
                    var t = clamp01((state.progress - 0.1 - k * 0.15) / 0.11);
                    var eased = 1 - Math.pow(1 - t, 3);
                    var seated = x + plate.width / 2;
                    if (t > 0) part(dir * (seated + (1 - eased) * 1.6), plate.width, plate.radius * (0.6 + 0.4 * eased), plate.color, 0.35, true);
                    x += plate.width + 0.008;
                });
            });
        }

        function invalidate() {
            if (state.dirty) return;
            state.dirty = true;
            state.frame = requestAnimationFrame(draw);
        }

        state.dirty = false;
        draw();
        window.addEventListener('resize', invalidate);

        return {
            setProgress: function (p) { if (p !== state.progress) { state.progress = p; invalidate(); } },
            setTilt: function (x, y) { state.tiltX = x; state.tiltY = y; invalidate(); },
            redraw: invalidate
        };
    }

    return { create: create };
})();
