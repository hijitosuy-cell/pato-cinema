import React from 'react';

// Fondo 3D (mostrador de Pato o living de Mi Casa): se carga aparte para no frenar la página
export function Scene3D({ kind, duck, posters, className, frame }) {
  const ref = React.useRef();
  React.useEffect(() => {
    let inst, dead = false;
    import('../three/Room3D.js').then(({ Room3D }) => { if (!dead && ref.current) inst = new Room3D(ref.current, { kind, duck, posters, frame }); }).catch(() => {});
    return () => { dead = true; inst?.dispose(); };
  }, [kind, duck, (posters || []).join('|')]);
  return <div ref={ref} className={className} aria-hidden="true" />;
}
