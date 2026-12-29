// Turns the shaders of web/ (GLSL) into WGSL while the page opens, so that both pages share one source and an effect
// that is added there is here too. It knows the part of GLSL that the game uses and says where it does not follow.
//   wgsl({ fragment, vertex, frame }) => { code, at: { uniform: { at, type, count } }, bytes }
// Browsers compile WGSL so strictly that the card may not join a * b + c into one step, nor turn a division by a number
// into a product, as it does by itself for WebGL. So that is written out here: fma, 1 / number, saturate.
// The uniforms lie together in one struct U; `at` says at which byte. frame: what gl_FragCoord is, an expression over `pos`.
const TYPE = { float: "f32", int: "i32", uint: "u32", bool: "bool", vec2: "vec2f", vec3: "vec3f", vec4: "vec4f", ivec2: "vec2i", ivec3: "vec3i", ivec4: "vec4i", uvec2: "vec2u", uvec3: "vec3u", uvec4: "vec4u", mat2: "mat2x2f", void: "", sampler2D: "texture_2d<f32>", usampler2D: "texture_2d<u32>", sampler3D: "texture_3d<f32>" };
const SCALARS = ["float", "int", "uint", "bool"], TILED = ["uNoise", "uTile", "uNet", "uLand"], CLOSE = ["uPix"];
// words that WGSL keeps for itself, and its functions that GLSL does not have
const TAKEN = new Set("active alias array as asm async atomic await become bitcast box break case cast catch class common compile const const_assert continue continuing default delete demote diagnostic discard do dyn else enable enum explicit export extends extern external f16 f32 false final finally fn for friend from get goto handle i32 if impl implements import in inline instanceof interface let loop macro match meta mod module move mut mutable namespace new nil noexcept null of operator override packed partial pass patch pixelfragment precise premerge private protected ptr public pub readonly ref regardless register requires require resource restrict return sampler select self set shared sizeof smooth static std struct super switch target template this throw trait true try type typedef typeid typename u32 union unless unsafe unsized use using var varying vec2f vec3f vec4f virtual volatile where while with writeonly yield saturate".split(" "));
const SAME = "abs acos asin ceil cos exp exp2 floor fract length log log2 normalize round sign sin sqrt tan dot cross".split(" "), SPREAD = "min max clamp mix step pow".split(" ");
const LEVELS = [["||"], ["&&"], ["|"], ["^"], ["&"], ["==", "!="], ["<", ">", "<=", ">="], ["<<", ">>"], ["+", "-"], ["*", "/", "%"]];
const size = t => SCALARS.includes(t) ? 1 : Number(t.at(-1)), base = t => SCALARS.includes(t) ? t : t[0] === "i" ? "int" : t[0] === "u" ? "uint" : "float", vec = (b, n) => n === 1 ? b : (b === "int" ? "ivec" : b === "uint" ? "uvec" : "vec") + n;
const HELP = [1, 2, 3, 4].map(n => { const T = TYPE[vec("float", n)]; return `fn x_ss${n}(a: ${T}, b: ${T}, x: ${T}) -> ${T} { return x_sm${n}(saturate((x - a) / (b - a))); }\nfn x_sm${n}(t: ${T}) -> ${T} { return t * t * fma(t, ${T}(-2.0), ${T}(3.0)); }\nfn x_mix${n}(a: ${T}, b: ${T}, t: ${T}) -> ${T} { return fma(b - a, t, a); }\nfn x_mod${n}(a: ${T}, b: ${T}) -> ${T} { return fma(-b, floor(a / b), a); }`; }).join("\n");

const short = v => { const s = String(Math.fround(v)); return /[.e]/.test(s) ? s : s + ".0"; };      // a number for a shader

