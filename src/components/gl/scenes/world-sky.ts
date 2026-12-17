// Keep the skyline in the distance, including its mirrored view in the lake.
export const skyMapping = `
  uniform sampler2D panorama;
  uniform float skylineScale;
  vec3 skyColor(vec3 direction) {
    vec3 ray = normalize(vec3(direction.x, direction.y * skylineScale, direction.z));
    float u = atan(ray.z,ray.x) / 3.141593 + .75;
    float v = asin(clamp(ray.y,-1.,1.)) / 3.141593 + .5;
    // Due west, atan wraps by two repeats. Ignore that jump when selecting
    // the mip level so the sky and its reflection keep the same sharpness.
    vec2 uv = vec2(u, v);
    vec2 dx = dFdx(uv), dy = dFdy(uv);
    dx.x -= floor(dx.x + .5);
    dy.x -= floor(dy.x + .5);
    return textureGrad(panorama, uv, dx, dy).rgb;
  }
`;
