export const keys = {
    up: false,
    down: false,
    left: false,
    right: false
};

export let isShooting = false;

export function initInput() {
    window.addEventListener('keydown', (e) => {
        if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = true;
        if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = true;
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = true;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = true;
        if (e.code === 'Space') isShooting = true;
    });

    window.addEventListener('keyup', (e) => {
        if (e.code === 'ArrowUp' || e.code === 'KeyW') keys.up = false;
        if (e.code === 'ArrowDown' || e.code === 'KeyS') keys.down = false;
        if (e.code === 'ArrowLeft' || e.code === 'KeyA') keys.left = false;
        if (e.code === 'ArrowRight' || e.code === 'KeyD') keys.right = false;
        if (e.code === 'Space') isShooting = false;
    });

    window.addEventListener('mousedown', (e) => {
        if (e.button === 0) isShooting = true;
    });

    window.addEventListener('mouseup', (e) => {
        if (e.button === 0) isShooting = false;
    });

    // Touch Controls
    const setupTouch = (id, keyName, action) => {
        const btn = document.getElementById(id);
        if (!btn) return;

        btn.addEventListener('touchstart', (e) => {
            e.preventDefault(); // Prevent scroll/zoom
            btn.classList.add('active');
            if (action) isShooting = true;
            else keys[keyName] = true;
        }, { passive: false });

        const endTouch = (e) => {
            e.preventDefault();
            btn.classList.remove('active');
            if (action) isShooting = false;
            else keys[keyName] = false;
        };

        btn.addEventListener('touchend', endTouch, { passive: false });
        btn.addEventListener('touchcancel', endTouch, { passive: false });
    };

    setupTouch('btn-shoot', null, true);

    // Virtual Joystick Controls
    const joystickBase = document.getElementById('joystick-base');
    const joystickKnob = document.getElementById('joystick-knob');
    if (joystickBase && joystickKnob) {
        let isDragging = false;
        let baseRect = null;

        const handleJoystick = (e) => {
            e.preventDefault();
            if (!isDragging) return;
            
            const touch = e.targetTouches[0] || e.changedTouches[0];
            const centerX = baseRect.left + baseRect.width / 2;
            const centerY = baseRect.top + baseRect.height / 2;
            
            let dx = touch.clientX - centerX;
            let dy = touch.clientY - centerY;
            
            const maxRadius = baseRect.width / 2;
            const distance = Math.sqrt(dx * dx + dy * dy);
            
            // Limit knob to base radius
            if (distance > maxRadius) {
                dx = (dx / distance) * maxRadius;
                dy = (dy / distance) * maxRadius;
            }
            
            joystickKnob.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
            
            // Map to keys with 25% deadzone
            const threshold = maxRadius * 0.25; 
            
            keys.right = dx > threshold;
            keys.left = dx < -threshold;
            keys.down = dy > threshold;
            keys.up = dy < -threshold;
        };

        joystickBase.addEventListener('touchstart', (e) => {
            e.preventDefault();
            isDragging = true;
            baseRect = joystickBase.getBoundingClientRect();
            joystickBase.classList.add('active');
            handleJoystick(e);
        }, { passive: false });

        joystickBase.addEventListener('touchmove', handleJoystick, { passive: false });

        const endJoystick = (e) => {
            e.preventDefault();
            isDragging = false;
            joystickBase.classList.remove('active');
            joystickKnob.style.transform = `translate(-50%, -50%)`;
            keys.up = false;
            keys.down = false;
            keys.left = false;
            keys.right = false;
        };

        joystickBase.addEventListener('touchend', endJoystick, { passive: false });
        joystickBase.addEventListener('touchcancel', endJoystick, { passive: false });
    }
}
