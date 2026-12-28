// Podklad pod QR kódem, dočasný: sem přijde autorčina grafika
void main(){ vec2 p = uvp(); float h = .5 + .5*snoise(vec3(p*.85, uT*.05)), u = h*8., w = fwidth(u); float l = smoothstep(w*1.4, w*.4, abs(fract(u) - .5)); gl_FragColor = vec4(mix(c0, mix(c1, c4, .5), l*.8), 1.); }
