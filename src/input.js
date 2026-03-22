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

    setupTouch('btn-up', 'up', false);
    setupTouch('btn-down', 'down', false);
    setupTouch('btn-left', 'left', false);
    setupTouch('btn-right', 'right', false);
    setupTouch('btn-shoot', null, true);
}
