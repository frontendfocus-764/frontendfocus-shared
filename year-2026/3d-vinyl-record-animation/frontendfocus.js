(function () {
    'use strict';

    try {
        const iconEl = document.getElementById('vinylIcon');
        const platterEl = document.getElementById('vinylPlatter');
        const labelSpinEl = document.getElementById('labelSpinAccent');
        const toggleSpinBtn = document.getElementById('toggleSpinBtn');
        const spinStatusDot = document.getElementById('spinStatusDot');
        const spinBtnLabel = document.getElementById('spinBtnLabel');
        const togglePeekBtn = document.getElementById('togglePeekBtn');
        const peekBtnLabel = document.getElementById('peekBtnLabel');
        const peekIcon = document.getElementById('peekIcon');
        const rootStyle = document.documentElement.style;

        // ---------------------------------------------------------------------
        // 1. Turntable State (Smooth Inertia Spin-Up & Spin-Down)
        // ---------------------------------------------------------------------
        let isSpinning = true;
        let isPeeking = false;
        let currentAngle = 0;
        // 33.33 RPM ≈ 200 deg/sec; tuned slightly gentler (~115 deg/sec) for refined visual elegance
        const TARGET_SPEED_DEG_PER_SEC = 118;
        let currentSpeed = TARGET_SPEED_DEG_PER_SEC;
        let lastFrameTime = performance.now();

        // ---------------------------------------------------------------------
        // 2. Smooth 3D Perspective Tilt & Dynamic Light Reflection State
        // ---------------------------------------------------------------------
        let targetRotateX = 0;
        let targetRotateY = 0;
        let currentRotateX = 0;
        let currentRotateY = 0;
        let targetHoloX = 50;
        let targetHoloY = 50;
        let currentHoloX = 50;
        let currentHoloY = 50;

        const MAX_TILT_DEG = 10.5;

        // Update UI states for Play / Pause
        function updateSpinUI() {
            toggleSpinBtn.setAttribute('aria-pressed', String(isSpinning));
            toggleSpinBtn.classList.toggle('active', isSpinning);
            spinStatusDot.classList.toggle('paused', !isSpinning);
            spinBtnLabel.textContent = isSpinning ? 'Spinning · 33⅓ RPM' : 'Paused';
        }

        // Update UI states for Peek / Tuck Record
        function updatePeekUI() {
            iconEl.classList.toggle('is-peeking', isPeeking);
            togglePeekBtn.setAttribute('aria-pressed', String(isPeeking));
            togglePeekBtn.classList.toggle('active', isPeeking);
            peekBtnLabel.textContent = isPeeking ? 'Tuck Record' : 'Peek Record';
            peekIcon.style.transform = isPeeking ? 'rotate(180deg)' : 'rotate(0deg)';
        }

        function toggleSpin() {
            isSpinning = !isSpinning;
            updateSpinUI();
        }

        function togglePeek() {
            isPeeking = !isPeeking;
            updatePeekUI();
        }

        // Event Listeners: Click & Keyboard Support
        iconEl.addEventListener('click', toggleSpin);
        iconEl.addEventListener('keydown', function (e) {
            if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                toggleSpin();
            }
        });

        toggleSpinBtn.addEventListener('click', toggleSpin);
        togglePeekBtn.addEventListener('click', togglePeek);

        // Mouse Parallax 3D Tilt across the viewport
        window.addEventListener(
            'mousemove',
            function (e) {
                const rect = iconEl.getBoundingClientRect();
                const centerX = rect.left + rect.width / 2;
                const centerY = rect.top + rect.height / 2;

                // Normalize cursor offset relative to viewport size for smooth studio tilt
                const normX = Math.max(-1, Math.min(1, (e.clientX - centerX) / (window.innerWidth * 0.45)));
                const normY = Math.max(-1, Math.min(1, (e.clientY - centerY) / (window.innerHeight * 0.45)));

                targetRotateY = normX * MAX_TILT_DEG;
                targetRotateX = -normY * MAX_TILT_DEG;

                // Shift holographic foil shimmer subtly with pointer position
                targetHoloX = 50 + normX * 42;
                targetHoloY = 50 + normY * 42;
            },
            { passive: true }
        );

        // Reset tilt gracefully when pointer leaves window
        document.addEventListener('mouseleave', function () {
            targetRotateX = 0;
            targetRotateY = 0;
            targetHoloX = 50;
            targetHoloY = 50;
        });

        // Touch-friendly subtle tilt when dragging over the icon on mobile
        iconEl.addEventListener(
            'touchmove',
            function (e) {
                if (!e.touches || !e.touches.length) return;
                const touch = e.touches[0];
                const rect = iconEl.getBoundingClientRect();
                const normX = Math.max(-1, Math.min(1, ((touch.clientX - rect.left) / rect.width - 0.5) * 2));
                const normY = Math.max(-1, Math.min(1, ((touch.clientY - rect.top) / rect.height - 0.5) * 2));
                targetRotateY = normX * (MAX_TILT_DEG * 0.85);
                targetRotateX = -normY * (MAX_TILT_DEG * 0.85);
                targetHoloX = 50 + normX * 40;
                targetHoloY = 50 + normY * 40;
            },
            { passive: true }
        );

        iconEl.addEventListener(
            'touchend',
            function () {
                targetRotateX = 0;
                targetRotateY = 0;
                targetHoloX = 50;
                targetHoloY = 50;
            },
            { passive: true }
        );

        // ---------------------------------------------------------------------
        // 3. Main Animation Loop (60fps+ Silky Smooth Interpolation)
        // ---------------------------------------------------------------------
        function animate(now) {
            const dt = Math.min((now - lastFrameTime) / 1000, 0.05);
            lastFrameTime = now;

            // Smooth turntable speed inertia (realistic ramp up / coast down)
            const targetSpeed = isSpinning ? TARGET_SPEED_DEG_PER_SEC : 0;
            currentSpeed += (targetSpeed - currentSpeed) * Math.min(1, dt * 4.5);

            if (currentSpeed > 0.05) {
                currentAngle = (currentAngle + currentSpeed * dt) % 360;
                const rotationTransform = 'rotate(' + currentAngle.toFixed(2) + 'deg)';
                platterEl.style.transform = rotationTransform;
                labelSpinEl.style.transform = rotationTransform;
            }

            // Smoothly lerp 3D tilt and holographic lighting variables
            const tiltEase = Math.min(1, dt * 7.5);
            currentRotateX += (targetRotateX - currentRotateX) * tiltEase;
            currentRotateY += (targetRotateY - currentRotateY) * tiltEase;
            currentHoloX += (targetHoloX - currentHoloX) * tiltEase;
            currentHoloY += (targetHoloY - currentHoloY) * tiltEase;

            iconEl.style.transform =
                'rotateX(' + currentRotateX.toFixed(2) + 'deg) rotateY(' + currentRotateY.toFixed(2) + 'deg)';

            rootStyle.setProperty('--holo-shift-x', currentHoloX.toFixed(1) + '%');
            rootStyle.setProperty('--holo-shift-y', currentHoloY.toFixed(1) + '%');
            rootStyle.setProperty('--light-angle', (currentRotateY * 1.4).toFixed(2) + 'deg');

            requestAnimationFrame(animate);
        }

        // Kick off animation loop on load
        requestAnimationFrame(animate);
    } catch (err) {
        console.error('Error initializing vinyl showcase:', err);
    }
})();