// The theatres. Everything that makes one place different from another lives here: the shape of the land,
// the light, the ground colours, the names, and who is fighting over it.
const N5 = (hq, power, f1, f2, port, ...d) => ({ infra: [hq, power, f1, f2, port], dist: d });
export const FAC = {
  av: { G: 'Brandt', bloc: 'w', name: 'Averra', tag: 'Averra', them: 'Averran', V: 'Varga', O: 'Oren', D: 'Dren' },
  ka: { G: 'Toma', bloc: 'e', name: 'Karsun', tag: 'Karsun', them: 'Karsun', V: 'Ilse', O: 'Marek', D: 'Varga' },
  us: { G: 'Cole', bloc: 'w', name: 'United States', tag: 'US', them: 'American', V: 'Reyes', O: 'Hale', D: 'Volkov' },
  ru: { G: 'Zorin', bloc: 'e', name: 'Russia', tag: 'Russia', them: 'Russian', V: 'Sokolova', O: 'Petrov', D: 'Mercer' },
  il: { G: 'Levi', bloc: 'w', name: 'Israel', tag: 'Israel', them: 'Israeli', V: 'Shani', O: 'Amit', D: '' },
  hm: { bloc: 'i', name: 'Hamas', tag: 'Hamas', them: 'Hamas', V: '', O: '', D: '' },
  ax: { bloc: 'i', name: 'IRGC and Houthi crews', tag: 'IRGC', them: 'Enemy', V: '', O: '', D: '' },
  fr: { G: 'Sorrel', bloc: 'i', name: 'The Front', tag: 'Front', them: 'Front', V: 'Rook', O: 'Ansa', D: 'Varga' },
};
// The open sea, for the nation mode: six islands thrown down from a seed, in one of four climates.
export const CLIMES = { ice: 'bering', green: 'strait', dust: 'sidra', palm: 'florida' };
export const isleMap = (seed, clime) => { const B = MAPS[CLIMES[clime] || 'bering']; return { ...B, ...MAPS.isles, seed, clime, camo: B.camo, story: 0, army: 0, highway: 0, neck: 0, mesa: 0, dunes: 0, islands: null, cross: [], fields: [], nf: 0, turb: 0, props: {}, trees: { ...B.trees, n: { ice: 330, green: 420, dust: 150, palm: 380 }[clime] || 330 }, aurora: B.aurora || 0, weather: B.weather, fog: B.fog || [1, 1, 1, .00062], coast: { base: 14, amp: 0, f: .01 }, land: 0 }; };
export const MAPS = {
  isles: { name: 'Open Sea', where: 'Six nations', d: 'Six islands, six flags, one winner.', teams: ['av', 'ka'], isles: 6, hid: 1, tall: 0, dz: 0, sym: 'rot', hill: 0, hf: .01, back: [0, 0], low: 3.6, names: { av: N5('a', 'b', 'c', 'd', 'e'), ka: N5('a', 'b', 'c', 'd', 'e') } },
  strait: {
    name: 'The Strait', where: 'Averra and Karsun', d: 'Two made-up countries and the story that goes with them. Green coast, dense cities, narrow water.', teams: ['av', 'ka'], story: 1,
    coast: { base: 118, amp: 70, f: .008 }, hill: 40, hf: .0105, back: [32, 120], low: 3.6, sym: 'rot', dz: 0, tall: 1,
    names: { av: N5('Command HQ', 'Power plant', 'East works', 'South works', 'Fuel port', 'Harbour Quarter', 'Old Town', 'Midtown', 'Westgate', 'Hillcrest'), ka: N5('War Ministry', 'Kresh power station', 'Plant No. 3', 'Plant No. 9', 'Tarsk oil terminal', 'Tarsk Docks', 'Vekhin', 'Central Tarsk', 'Ostrova', 'Lower Kresh') },
    ground: { g0: [.17, .20, .065], g1: [.33, .29, .12], g2: [.10, .145, .045], dirt: [.30, .225, .13], r0: [.23, .215, .19], r1: [.36, .33, .28], sand: [.52, .43, .28], wet: [.20, .17, .115] }, snow: 0, water: [[.018, .16, .17], [.006, .045, .07]], ice: 0,
    fields: ['#8a8a48', '#a59a56', '#6f7d3c', '#7a6a40', '#93924a', '#5f7038', '#b0a262'], nf: 90, park: '#5d7038', pave: '#7d786c', trees: { n: 1100, mix: 'temperate' }, roof: [[.36, .15, .09], [.46, .24, .15]], props: { farm: 9, wtower: 2, mast: 3 }, turb: 5, sun: 1, camo: 'green',
    army: 1, line: 'strait', cross: [{ x: -70, kind: 'bridge', name: 'west bridge', hp: 720, st: 1 }, { x: 262, kind: 'bridge', name: 'east bridge', hp: 720, st: 1 }],
  },
  bering: {
    name: 'Bering Strait', where: 'Alaska and Chukotka', d: 'Eighty kilometres of ice water between two superpowers. Low sun, long nights, nowhere to hide on the snow.', teams: ['us', 'ru'],
    coast: { base: 136, amp: 120, f: .0105 }, hill: 78, hf: .0125, back: [60, 210], low: 4.2, sym: 'rot', dz: 26, tall: .28, islands: [[62, 30, 40, 9], [-58, -34, 46, 11]],
    names: { us: N5('Alaskan Command', 'Nome power plant', 'Teller depot', 'Kougarok works', 'Nome harbor', 'Nome', 'Teller', 'Port Clarence', 'Wales', 'White Mountain'), ru: N5('Chukotka Command', 'Bilibino power station', 'Plant No. 14', 'Plant No. 22', 'Provideniya harbour', 'Provideniya', 'Lavrentiya', 'Egvekinot', 'Uelen', 'Lorino') },
    ground: { g0: [.60, .64, .69], g1: [.70, .73, .77], g2: [.44, .46, .46], dirt: [.34, .31, .27], r0: [.20, .20, .21], r1: [.34, .34, .35], sand: [.42, .41, .40], wet: [.17, .175, .18] }, snow: 1, water: [[.03, .13, .16], [.008, .035, .055]], ice: 1,
    fields: [], nf: 0, park: '#c4cad0', pave: '#8d9196', trees: { n: 420, mix: 'arctic' }, roof: [[.16, .22, .30], [.36, .13, .11]], pal: [[0xb5a48c, 0x8fa3ad, 0xa8574a, 0xc7c2b4, 0x6f8a7a, 0xd6c48e], [0x9aa0a2, 0xb3aea2, 0x87949c, 0xa58f7c, 0xc2bfb6, 0x7d8a90], [0x8f9a9e, 0x9aa5a8, 0xa5a59e, 0x7f8c92, 0x9b958a]], props: { radome: 5, wtower: 1, mast: 4, tanks: 5 }, turb: 3, sun: .62, aurora: 1, weather: 'snow', camo: 'snow', fog: [.98, 1.03, 1.1, .00085],
    army: 1, line: 'strait', cross: [{ x: -214, kind: 'ice', name: 'west ice road', hp: 420, st: 1 }, { x: 214, kind: 'ice', name: 'east ice road', hp: 420, st: 1 }],
  },
  baltic: {
    name: 'Suwałki Gap', where: 'Poland, Lithuania and Kaliningrad', d: 'No sea to hide behind. One river is all that separates you, so everything arrives sooner. Ships only have the bay in the west.', teams: ['us', 'ru'],
    coast: { base: 19, amp: 22, f: .012, bay: [-130, -250, 128] }, hill: 26, hf: .009, back: [6, 34], low: 4.4, sym: 'mir', dz: -34, tall: .5, portx: -214,
    names: { us: N5('NATO Corps HQ', 'Alytus power plant', 'Augustów works', 'Olita works', 'Bay terminal', 'Suwałki', 'Sejny', 'Marijampolė', 'Kalvarija', 'Augustów'), ru: N5('Baltic Command', 'Svetly power station', 'Plant No. 820', 'Yantar works', 'Baltiysk docks', 'Gusev', 'Nesterov', 'Chernyakhovsk', 'Sovetsk', 'Ozyorsk') },
    ground: { g0: [.20, .185, .06], g1: [.35, .27, .10], g2: [.135, .135, .045], dirt: [.27, .20, .12], r0: [.22, .21, .19], r1: [.33, .31, .28], sand: [.44, .38, .26], wet: [.17, .15, .10] }, snow: 0, water: [[.05, .10, .085], [.014, .04, .042]], ice: 0,
    fields: ['#a08a44', '#b99a4c', '#8a7a3a', '#75603a', '#9c8f4a', '#6e6a36', '#c2a65a', '#5e4a30'], nf: 150, park: '#7d7434', pave: '#7a746a', trees: { n: 1500, mix: 'autumn' }, roof: [[.38, .14, .08], [.50, .22, .13]], pal: [[0xc9b08e, 0xb5674a, 0xd8cbb2, 0xa8583f, 0xc8a070, 0xd9d2c2], [0xa35c44, 0x9a948c, 0xb8ab98, 0x94503c, 0xa37d68, 0xc2bcae], [0x8f9a9e, 0x77858c, 0xa5a59e, 0x6b7780, 0x9b958a]], props: { farm: 14, wtower: 3, mast: 3 }, turb: 6, sun: .8, weather: 'rain', camo: 'green', fog: [1, 1, .97, .00085],
    army: 1, line: 'river', cross: [{ x: 96, kind: 'river', name: 'Sejny crossing', hp: 300, st: 0 }, { x: 262, kind: 'river', name: 'east crossing', hp: 300, st: 0 }, { x: -62, kind: 'river', name: 'west crossing', hp: 300, st: 0 }],
  },
  florida: {
    name: 'Florida Straits', where: 'The Keys and Cuba', d: 'Nineteen sixty-two, if nobody had blinked. Wide warm water, low islands, and a lot of room for ships.', teams: ['us', 'ru'],
    coast: { base: 158, amp: 78, f: .0095 }, hill: 14, hf: .009, back: [4, 26], low: 2.6, sym: 'rot', dz: 44, tall: .8, islands: [[-150, 58, 34, 4.4], [-30, 74, 28, 4], [118, 52, 38, 4.8], [235, 70, 26, 4], [150, -58, 34, 4.4], [30, -74, 28, 4], [-118, -52, 38, 4.8], [-235, -70, 26, 4]],
    names: { us: N5('Southern Command', 'Keys power plant', 'Homestead depot', 'Boca works', 'Truman Annex', 'Key West', 'Marathon', 'Islamorada', 'Big Pine', 'Homestead'), ru: N5('Group of Forces HQ', 'Matanzas power station', 'Mariel works', 'Artemisa depot', 'Mariel harbour', 'Mariel', 'Cárdenas', 'Matanzas', 'Varadero', 'Jagüey') },
    ground: { g0: [.13, .22, .055], g1: [.27, .30, .10], g2: [.075, .155, .04], dirt: [.30, .29, .15], r0: [.42, .39, .33], r1: [.56, .53, .46], sand: [.80, .73, .58], wet: [.46, .42, .32] }, snow: 0, water: [[.05, .42, .40], [.008, .12, .20]], ice: 0,
    fields: ['#6d8a3a', '#8a9a48', '#5c7a34', '#a09a56', '#7d9040'], nf: 60, park: '#4f7a34', pave: '#a39c8c', trees: { n: 1200, mix: 'tropic' }, roof: [[.52, .22, .13], [.62, .33, .22]], pal: [[0xf0d8b0, 0x9fd0cc, 0xf0b8a0, 0xf6efe0, 0xe8c878, 0xb8d8b0], [0xe8dcc4, 0xd8a890, 0xa8c8cc, 0xf0e8d8, 0xd8c08c, 0xc8d4c0], [0xd8d8d0, 0xb0c4c8, 0xe0d8c8, 0x9fb4ba, 0xc8c0b0]], props: { farm: 4, wtower: 2, mast: 2, light: 1 }, turb: 0, sun: 1.05, camo: 'jungle', fog: [.96, 1.02, 1.04, .00058],
    portx: 236, army: 1, line: 'straits', cross: [{ x: -134, kind: 'cause', name: 'west causeway', hp: 560, st: 1 }, { x: 134, kind: 'cause', name: 'east causeway', hp: 560, st: 1 }],
  },
  sidra: {
    name: 'Gulf of Sidra', where: 'The Libyan coast', d: 'Two expeditionary forces glaring at each other across the gulf. Open sand, long sight lines, and dust on everything.', teams: ['us', 'ru'],
    coast: { base: 128, amp: 46, f: .006 }, hill: 30, hf: .010, back: [26, 96], low: 3.2, sym: 'rot', dz: 6, tall: .55, dunes: 7, mesa: 1,
    names: { us: N5('Expeditionary HQ', 'Marsa power plant', 'North refinery', 'South refinery', 'Marsa tanker port', 'Marsa Town', 'Bir Salim', 'Al Wadi', 'Ras Harun', 'Old Fort'), ru: N5('Expeditionary HQ', 'Zawra power station', 'East refinery', 'West refinery', 'Zawra tanker port', 'Zawra', 'Ain Jalut', 'Al Khatib', 'Qasr Dun', 'Tell Amar') },
    ground: { g0: [.50, .37, .20], g1: [.60, .46, .27], g2: [.43, .31, .165], dirt: [.40, .28, .16], r0: [.36, .25, .155], r1: [.50, .37, .24], sand: [.66, .54, .36], wet: [.34, .27, .18] }, snow: 0, water: [[.03, .30, .30], [.006, .085, .14]], ice: 0,
    fields: ['#7d7a3c', '#8f8646'], nf: 16, park: '#8f7c4e', pave: '#a08c6a', trees: { n: 300, mix: 'desert' }, roof: [[.52, .42, .29], [.60, .50, .37]], flat: 1, deck: [[.44, .36, .26], [.56, .47, .34]], pal: [[0xd8bd92, 0xcaa878, 0xe4d2b0, 0xc09a6c, 0xdcc8a4, 0xefe4cc], [0xd2ba92, 0xc4a67c, 0xe0ceac, 0xb89468, 0xcfb488, 0xe8dcc4], [0xc8bca4, 0xb4a488, 0xd4c8b0, 0x9c9484, 0xbfae90]], props: { pump: 12, tanks: 6, mast: 3, wtower: 1 }, turb: 0, sun: 1.1, camo: 'desert', fog: [1.05, .98, .85, .00095],
    army: 1, line: 'border', neck: 306, cross: [{ x: 362, kind: 'road', name: 'coast road', half: 46, st: 1 }],
  },
};
// ---- lopsided wars ----
Object.assign(MAPS, {
  highlands: {
    name: 'The Highlands', where: 'Averra against the Front', d: 'A made-up guerrilla war in the mountains, and you can fight it from either side. The army has the money. The Front has tunnels, pickups and nothing to lose.', teams: ['av', 'fr'], land: 1, own: 1,
    coast: { base: 40, amp: 0, f: .008 }, hill: 74, hf: .0092, back: [40, 150], low: 4, sym: 'mir', dz: -30, tall: .3, hubs: [[104, 196], [-96, 128], [166, 318], [-6, 410], [-236, 300]],
    names: { av: N5('Command HQ', 'Hydro station', 'Mill Town works', 'Quarry works', 'Rail depot', 'Fort Hale', 'Millbrook', 'Stonebridge', 'Westfield', 'Lakeside'), fr: N5('Sawmill hub', 'Quarry hub', 'Chapel hub', 'High Pass hub', 'Old Mine hub', 'Kestrel Bend', 'Dunmore', 'Three Bridges', 'Hollow', 'Upper Dunmore') },
    ground: { g0: [.12, .17, .06], g1: [.24, .25, .10], g2: [.07, .115, .04], dirt: [.25, .20, .13], r0: [.21, .21, .20], r1: [.36, .36, .35], sand: [.42, .36, .25], wet: [.18, .16, .11] }, snow: 0, water: [[.03, .12, .12], [.01, .05, .06]], ice: 0,
    fields: ['#7a8a44', '#8a8a4a', '#5f7038', '#6f7d3c'], nf: 40, park: '#5d7038', pave: '#7d786c', trees: { n: 1900, mix: 'temperate' }, roof: [[.20, .21, .23], [.34, .16, .11]], pal: [[0xb8a488, 0x9a8468, 0xcfc4ac, 0xa88468, 0x8c7a62, 0xd2c8b4], [0xa9a399, 0x9a948c, 0xb8ab98, 0x8b8f8d, 0xa37d68, 0xc2bcae], [0x8f9a9e, 0x77858c, 0xa5a59e, 0x6b7780, 0x9b958a]], props: { farm: 9, wtower: 2, mast: 3 }, turb: 0, sun: .85, weather: 'rain', camo: 'green', fog: [.98, 1, 1, .0009],
    army: 1, line: 'ridge', cross: [{ x: -218, kind: 'road', name: 'Old Mine road', half: 60, st: 1 }, { x: 24, kind: 'road', name: 'Chapel road', half: 60, st: 1 }, { x: 246, kind: 'road', name: 'Quarry road', half: 60, st: 1 }],
    eco: { fr: [250, 1.1, .37], b_fr: [160, .53, .5], av: [1.15, 1.1, .7], b_av: [.7, .525, 1.3] },
  },
  gaza: {
    name: 'Gaza border', where: 'Israel against Hamas', d: 'Rocket barrages from crews who fire, drop into a tunnel and come up somewhere else. Hold until the clock runs out, or find and collapse all five tunnel hubs. Homes are close to everything, and hitting them costs you the war.', teams: ['il', 'hm'], play: [0], land: 1, sea: -318, own: 1, mode: 'hold',
    coast: { base: 40, amp: 0, f: .008 }, hill: 16, hf: .009, back: [6, 26], low: 4, sym: 'mir', dz: -26, tall: .5, hubs: [[108, 212], [-92, 126], [162, 330], [-10, 412], [-232, 300]],
    names: { il: N5('Southern Command', 'Coast power plant', 'Northern works', 'Desert works', 'Logistics base', 'Sderot', 'Ashkelon', 'Netivot', 'Zikim', 'Ofakim'), hm: N5('Tunnel hub', 'Tunnel hub', 'Tunnel hub', 'Tunnel hub', 'Tunnel hub', 'Eastern district', 'Central district', 'Southern district', 'Shore district', 'Far district') },
    ground: { g0: [.36, .30, .16], g1: [.46, .37, .21], g2: [.25, .25, .10], dirt: [.42, .32, .20], r0: [.38, .31, .22], r1: [.50, .42, .31], sand: [.68, .57, .39], wet: [.36, .29, .19] }, snow: 0, water: [[.03, .26, .27], [.007, .085, .14]], ice: 0,
    fields: ['#8a9a48', '#a59a56', '#7d8f3e', '#b0a262', '#93924a'], nf: 70, park: '#7f8a4a', pave: '#938a78', trees: { n: 620, mix: 'desert' }, roof: [[.46, .30, .20], [.56, .40, .28]], flat: 1, deck: [[.42, .37, .30], [.55, .50, .42]], pal: [[0xd8ccb4, 0xc9bda4, 0xe4dcc8, 0xbfae92, 0xd2c4a8, 0xece6d8], [0xcfc4b0, 0xbdb09a, 0xdcd4c2, 0xb0a48e, 0xc8bca6, 0xe2dccc], [0xc8c0b0, 0xb0aa9c, 0xd2ccbe, 0x9a968c, 0xbab2a2]], props: { farm: 5, wtower: 3, mast: 3 }, turb: 0, sun: 1.08, camo: 'desert', fog: [1.05, 1, .92, .00085], wall: 1,
    army: 1, border: 1, line: 'border', posts: [-206, -78, 64, 214],
    eco: { hm: [150, .55, .3], il: [350, 1.1, .72] }, start: ['radar', 'irondome', 'irondome', 'hermes'],
  },
  hormuz: {
    name: 'Strait of Hormuz', where: 'US Navy against the IRGC and Houthi crews', d: 'Tankers have to get through. Bomb boats, drones and missiles from the backs of lorries will try to stop them. Bring enough ships home and you win. Lose five and nobody will insure the next one.', teams: ['us', 'ax'], play: [0], own: 1, mode: 'convoy',
    coast: { base: 132, amp: 84, f: .009 }, hill: 46, hf: .0115, back: [70, 190], low: 3.2, sym: 'rot', dz: 14, tall: .45, mesa: 1, islands: [[-196, -44, 34, 9], [70, -58, 30, 7], [268, -36, 30, 8]],
    names: { us: N5('Task Force HQ', 'Musandam power plant', 'Khasab depot', 'Air base stores', 'Khasab port', 'Khasab', 'Bukha', 'Dibba', 'Kumzar', 'Al Jeri'), ax: N5('Coastal Command', 'Bandar power station', 'Drone works', 'Missile works', 'Naval harbour', 'Harbour town', 'Old bazaar', 'Hill district', 'Palm shore', 'Upper town') },
    ground: { g0: [.42, .32, .20], g1: [.52, .41, .27], g2: [.35, .27, .175], dirt: [.37, .28, .18], r0: [.30, .235, .175], r1: [.45, .36, .27], sand: [.66, .55, .38], wet: [.34, .28, .19] }, snow: 0, water: [[.03, .30, .30], [.005, .085, .13]], ice: 0,
    fields: ['#7d7a3c'], nf: 8, park: '#8f7c4e', pave: '#9c8c70', trees: { n: 260, mix: 'desert' }, roof: [[.50, .42, .31], [.60, .52, .40]], flat: 1, deck: [[.46, .39, .30], [.58, .51, .41]], pal: [[0xe4dac4, 0xd0c0a0, 0xeee8da, 0xc4b08c, 0xdcd0b4, 0xf2ecdf], [0xd8ccb4, 0xc8b898, 0xe6dec8, 0xbcaa88, 0xd2c4a6, 0xeae2d0], [0xc8c4b8, 0xb0b4b4, 0xd8d4c8, 0x98a0a4, 0xc0b8a8]], props: { tanks: 5, mast: 4, radome: 1 }, turb: 0, sun: 1.12, camo: 'desert', fog: [1.04, 1, .93, .0009],
    army: 1, line: 'strait', cross: [{ x: -74, kind: 'ferry', name: 'west beach', st: 1 }, { x: 172, kind: 'ferry', name: 'east beach', st: 1 }],
    eco: { ax: [190, .85, .8], us: [250, 1.12, .8] }, start: ['radar', 'burke', 'cram', 'himars'], fleet: 'burke',
  },
});
// a road, a desert and something to shoot at
Object.assign(MAPS, { highway: { ...MAPS.sidra, hid: 1, name: 'A-10 highway', where: 'A made-up desert', d: '', teams: ['us', 'ru'], land: 1, sym: 'mir', dz: 74, tall: .3, bare: 1, army: 1, highway: 1, neck: 0, cross: null, dunes: 5, coast: { base: 40, amp: 0, f: .008 }, hill: 14, back: [20, 70], trees: { n: 150, mix: 'desert' }, props: { pump: 9, tanks: 3, mast: 4, pylon: 1 }, nf: 5 } });
// paint: [base, second, third] for each side in each kind of country
export const PAINT = {
  green: { fr: [0x6a5f44, 0x4c4a34, 0x34362a], il: [0x7d7a56, 0x5f5c40, 0x46462f], hm: [0x6d6a48, 0x55523a, 0x3d3d2a], ax: [0x8a7a52, 0x6a6242, 0x4c4a34], av: [0xbfa878, 0x8d7348, 0x5d5b3b], ka: [0x5a6440, 0x3b452c, 0x24281f], us: [0x6a6b46, 0x4a4630, 0x2a2c20], ru: [0x55613c, 0x3a4429, 0x5e5a42] },
  snow: { us: [0xdcdfdf, 0xb9bdbb, 0x7a7f78], ru: [0xd6dbd9, 0xaab3ad, 0x59655a] },
  jungle: { us: [0x5e6a42, 0x3d4a2c, 0x6d5c3c], ru: [0x4c5a36, 0x34412a, 0x24281c] },
  desert: { il: [0xc0ab84, 0xa08a62, 0x7f7a58], hm: [0xa8946c, 0x7f7050, 0x6a6a48], ax: [0xb79c6c, 0x8a7a50, 0x7a6a4a], av: [0xc8ab7c, 0xa88a5e, 0x8d7450], ka: [0xb79c6c, 0x7f7a4c, 0x8f6f48], us: [0xc8ab7c, 0xa88a5e, 0x8d7450], ru: [0xb79c6c, 0x7f7a4c, 0x8f6f48] },
};
