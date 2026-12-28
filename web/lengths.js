// Not every drawing is as long as the animal it stands for: a bird sits aslant, a jellyfish is taller than wide.
// The numbers bring the drawn length to the real one; feelers, claws and arms do not count, as in the books. The
// engine has no animal shorter than 0.9 cells: a flea or a mite, which is smaller than that, is only drawn smaller.
const FILL = new Map([
  [0.46, "pulgao"],
  [0.56, "colembolo formiga_lava_pe"],
  [0.6, "mosca_fruta jatai"],
  [0.61, "acaro"],
  [0.64, "gorgulho"],
  [0.74, "cupim_subterraneo"],
  [0.82, "acara_bandeira"],
  [0.83, "cubomedusa opiliao"],
  [0.86, "mosquito dragao_folhado medusa_bussola mosquito_artico"],
  [0.9, "ovelhinha_mar patinador saltadora"],
  [0.91, "candiru traca"],
  [0.92, "joaninha"],
  [0.93, "esquilo cupim"],
  [1.1, "palhaco tilapia piau sardinha anchova arenque capelim linguado remora eremita lesma_mar mandarim ramirezi cromodoris cauri sauva mamangava formiga_leao tatuzinho caramujo_agua"],
  [1.11, "lambari cavala peixe_papagaio peixe_anjo peixe_cofre gobio_fogo borboleta_bicuda grama_real lemingue"],
  [1.12, "minhoca abelha neon perca bacalhau_polar sepia coridora saltador_lodo mato_grosso sepia_flamejante cecilia ourico_terra escaravelho abelha_orquidea minhocucu cobra_cega"],
  [1.13, "andorinha"],
  [1.14, "cirurgiao peixe_borboleta donzela cirurgiao_amarelo lanterna gatilho_picasso rodostomo dancarina_espanhola planaria"],
  [1.15, "piranha peixe_nuvens cigarra"],
  [1.16, "acara_disco peixe_pedra lula_vampira marisco ostra medusa_ovo pica_pau libelula efemera esfinge"],
  [1.18, "sabia medusa_imortal sanguessuga"],
  [1.19, "polvo polvo_aneis caranguejo_yeti estrela_sol dragao_azul polvo_mimico"],
  [1.2, "bem_te_vi"],
  [1.22, "beija_flor joao_barro mutuca"],
  [1.23, "bolacha_praia caranguejo_porcelana"],
  [1.25, "estrela estrela_azul"],
  [1.27, "peixe_machado caranguejo_boxeador tie_sangue"],
  [1.28, "ninfa_cigarra"],
  [1.3, "pardal martim_pescador morcego morcego_fruta morcego_pescador"],
  [1.32, "chama_mare vieira lulinha_havaiana canario"],
  [1.33, "cruza_bico codorna mariposa"],
  [1.35, "medusa borboleta monarca borboleta_coruja lagarta mariposa_seda lagarta_artica"],
  [1.37, "poliqueta_rio"],
  [1.39, "ourico_lapis chapim"],
  [1.42, "uirapuru"],
  [1.43, "nautilo"],
  [1.5, "enguia_jardim buraqueira coro"],
].flatMap(([k, names]) => names.split(" ").map(n => [n, k])));

// s: a species of the catalog; shape: what it looks like now. A larva has a drawing of its own.
export const fillOf = (s, shape = s.shape) => shape === s.shape ? FILL.get(s.key) || 1 : 1;

// The three ages, as in stage() of src/life/body.lych: young, grown, old.
export const AGES = ["Filhote", "Adulto", "Idoso"];
const LATE = new Set(["lizard", "snake", "turtle", "croc"]);
// How long one of that age is, against a grown one. Fish and reptiles grow all their life, others shrink a little.
export const lengthAt = (s, age) => age === 0 ? 0.79 : age === 2 ? s.group === "agua" || LATE.has(s.shape) ? 1.08 : 0.95 : 1;
