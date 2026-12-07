precision highp float;

attribute vec4 a_splatCoordinates; //(texCoord.x, texCoord.y, quad x (-1 or 1), quad y (-1 or 1))

uniform vec2 u_paintingDimensions;
uniform vec2 u_paintingPosition;
uniform float u_splatRadius;
uniform float u_zThreshold;

uniform sampler2D u_positionsTexture;
uniform sampler2D u_previousPositionsTexture;

varying vec2 v_coordinates; //in [-1, 1]

varying vec2 v_previousPosition;
varying vec2 v_position;

varying vec2 v_quadPosition;

#ifdef VELOCITY
    uniform sampler2D u_velocitiesTexture;
    uniform sampler2D u_previousVelocitiesTexture;

    varying vec2 v_velocity;
    varying vec2 v_previousVelocity;
#endif

const float VERTICES_PER_BRISTLE = 10.0;

//linear interpolation along the bristle, done by hand so nearest filtered textures work
vec3 sampleBristle (sampler2D tex, vec2 uv) {
    float v = uv.y * VERTICES_PER_BRISTLE - 0.5;
    float base = floor(v);
    float f = v - base;
    vec3 a = texture2D(tex, vec2(uv.x, (base + 0.5) / VERTICES_PER_BRISTLE)).rgb;
    vec3 b = texture2D(tex, vec2(uv.x, min(base + 1.5, VERTICES_PER_BRISTLE - 0.5) / VERTICES_PER_BRISTLE)).rgb;
    return mix(a, b, f);
}

void main () {
    vec2 coordinates = a_splatCoordinates.zw; //in [-1, 1]

    vec3 position = sampleBristle(u_positionsTexture, a_splatCoordinates.xy);
    vec3 previousPosition = sampleBristle(u_previousPositionsTexture, a_splatCoordinates.xy);

    if (position.z > u_zThreshold) {
        position = vec3(100000000.0, 1000000.0, 100000000.0);
        previousPosition = vec3(100000000.0, 1000000.0, 100000000.0);
    }

    vec2 planarPosition = position.xy;
    vec2 previousPlanarPosition = previousPosition.xy;

    vec2 mid = (planarPosition + previousPlanarPosition) * 0.5;
    

    float dist = distance(previousPlanarPosition.xy, planarPosition.xy);
    vec2 direction = (planarPosition - previousPlanarPosition) / dist;
    vec2 tangent = vec2(-direction.y, direction.x);


    vec2 finalPosition = mid + coordinates.x * direction * (dist * 0.5 + u_splatRadius) + coordinates.y * tangent * u_splatRadius;

    //finalPosition = mid + coordinates * u_splatRadius;
   

    v_previousPosition = previousPlanarPosition;
    v_position = planarPosition;
    v_quadPosition = finalPosition;


    v_coordinates = a_splatCoordinates.zw;

    gl_Position = vec4(-1.0 + 2.0 * (finalPosition - u_paintingPosition) / u_paintingDimensions, 0.0, 1.0);
    
#ifdef VELOCITY
    vec3 velocity = sampleBristle(u_velocitiesTexture, a_splatCoordinates.xy);
    vec3 previousVelocity = sampleBristle(u_previousVelocitiesTexture, a_splatCoordinates.xy);

    v_velocity = velocity.xy;
    v_previousVelocity = previousVelocity.xy;
#endif

}
