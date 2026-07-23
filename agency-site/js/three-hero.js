/* ═══════════════════════════════════════════════════════════
   RU HORIZON — three-hero.js
   Cinematic particle sphere with pre-computed connections
   Mouse parallax · GSAP scroll explosion · SVG fallback
   ═══════════════════════════════════════════════════════════ */

(function () {
  'use strict';

  var container = document.getElementById('hero3d');
  if (!container) return;

  var isMobile = window.innerWidth < 768 || window.matchMedia('(pointer: coarse)').matches;
  var prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (isMobile || prefersReduced) {
    container.classList.add('fallback-active');
    return;
  }

  var PARTICLE_COUNT = 500;
  var SPHERE_RADIUS  = 1.8;
  var CONNECT_DIST   = 0.55;
  var POINT_SIZE     = 3.0;

  var scene, camera, renderer, group;
  var points, lineMesh;
  var basePositions, currentPositions, velocities;
  var connectionPairs;
  var linePositions;

  var mouseTarget = { x: 0, y: 0 };
  var mouse       = { x: 0, y: 0 };
  var scrollProgress = 0;
  var frameId;

  function load() {
    if (typeof THREE !== 'undefined') {
      init();
      return;
    }
    var s = document.createElement('script');
    s.src = 'https://cdn.jsdelivr.net/npm/three@0.160.0/build/three.min.js';
    s.onload = init;
    s.onerror = function () { container.classList.add('fallback-active'); };
    document.head.appendChild(s);
  }

  /* ——— SCENE SETUP ——— */
  function init() {
    if (typeof THREE === 'undefined') {
      container.classList.add('fallback-active');
      return;
    }

    scene = new THREE.Scene();
    camera = new THREE.PerspectiveCamera(50, 1, 0.1, 100);
    camera.position.z = 5;

    renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
    renderer.setSize(600, 600);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setClearColor(0x000000, 0);

    var svg = container.querySelector('.hero-sphere-fallback');
    if (svg) svg.style.display = 'none';
    container.insertBefore(renderer.domElement, container.firstChild);

    group = new THREE.Group();
    scene.add(group);

    buildParticles();
    buildConnections();
    listen();
    tick();
  }

  /* ——— FIBONACCI SPHERE PARTICLES ——— */
  function buildParticles() {
    var n = PARTICLE_COUNT;
    basePositions    = new Float32Array(n * 3);
    currentPositions = new Float32Array(n * 3);
    velocities       = new Float32Array(n * 3);
    var colors = new Float32Array(n * 3);
    var sizes  = new Float32Array(n);

    var golden = Math.PI * (3 - Math.sqrt(5));

    for (var i = 0; i < n; i++) {
      var y = 1 - (i / (n - 1)) * 2;
      var rAtY = Math.sqrt(1 - y * y);
      var theta = golden * i;

      var jitter = 1 + (hash(i * 7) - 0.5) * 0.1;
      var r = SPHERE_RADIUS * jitter;
      var i3 = i * 3;

      basePositions[i3]     = rAtY * Math.cos(theta) * r;
      basePositions[i3 + 1] = y * r;
      basePositions[i3 + 2] = rAtY * Math.sin(theta) * r;

      currentPositions[i3]     = basePositions[i3];
      currentPositions[i3 + 1] = basePositions[i3 + 1];
      currentPositions[i3 + 2] = basePositions[i3 + 2];

      // explosion velocity — outward + random scatter
      var nx = basePositions[i3]     / r;
      var ny = basePositions[i3 + 1] / r;
      var nz = basePositions[i3 + 2] / r;
      var scatter = 0.6 + hash(i * 13) * 0.8;
      velocities[i3]     = nx * scatter + (hash(i * 17)     - 0.5) * 0.5;
      velocities[i3 + 1] = ny * scatter + (hash(i * 17 + 1) - 0.5) * 0.5;
      velocities[i3 + 2] = nz * scatter + (hash(i * 17 + 2) - 0.5) * 0.5;

      // color: blue at bottom → violet mid → cyan top
      var t = (y + 1) * 0.5;
      if (t < 0.5) {
        var f = t * 2;
        colors[i3]     = 0.231 + (0.545 - 0.231) * f;
        colors[i3 + 1] = 0.510 + (0.361 - 0.510) * f;
        colors[i3 + 2] = 0.965;
      } else {
        var f2 = (t - 0.5) * 2;
        colors[i3]     = 0.545 + (0.024 - 0.545) * f2;
        colors[i3 + 1] = 0.361 + (0.714 - 0.361) * f2;
        colors[i3 + 2] = 0.965 + (0.831 - 0.965) * f2;
      }

      sizes[i] = POINT_SIZE * (0.6 + hash(i * 31) * 0.8);
    }

    var geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(currentPositions, 3));
    geom.setAttribute('color',    new THREE.BufferAttribute(colors, 3));
    geom.setAttribute('size',     new THREE.BufferAttribute(sizes, 1));

    var mat = new THREE.ShaderMaterial({
      vertexShader: `
        attribute float size;
        attribute vec3 color;
        varying vec3 vColor;
        void main() {
          vColor = color;
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = size * (250.0 / -mv.z);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: `
        varying vec3 vColor;
        void main() {
          float d = length(gl_PointCoord - vec2(0.5));
          if (d > 0.5) discard;
          float core = smoothstep(0.5, 0.0, d);
          float glow = core * core;
          gl_FragColor = vec4(vColor + 0.25 * glow, core * 0.9);
        }
      `,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });

    points = new THREE.Points(geom, mat);
    group.add(points);
  }

  /* ——— PRE-COMPUTED CONNECTIONS ——— */
  function buildConnections() {
    var n = PARTICLE_COUNT;
    var pairs = [];

    for (var i = 0; i < n; i++) {
      var i3 = i * 3;
      var ax = basePositions[i3], ay = basePositions[i3 + 1], az = basePositions[i3 + 2];
      var count = 0;

      for (var j = i + 1; j < n; j++) {
        var j3 = j * 3;
        var dx = ax - basePositions[j3];
        var dy = ay - basePositions[j3 + 1];
        var dz = az - basePositions[j3 + 2];

        if (dx * dx + dy * dy + dz * dz < CONNECT_DIST * CONNECT_DIST) {
          pairs.push(i, j);
          count++;
          if (count >= 2) break;
        }
      }
    }

    connectionPairs = pairs;
    var lineCount = pairs.length / 2;

    linePositions = new Float32Array(lineCount * 6);
    var lineColors = new Float32Array(lineCount * 6);
    var pColors = points.geometry.attributes.color.array;

    for (var k = 0; k < lineCount; k++) {
      var a = pairs[k * 2];
      var b = pairs[k * 2 + 1];
      var k6 = k * 6;
      var a3 = a * 3, b3 = b * 3;

      lineColors[k6]     = pColors[a3]     * 0.5;
      lineColors[k6 + 1] = pColors[a3 + 1] * 0.5;
      lineColors[k6 + 2] = pColors[a3 + 2] * 0.5;
      lineColors[k6 + 3] = pColors[b3]     * 0.5;
      lineColors[k6 + 4] = pColors[b3 + 1] * 0.5;
      lineColors[k6 + 5] = pColors[b3 + 2] * 0.5;
    }

    var geom = new THREE.BufferGeometry();
    geom.setAttribute('position', new THREE.BufferAttribute(linePositions, 3));
    geom.setAttribute('color',    new THREE.BufferAttribute(lineColors, 3));

    var mat = new THREE.LineBasicMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.25,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    lineMesh = new THREE.LineSegments(geom, mat);
    group.add(lineMesh);
  }

  /* ——— EVENTS ——— */
  function listen() {
    document.addEventListener('mousemove', function (e) {
      mouseTarget.x = (e.clientX / window.innerWidth  - 0.5) * 2;
      mouseTarget.y = (e.clientY / window.innerHeight - 0.5) * 2;
    });

    if (typeof ScrollTrigger !== 'undefined') {
      ScrollTrigger.create({
        trigger: '#hero',
        start: 'top top',
        end: 'bottom top',
        scrub: true,
        onUpdate: function (self) { scrollProgress = self.progress; },
      });
    } else {
      window.addEventListener('scroll', function () {
        var hero = document.getElementById('hero');
        if (!hero) return;
        var r = hero.getBoundingClientRect();
        scrollProgress = Math.max(0, Math.min(1, -r.top / r.height));
      });
    }

    window.addEventListener('resize', function () {
      if (window.innerWidth < 768) {
        cancelAnimationFrame(frameId);
        container.classList.add('fallback-active');
        if (renderer) {
          renderer.dispose();
          if (renderer.domElement.parentNode) renderer.domElement.parentNode.removeChild(renderer.domElement);
        }
      }
    });
  }

  /* ——— RENDER LOOP ——— */
  var startTime = performance.now();

  function tick() {
    frameId = requestAnimationFrame(tick);

    var t = (performance.now() - startTime) * 0.001;

    // smooth mouse lerp
    mouse.x += (mouseTarget.x - mouse.x) * 0.05;
    mouse.y += (mouseTarget.y - mouse.y) * 0.05;

    // rotate + parallax
    group.rotation.y = t * 0.15 + mouse.x * 0.3;
    group.rotation.x = mouse.y * 0.2;
    group.position.x = mouse.x * 0.12;
    group.position.y = -mouse.y * 0.08;

    // explosion easing
    var explode = easeOut(scrollProgress) * 3.5;
    var n = PARTICLE_COUNT;

    for (var i = 0; i < n; i++) {
      var i3 = i * 3;
      // organic breathing
      var fx = Math.sin(t * 0.7 + i * 0.019) * 0.01;
      var fy = Math.cos(t * 0.6 + i * 0.023) * 0.01;
      var fz = Math.sin(t * 0.5 + i * 0.029) * 0.01;

      currentPositions[i3]     = basePositions[i3]     + fx + velocities[i3]     * explode;
      currentPositions[i3 + 1] = basePositions[i3 + 1] + fy + velocities[i3 + 1] * explode;
      currentPositions[i3 + 2] = basePositions[i3 + 2] + fz + velocities[i3 + 2] * explode;
    }
    points.geometry.attributes.position.needsUpdate = true;

    // update connection line endpoints (cheap — just copy from current positions)
    var pairCount = connectionPairs.length / 2;
    for (var k = 0; k < pairCount; k++) {
      var a = connectionPairs[k * 2];
      var b = connectionPairs[k * 2 + 1];
      var k6 = k * 6, a3 = a * 3, b3 = b * 3;

      linePositions[k6]     = currentPositions[a3];
      linePositions[k6 + 1] = currentPositions[a3 + 1];
      linePositions[k6 + 2] = currentPositions[a3 + 2];
      linePositions[k6 + 3] = currentPositions[b3];
      linePositions[k6 + 4] = currentPositions[b3 + 1];
      linePositions[k6 + 5] = currentPositions[b3 + 2];
    }
    lineMesh.geometry.attributes.position.needsUpdate = true;

    // fade on scroll
    lineMesh.material.opacity = Math.max(0, 0.25 - scrollProgress * 0.5);

    renderer.render(scene, camera);
  }

  /* ——— UTILS ——— */
  function hash(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
    return x - Math.floor(x);
  }

  function easeOut(x) {
    return 1 - Math.pow(1 - x, 3);
  }

  /* ——— GO ——— */
  load();

})();
