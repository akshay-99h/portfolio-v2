// Keep the skyline in the distance, including its mirrored view in the lake.
export const skyMapping = `
  uniform sampler2D panorama;
  uniform float skylineScale;
  vec3 skyColor(vec3 direction) {
    vec3 ray = normalize(vec3(direction.x, direction.y * skylineScale, direction.z));
    float u = atan(ray.z,ray.x) / 3.141593 + .75;
    float v = asin(clamp(ray.y,-1.,1.)) / 3.141593 + .5;
    return texture2D(panorama, vec2(u,v)).rgb;
  }
`;
