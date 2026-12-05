// Curved-world effect: every material is patched so distant geometry bends away.
export const bend = { uBendX: { value: 0 }, uBendY: { value: 0.0011 } };

export function bendMat(m) {
  m.onBeforeCompile = (sh) => {
    sh.uniforms.uBendX = bend.uBendX;
    sh.uniforms.uBendY = bend.uBendY;
    sh.vertexShader = 'uniform float uBendX;\nuniform float uBendY;\n' + sh.vertexShader.replace(
      '#include <project_vertex>',
      `#include <project_vertex>
      {
        float bz = mvPosition.z;
        mvPosition.y -= uBendY * bz * bz;
        mvPosition.x += uBendX * bz * bz;
        gl_Position = projectionMatrix * mvPosition;
      }`,
    );
  };
  m.customProgramCacheKey = () => 'bend';
  return m;
}
