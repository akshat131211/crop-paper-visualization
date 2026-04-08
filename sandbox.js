const fs = require('fs');
const code = fs.readFileSync('script.js', 'utf8');

global.window = {
    devicePixelRatio: 1,
    addEventListener: () => {}
};
global.document = {
    getElementById: (id) => {
        if (!id) return null;
        return {
            getContext: () => ({
                clearRect: () => {},
                setTransform: () => {},
                beginPath: () => {},
                moveTo: () => {},
                lineTo: () => {},
                quadraticCurveTo: () => {},
                closePath: () => {},
                fill: () => {},
                stroke: () => {},
                arc: () => {},
                fillRect: () => {},
                fillText: () => {},
                save: () => {},
                restore: () => {},
                bezierCurveTo: () => {},
                setLineDash: () => {},
                translate: () => {},
                rotate: () => {}
            }),
            getBoundingClientRect: () => ({width: 1000, height: 500}),
            clientWidth: 1000,
            clientHeight: 500,
            addEventListener: () => {},
            onclick: null
        };
    },
    querySelectorAll: () => []
};
global.requestAnimationFrame = (fn) => { fn(); }; // Run it once!
global.setInterval = () => {};
global.IntersectionObserver = class { observe(){} };

try {
  eval(code);
  console.log('SUCCESS');
} catch(e) {
  console.error(e);
}
