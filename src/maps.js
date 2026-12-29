// The theatres. Everything that makes one place different from another lives here: the shape of the land,
// the light, the ground colours, the names, and who is fighting over it.
const N5 = (hq, power, f1, f2, port, ...d) => ({ infra: [hq, power, f1, f2, port], dist: d });
export const FAC = {
  av: { bloc: 'w', name: 'Averra', tag: 'Averra', them: 'Averran', V: 'Varga', O: 'Oren', D: 'Dren' },
  ka: { bloc: 'e', name: 'Karsun', tag: 'Karsun', them: 'Karsun', V: 'Ilse', O: 'Marek', D: 'Varga' },
  us: { bloc: 'w', name: 'United States', tag: 'US', them: 'American', V: 'Reyes', O: 'Hale', D: 'Volkov' },
  ru: { bloc: 'e', name: 'Russia', tag: 'Russia', them: 'Russian', V: 'Sokolova', O: 'Petrov', D: 'Mercer' },
};
export const MAPS = {
  strait: {
    name: 'The Strait', where: 'Averra and Karsun', d: 'Two made-up countries and the story that goes with them. Green coast, dense cities, narrow water.', teams: ['av', 'ka'], story: 1,
    coast: { base: 118, amp: 70, f: .008 }, hill: 40, hf: .0105, back: [32, 120], low: 3.6, sym: 'rot', dz: 0, tall: 1,
    names: { av: N5('Command HQ', 'Power plant', 'East works', 'South works', 'Fuel port', 'Harbour Quarter', 'Old Town', 'Midtown', 'Westgate', 'Hillcrest'), ka: N5('War Ministry', 'Kresh power station', 'Plant No. 3', 'Plant No. 9', 'Tarsk oil terminal', 'Tarsk Docks', 'Vekhin', 'Central Tarsk', 'Ostrova', 'Lower Kresh') },
    ground: { g0: [.17, .20, .065], g1: [.33, .29, .12], g2: [.10, .145, .045], dirt: [.30, .225, .13], r0: [.23, .215, .19], r1: [.36, .33, .28], sand: [.52, .43, .28], wet: [.20, .17, .115] }, snow: 0, water: [[.018, .16, .17], [.006, .045, .07]], ice: 0,
    fields: ['#8a8a48', '#a59a56', '#6f7d3c', '#7a6a40', '#93924a', '#5f7038', '#b0a262'], nf: 90, park: '#5d7038', pave: '#7d786c', trees: { n: 1100, mix: 'temperate' }, roof: [[.36, .15, .09], [.46, .24, .15]], props: { farm: 9, wtower: 2, mast: 3 }, turb: 5, sun: 1, camo: 'green',
  },
  bering: {
    name: 'Bering Strait', where: 'Alaska and Chukotka', d: 'Eighty kilometres of ice water between two superpowers. Low sun, long nights, nowhere to hide on the snow.', teams: ['us', 'ru'],
    coast: { base: 136, amp: 120, f: .0105 }, hill: 78, hf: .0125, back: [60, 210], low: 4.2, sym: 'rot', dz: 26, tall: .28, islands: [[62, 30, 40, 9], [-58, -34, 46, 11]],
    names: { us: N5('Alaskan Command', 'Nome power plant', 'Teller depot', 'Kougarok works', 'Nome harbor', 'Nome', 'Teller', 'Port Clarence', 'Wales', 'White Mountain'), ru: N5('Chukotka Command', 'Bilibino power station', 'Plant No. 14', 'Plant No. 22', 'Provideniya harbour', 'Provideniya', 'Lavrentiya', 'Egvekinot', 'Uelen', 'Lorino') },
    ground: { g0: [.60, .64, .69], g1: [.70, .73, .77], g2: [.44, .46, .46], dirt: [.34, .31, .27], r0: [.20, .20, .21], r1: [.34, .34, .35], sand: [.42, .41, .40], wet: [.17, .175, .18] }, snow: 1, water: [[.03, .13, .16], [.008, .035, .055]], ice: 1,
    fields: [], nf: 0, park: '#c4cad0', pave: '#8d9196', trees: { n: 420, mix: 'arctic' }, roof: [[.16, .22, .30], [.36, .13, .11]], pal: [[0xb5a48c, 0x8fa3ad, 0xa8574a, 0xc7c2b4, 0x6f8a7a, 0xd6c48e], [0x9aa0a2, 0xb3aea2, 0x87949c, 0xa58f7c, 0xc2bfb6, 0x7d8a90], [0x8f9a9e, 0x9aa5a8, 0xa5a59e, 0x7f8c92, 0x9b958a]], props: { radome: 5, wtower: 1, mast: 4, tanks: 5 }, turb: 3, sun: .62, aurora: 1, weather: 'snow', camo: 'snow', fog: [.98, 1.03, 1.1, .00085],
  },
  baltic: {
    name: 'Suwałki Gap', where: 'Poland, Lithuania and Kaliningrad', d: 'No sea to hide behind. One river is all that separates you, so everything arrives sooner. Ships only have the bay in the west.', teams: ['us', 'ru'],
    coast: { base: 19, amp: 22, f: .012, bay: [-130, -250, 128] }, hill: 26, hf: .009, back: [6, 34], low: 4.4, sym: 'mir', dz: -34, tall: .5, portx: -214,
    names: { us: N5('NATO Corps HQ', 'Alytus power plant', 'Augustów works', 'Olita works', 'Bay terminal', 'Suwałki', 'Sejny', 'Marijampolė', 'Kalvarija', 'Augustów'), ru: N5('Baltic Command', 'Svetly power station', 'Plant No. 820', 'Yantar works', 'Baltiysk docks', 'Gusev', 'Nesterov', 'Chernyakhovsk', 'Sovetsk', 'Ozyorsk') },
    ground: { g0: [.20, .185, .06], g1: [.35, .27, .10], g2: [.135, .135, .045], dirt: [.27, .20, .12], r0: [.22, .21, .19], r1: [.33, .31, .28], sand: [.44, .38, .26], wet: [.17, .15, .10] }, snow: 0, water: [[.05, .10, .085], [.014, .04, .042]], ice: 0,
    fields: ['#a08a44', '#b99a4c', '#8a7a3a', '#75603a', '#9c8f4a', '#6e6a36', '#c2a65a', '#5e4a30'], nf: 150, park: '#7d7434', pave: '#7a746a', trees: { n: 1500, mix: 'autumn' }, roof: [[.38, .14, .08], [.50, .22, .13]], pal: [[0xc9b08e, 0xb5674a, 0xd8cbb2, 0xa8583f, 0xc8a070, 0xd9d2c2], [0xa35c44, 0x9a948c, 0xb8ab98, 0x94503c, 0xa37d68, 0xc2bcae], [0x8f9a9e, 0x77858c, 0xa5a59e, 0x6b7780, 0x9b958a]], props: { farm: 14, wtower: 3, mast: 3 }, turb: 6, sun: .8, weather: 'rain', camo: 'green', fog: [1, 1, .97, .00085],
  },
  florida: {
    name: 'Florida Straits', where: 'The Keys and Cuba', d: 'Nineteen sixty-two, if nobody had blinked. Wide warm water, low islands, and a lot of room for ships.', teams: ['us', 'ru'],
    coast: { base: 158, amp: 78, f: .0095 }, hill: 14, hf: .009, back: [4, 26], low: 2.6, sym: 'rot', dz: 44, tall: .8, islands: [[-150, 58, 34, 4.4], [-30, 74, 28, 4], [118, 52, 38, 4.8], [235, 70, 26, 4], [150, -58, 34, 4.4], [30, -74, 28, 4], [-118, -52, 38, 4.8], [-235, -70, 26, 4]],
    names: { us: N5('Southern Command', 'Keys power plant', 'Homestead depot', 'Boca works', 'Truman Annex', 'Key West', 'Marathon', 'Islamorada', 'Big Pine', 'Homestead'), ru: N5('Group of Forces HQ', 'Matanzas power station', 'Mariel works', 'Artemisa depot', 'Mariel harbour', 'Mariel', 'Cárdenas', 'Matanzas', 'Varadero', 'Jagüey') },
    ground: { g0: [.13, .22, .055], g1: [.27, .30, .10], g2: [.075, .155, .04], dirt: [.30, .29, .15], r0: [.42, .39, .33], r1: [.56, .53, .46], sand: [.80, .73, .58], wet: [.46, .42, .32] }, snow: 0, water: [[.05, .42, .40], [.008, .12, .20]], ice: 0,
    fields: ['#6d8a3a', '#8a9a48', '#5c7a34', '#a09a56', '#7d9040'], nf: 60, park: '#4f7a34', pave: '#a39c8c', trees: { n: 1200, mix: 'tropic' }, roof: [[.52, .22, .13], [.62, .33, .22]], pal: [[0xf0d8b0, 0x9fd0cc, 0xf0b8a0, 0xf6efe0, 0xe8c878, 0xb8d8b0], [0xe8dcc4, 0xd8a890, 0xa8c8cc, 0xf0e8d8, 0xd8c08c, 0xc8d4c0], [0xd8d8d0, 0xb0c4c8, 0xe0d8c8, 0x9fb4ba, 0xc8c0b0]], props: { farm: 4, wtower: 2, mast: 2, light: 1 }, turb: 0, sun: 1.05, camo: 'jungle', fog: [.96, 1.02, 1.04, .00058],
  },
  sidra: {
    name: 'Gulf of Sidra', where: 'The Libyan coast', d: 'Two expeditionary forces glaring at each other across the gulf. Open sand, long sight lines, and dust on everything.', teams: ['us', 'ru'],
    coast: { base: 128, amp: 46, f: .006 }, hill: 30, hf: .010, back: [26, 96], low: 3.2, sym: 'rot', dz: 6, tall: .55, dunes: 7, mesa: 1,
    names: { us: N5('Expeditionary HQ', 'Marsa power plant', 'North refinery', 'South refinery', 'Marsa tanker port', 'Marsa Town', 'Bir Salim', 'Al Wadi', 'Ras Harun', 'Old Fort'), ru: N5('Expeditionary HQ', 'Zawra power station', 'East refinery', 'West refinery', 'Zawra tanker port', 'Zawra', 'Ain Jalut', 'Al Khatib', 'Qasr Dun', 'Tell Amar') },
    ground: { g0: [.50, .37, .20], g1: [.60, .46, .27], g2: [.43, .31, .165], dirt: [.40, .28, .16], r0: [.36, .25, .155], r1: [.50, .37, .24], sand: [.66, .54, .36], wet: [.34, .27, .18] }, snow: 0, water: [[.03, .30, .30], [.006, .085, .14]], ice: 0,
    fields: ['#7d7a3c', '#8f8646'], nf: 16, park: '#8f7c4e', pave: '#a08c6a', trees: { n: 300, mix: 'desert' }, roof: [[.52, .42, .29], [.60, .50, .37]], flat: 1, deck: [[.44, .36, .26], [.56, .47, .34]], pal: [[0xd8bd92, 0xcaa878, 0xe4d2b0, 0xc09a6c, 0xdcc8a4, 0xefe4cc], [0xd2ba92, 0xc4a67c, 0xe0ceac, 0xb89468, 0xcfb488, 0xe8dcc4], [0xc8bca4, 0xb4a488, 0xd4c8b0, 0x9c9484, 0xbfae90]], props: { pump: 12, tanks: 6, mast: 3, wtower: 1 }, turb: 0, sun: 1.1, camo: 'desert', fog: [1.05, .98, .85, .00095],
  },
};
// paint: [base, second, third] for each side in each kind of country
export const PAINT = {
  green: { av: [0xbfa878, 0x8d7348, 0x5d5b3b], ka: [0x5a6440, 0x3b452c, 0x24281f], us: [0x6a6b46, 0x4a4630, 0x2a2c20], ru: [0x55613c, 0x3a4429, 0x5e5a42] },
  snow: { us: [0xdcdfdf, 0xb9bdbb, 0x7a7f78], ru: [0xd6dbd9, 0xaab3ad, 0x59655a] },
  jungle: { us: [0x5e6a42, 0x3d4a2c, 0x6d5c3c], ru: [0x4c5a36, 0x34412a, 0x24281c] },
  desert: { us: [0xc8ab7c, 0xa88a5e, 0x8d7450], ru: [0xb79c6c, 0x7f7a4c, 0x8f6f48] },
};