function read(source) {
  const out = [], rule = /\s+|\/\/[^\n]*|\/\*[^]*?\*\/|#[^\n]*|(\d+\.\d*(?:e[+-]?\d+)?|\.\d+|\d+e[+-]?\d+|\d+u?)|([A-Za-z_]\w*)|(<<=|>>=|&&|\|\||<<|>>|[-+*\/%&|^=!<>]=|\+\+|--|.)/y;
  const names = new Map();      // #define NAME text
  while (rule.lastIndex < source.length) {
    const m = rule.exec(source), d = /^#define\s+(\w+)(\(?)\s*(.*)$/.exec(m[0].replace(/\s*\/\/.*$/, "")); if (d) { if (d[2]) throw Error("wgsl.js: no #define with values: " + m[0]); names.set(d[1], read(d[3])); continue; }
    if (m[2] && names.has(m[2])) { out.push(...names.get(m[2])); continue; }
    if (m[1]) out.push({ n: m[1] }); else if (m[2]) out.push({ w: m[2] }); else if (m[3]) out.push({ o: m[3] });
  }
  return out;
}

export function wgsl({ fragment, vertex, frame = "pos", first = "" }) {
  const uniforms = new Map(), textures = new Map(), used = new Set(), globals = [], functions = new Map(), bodies = [], outs = [], ins = [], varying = new Map(), parts = new Set(); let points = [];      // parts: uniforms that something is divided by
  for (const [source, stage] of [[vertex, "v"], [fragment, "f"]]) if (source) part(source, stage);

  function part(source, stage) {
    const T = read(source); let i = 0, scopes = [new Map()], pre = [], temps = 0, changed = null, returns = "";
    const is = s => T[i] && (T[i].o === s || T[i].w === s), take = s => { if (!is(s)) wrong(`"${s}" expected`); i++; }, may = s => is(s) && (i++, true);
    const wrong = text => { throw Error(`wgsl.js: ${text} at: ${T.slice(Math.max(0, i - 12), i + 6).map(t => t.n || t.w || t.o).join(" ")}`); };
    const word = () => T[i].w ? T[i++].w : wrong("a name expected"), name = n => TAKEN.has(n) ? n + "_x" : n;
    const known = n => { for (let k = scopes.length - 1; k >= 0; k--) if (scopes[k].has(n)) return scopes[k].get(n); return null; };
    const E = (s, t, more) => ({ s, t, ...more });

    // ---- expressions: s the text, t the type in GLSL, dear: calls something, so it is not worked out for nothing
    function expression() {
      const c = level(0); if (!may("?")) return c;
      const mine = pre; pre = []; const a = expression(), pa = pre; take(":"); pre = []; const b = expression(), pb = pre; pre = mine;
      if (!a.dear && !b.dear && !pa.length && !pb.length) return E(`select(${b.s}, ${a.s}, ${c.s})`, a.t, { dear: c.dear });
      const t = "x_t" + temps++; pre.push(`var ${t}: ${TYPE[a.t]}; if (${c.s}) { ${pa.join(" ")} ${t} = ${a.s}; } else { ${pb.join(" ")} ${t} = ${b.s}; }`);
      return E(t, a.t);
    }
    function level(n) {
      if (n === LEVELS.length) return unary();
      let a = level(n + 1);
      while (T[i]?.o && LEVELS[n].includes(T[i].o)) {
        const o = T[i++].o; let b = level(n + 1), t = a.t; if (n > 1 && n < 5 && size(a.t) > size(b.t)) b = E(`${TYPE[a.t]}(${b.s})`, a.t, { dear: b.dear });
        const plain = base(a.t) === "float" && base(b.t) === "float" && a.t !== "mat2" && b.t !== "mat2", dear = { dear: a.dear || b.dear };
        const times = n === 9 && plain && (o === "*" || o === "/" && (!!b.num || b.uniform)); if (times && o === "/") b = b.uniform ? (parts.add(b.uniform), E("x_per_" + b.uniform, b.t)) : E(short(1 / b.num), "float");
        if (times) { const by = [a, b]; a = E(`(${a.s} * ${b.s})`, size(a.t) > size(b.t) ? a.t : b.t, { ...dear, by }); continue; }
        if (n === 8 && plain && (a.by || b.by)) { a = join(a, o, b, dear); continue; }
        if (n === 0 || n === 1 || n === 5 || n === 6) t = "bool"; else if (a.t === "mat2" && b.t !== "float") t = b.t; else if (size(b.t) > size(a.t)) t = b.t;
        a = E(n === 7 ? `(${a.s} ${o} u32(${b.s}))` : `(${a.s} ${o} ${b.s})`, t, { dear: a.dear || b.dear });
      }
      return a;
    }
    // a + b where one of them is a product
    function join(a, o, b, dear) {
      const n = Math.max(size(a.t), size(b.t)), S = x => spread(x, n), less = o === "-", f = b.by ? `fma(${less ? "-" : ""}${S(b.by[0])}, ${S(b.by[1])}, ${S(a)})` : `fma(${S(a.by[0])}, ${S(a.by[1])}, ${less ? "-" : ""}${S(b)})`;
      return E(f, vec("float", n), dear);
    }
    function unary() {
      if (may("-")) { const a = unary(); return E(`(-${a.s})`, a.t, { dear: a.dear, num: a.num === undefined ? undefined : -a.num }); }
      if (may("+")) return unary();
      if (may("!")) { const a = unary(); return E(`(!${a.s})`, "bool", { dear: a.dear }); }
      return after(first_());
    }
    function after(a) {
      for (;;) {
        if (may(".")) { const f = word(); a = E(`${a.s}.${f}`, vec(base(a.t), f.length), { dear: a.dear, root: a.root, from: a, parts: f }); }
        else if (may("[")) { const k = expression(); take("]"); a = E(`${a.s}[${k.s}]`, a.many ? a.t : base(a.t), { dear: a.dear, root: a.root }); }
        else return a;
      }
    }
    function first_() {
      const t = T[i++];
      if (t.n) return /u$/.test(t.n) ? E(t.n, "uint") : /[.e]/.test(t.n) ? E(t.n, "float", { num: Number(t.n) }) : E(t.n, "int");
      if (t.o === "(") { const a = expression(); take(")"); return E(`(${a.s})`, a.t, { dear: a.dear, num: a.num, by: a.by }); }
      if (!t.w) { i--; wrong("a value expected"); }
      if (t.w === "true" || t.w === "false") return E(t.w, "bool");
      if (may("(")) { const list = []; while (!is(")")) { list.push(expression()); may(","); } i++; return call(t.w, list); }
      const v = known(t.w); if (v) return E(v.s, v.t, { root: t.w });
      if (textures.has(t.w)) { used.add(t.w); return E(t.w, textures.get(t.w)); }
      if (t.w === "uGo") return E("1", "int");      // always 1, for the compilers of WebGL only
      if (uniforms.has(t.w)) { const u = uniforms.get(t.w); return E("U." + t.w, u.type, { many: u.count, uniform: base(u.type) === "float" && !u.count && t.w }); }
      const g = globals.find(g => g.name === t.w); if (g) return E(name(t.w), g.type, { root: t.w });
      if (t.w === "gl_FragCoord" || t.w === "gl_Position") return E(t.w, "vec4");
      i--; wrong(`"${t.w}" is not known`);
    }
    const spread = (a, n) => size(a.t) === n ? a.s : `${TYPE[vec(base(a.t), n)]}(${a.s})`;
    function call(f, a) {
      const dear = { dear: true };
      if (f in TYPE) {
        if (f === "mat2") return E(`mat2x2f(${a.map(x => x.s).join(", ")})`, f);
        const b = base(f), n = size(f), cast = x => base(x.t) === b ? x.s : `${TYPE[vec(b, size(x.t))]}(${x.s})`, calls = { dear: a.some(x => x.dear) };
        if (a.length === 1 && size(a[0].t) > n) return E(n === 1 ? `${TYPE[f]}(${a[0].s}.x)` : `${TYPE[f]}(${a[0].s}.${"xyzw".slice(0, n)})`, f, calls);
        return E(`${TYPE[f]}(${a.map(cast).join(", ")})`, f, calls);
      }
      const way = () => { const s = TILED.includes(a[0].s) ? "tiled" : CLOSE.includes(a[0].s) ? "nearest" : "linear"; used.add(s); return s; };
      if (f === "textureLod") return E(`textureSampleLevel(${a[0].s}, ${way()}, ${a[1].s}, ${a[2].s})`, "vec4", dear);
      if (f === "texelFetch") return E(`textureLoad(${a[0].s}, ${a[1].s}, ${a[2].s})`, a[0].t[0] === "u" ? "uvec4" : "vec4", dear);
      if (functions.has(f)) { const g = functions.get(f); return E(`${name(f)}(${a.map(x => x.s).join(", ")})`, g, dear); }
      const n = Math.max(...a.map(x => size(x.t))), t = vec(base(a[0].t), n), all = a.map(x => spread(x, n)).join(", "), calls = { dear: a.some(x => x.dear) };
      if (f === "atan") return E(a.length > 1 ? `atan2(${all})` : `atan(${all})`, t, calls);
      if (f === "smoothstep" && a[0].num !== undefined && a[1].num !== undefined) { const k = 1 / (a[1].num - a[0].num), T = TYPE[t], w = v => n === 1 ? short(v) : `${T}(${short(v)})`; return E(`x_sm${n}(saturate(fma(${spread(a[2], n)}, ${w(k)}, ${w(-a[0].num * k)})))`, t, calls); }
      if (f === "clamp" && a[1].num === 0 && a[2].num === 1) return E(`saturate(${a[0].s})`, a[0].t, calls);
      if (f === "floatBitsToUint") return E(`bitcast<${TYPE[vec("uint", n)]}>(${a[0].s})`, vec("uint", n), calls);
      if (f === "mix") return E(`x_mix${n}(${all})`, t, calls);
      if (f === "smoothstep") return E(`x_ss${n}(${all})`, t, calls);
      if (f === "mod") return E(`x_mod${n}(${all})`, t, calls);
      if (f === "dFdx" || f === "dFdy") return E(`${f === "dFdx" ? "dpdx" : "dpdy"}(${all})`, t, calls);
      if (SAME.includes(f)) return E(`${f}(${a.map(x => x.s).join(", ")})`, f === "length" || f === "dot" ? base(a[0].t) : a[0].t, calls);
      if (SPREAD.includes(f)) return E(`${f}(${all})`, t, calls);
      wrong(`no function "${f}"`);
    }

    // ---- statements
    const flush = s => { const all = pre.join(" "); pre = []; return all + (all ? " " : "") + s; };
    const note = a => { if (a.root) changed?.add(a.root); };
    function simple() {      // a declaration, an assignment or a call; several with commas
      if (T[i].w in TYPE && T[i + 1]?.w || is("const")) {
        may("const"); const t = word(); let all = "";
        do { const n = word(); let s = `var ${name(n)}: ${TYPE[t]}`; if (may("=")) s += ` = ${expression().s}`; all += flush(s + "; "); scopes.at(-1).set(n, { s: name(n), t }); } while (may(","));
        return all;
      }
      let all = ""; do { all += one(); } while (may(",")); return all;
    }
    function one() {
      const a = unary(), o = T[i]?.o;
      if (may("++") || may("--")) { note(a); return `${a.s} ${o[0]}= 1; `; }
      if (!o || !/^([-+*\/%&|^]?=)$/.test(o)) return flush(`${a.dear ? "_ = " : ""}${a.s}; `);
      i++; note(a); const b = expression(); if (/^[-+*\/%&|^]?=$/.test(T[i]?.o || "")) wrong("one assignment at a time");
      if (a.parts?.length > 1) { const t = "x_t" + temps++; return flush(`{ let ${t} = ${o === "=" ? b.s : `${a.s} ${o[0]} ${b.s}`}; ${[...a.parts].map((p, k) => `${a.from.s}.${p} = ${t}.${"xyzw"[k]};`).join(" ")} } `); }
      if ((o === "+=" || o === "-=") && b.by && base(a.t) === "float") return flush(`${a.s} = ${join(a, o[0], b).s}; `);
      return flush(`${a.s} ${o} ${b.s}; `);
    }
    const inner = f => { scopes.push(new Map()); const s = f(); scopes.pop(); return s; }, block = () => is("{") ? statement() : `{ ${inner(statement)} }`;
    function statement() {
      if (may(";")) return "";
      if (may("{")) return inner(() => { let s = "{\n"; while (!may("}")) s += statement() + "\n"; return s + "}"; });
      if (may("if")) { take("("); const c = expression(); take(")"); const head = flush(`if (${c.s}) `); let s = head + block(); if (may("else")) s += " else " + block(); return head.startsWith("if") ? s : `{ ${s} }`; }
      if (may("for")) return inner(() => {
        take("("); const start = is(";") ? "" : simple(); take(";"); const c = expression(); if (pre.length) wrong("too much in the head of a loop"); take(";"); const step = is(")") ? "" : simple().trim().replace(/;$/, ""); take(")");
        const first = start.trim(), alone = first.split(";").length === 2;      // the counter inside the head: only then the browser sees that the loop ends, and leaves out a guard of its own
        return alone ? `for (${first.replace(/;$/, "")}; ${c.s}; ${step}) ${block()}` : `{ ${start}for (; ${c.s}; ${step}) ${block()} }`;
      });
      if (may("return")) { const s = is(";") ? "return;" : flush(`return ${expression().s};`); take(";"); return s.startsWith("return") ? s : `{ ${s} }`; }
      for (const w of ["break", "continue", "discard"]) if (may(w)) { take(";"); return w + ";"; }
      const s = simple(); take(";"); return s;
    }

    // ---- the file
    const precisions = ["highp", "mediump", "lowp"];
    while (i < T.length) {
      if (may(";")) continue;
      if (may("precision")) { while (!may(";")) i++; continue; }
      if (may("layout")) { while (!may(")")) i++; }
      let flat = may("flat"); const kind = ["uniform", "in", "out", "const"].find(k => may(k)); flat ||= may("flat"); if (precisions.includes(T[i].w)) i++;
      const t = word();
      if (kind === "uniform") { do { const n = word(); let count = 0; if (may("[")) { count = Number(T[i++].n); take("]"); } if (t.includes("sampler")) textures.set(n, t); else uniforms.set(n, { type: t, count }); } while (may(",")); take(";"); continue; }
      if (kind === "in" || kind === "out") {
        do { const n = word(); if (stage === "v" && kind === "in") points.push({ name: n, type: t }); else if (stage === "v") varying.set(n, { type: t, flat }); else if (kind === "out") outs.push({ name: n, type: t }); if (!globals.some(g => g.name === n)) globals.push({ name: n, type: t, start: "" }); } while (may(",")); take(";"); continue;
      }
      const n = word();
      if (may("(")) {
        const params = []; while (!may(")")) { if (precisions.includes(T[i].w)) i++; const pt = word(), pn = word(); params.push({ t: pt, n: pn }); may(","); }
        const f = n === "main" ? "main_" + stage : n; functions.set(f, t); returns = t; changed = new Set(); pre = []; temps = 0;
        scopes.push(new Map(params.map(p => [p.n, { s: name(p.n), t: p.t }]))); const s = statement(); scopes.pop();
        bodies.push(`fn ${name(f)}(${params.map(p => `${name(p.n)}${changed.has(p.n) ? "_in" : ""}: ${TYPE[p.t]}`).join(", ")})${returns === "void" ? "" : " -> " + TYPE[returns]} {${params.filter(p => changed.has(p.n)).map(p => ` var ${name(p.n)} = ${name(p.n)}_in;`).join("")}${s.slice(1)}`); changed = null; continue;
      }
      let at = n; do { if (at === null) at = word(); globals.push({ name: at, type: t, start: may("=") ? " = " + expression().s : "" }); at = null; } while (may(",")); take(";");
    }
  }

  // ---- all together
  let bytes = 0; const at = {}, fields = [];
  for (const [n, u] of uniforms) { const s = size(u.type), align = s === 1 ? 4 : s === 2 ? 8 : 16; bytes = Math.ceil(bytes / align) * align; at[n] = { at: bytes, type: u.type, count: u.count }; bytes += (u.count || 1) * (u.count ? 16 : s * 4); fields.push(`${n}: ${u.count ? `array<${TYPE[u.type]}, ${u.count}>` : TYPE[u.type]}`); if (u.count && s !== 4) throw Error("wgsl.js: lists of vec4 only"); }
  bytes = Math.max(16, Math.ceil(bytes / 16) * 16); if (!fields.length) fields.push("none: vec4f");
  const samplers = ["linear", "tiled", "nearest"].filter(s => used.has(s)), vary = [...varying].map(([n, v], k) => ({ n, k, ...v }));
  let start = 0; const pull = points.map(p => { const s = size(p.type), from = start; start += s; return `${p.name} = ${s === 1 ? "" : TYPE[p.type]}(${Array.from({ length: s }, (_, k) => `corners[i * STEP + ${from + k}u]`).join(", ")});`; }).join(" ").replaceAll("STEP", start + "u");
  const per = [...parts].map(n => `x_per_${n} = 1.0 / U.${n}; `).join("");
  const V = vary.map(v => `@location(${v.k})${v.flat ? " @interpolate(flat)" : ""} ${v.n}: ${TYPE[v.type]}`).join(", ");
  const code = ["diagnostic(off, derivative_uniformity);", `struct Uniforms { ${fields.join(", ")} }`, "@use var<uniform> U: Uniforms;",
    ...[...textures].filter(([n]) => used.has(n)).map(([n, t]) => `@use var ${n}: ${TYPE[t]};`), ...samplers.map(s => `@use var ${s}: sampler;`), ...(vertex ? ["@use var<storage, read> corners: array<f32>;"] : []),
    "var<private> gl_FragCoord: vec4f; var<private> gl_Position: vec4f;", ...globals.map(g => `var<private> ${TAKEN.has(g.name) ? g.name + "_x" : g.name}: ${TYPE[g.type]}${g.start};`), ...[...parts].map(n => `var<private> x_per_${n}: ${TYPE[uniforms.get(n).type]};`), HELP, ...bodies,
    `struct Out { ${outs.map((o, k) => `@location(${k}) ${o.name}: ${TYPE[o.type]}`).join(", ")} }`,
    vertex ? `struct Between { @builtin(position) pos: vec4f, ${V} }\n@vertex fn vs(@builtin(vertex_index) i: u32) -> Between { ${pull} ${per}main_v(); return Between(vec4f((gl_Position.xy + 1.0) * U.uFit - 1.0, 0.0, 1.0) * vec4f(1.0, -1.0, 1.0, 1.0), ${vary.map(v => v.n).join(", ")}); }`
      : "@vertex fn vs(@builtin(vertex_index) i: u32) -> @builtin(position) vec4f { return vec4f(f32(i & 1u) * 4.0 - 1.0, f32(i >> 1u) * 4.0 - 1.0, 0.0, 1.0); }",
    `@fragment fn fs(${vertex ? "b: Between" : "@builtin(position) pos: vec4f"}) -> Out { ${vertex ? "let pos = b.pos; " + vary.map(v => `${v.n} = b.${v.n};`).join(" ") : ""} gl_FragCoord = ${frame}; ${per}${first} main_f(); return Out(${outs.map(o => o.name).join(", ")}); }`, ""].join("\n");
  return { code, at, bytes };
}
