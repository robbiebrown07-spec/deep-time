import { CosmicMetrics, DataPoint, Milestone, StoryPhase, TabId } from '../types';

export const STORY_PHASES: StoryPhase[] = [
  // =========================================================================
  // TAB 1: TIMELINE OF THE UNIVERSE (13.8B years ago -> Present)
  // =========================================================================
  {
    id: 'uni-big-bang',
    tab: 'universe',
    startYearsAgo: 13_800_000_000,
    endYearsAgo: 13_799_620_000,
    eraName: 'The Big Bang & Cosmic Fog',
    superEra: 'Primordial Epoch',
    headline: 'Space, time, and light burst into existence.',
    summary:
      'Everything that will ever exist begins smaller than a speck of dust and expands faster than light. For 380,000 years, the newborn universe is a blinding, glowing fog too hot for atoms or stars to form.',
    wonderNote: 'Every atom inside your body was forged from the energy released in this single flash.',
    dominantLabel: 'Dominant Force',
    dominantForm: 'Superheated Plasma & Light',
    dominantIcon: 'singularity',
    definingTrait: 'Space itself stretches outward and cools enough for the first atoms',
    accentHex: '#f5d284',
  },
  {
    id: 'uni-dark-ages',
    tab: 'universe',
    startYearsAgo: 13_799_620_000,
    endYearsAgo: 13_600_000_000,
    eraName: 'The Cosmic Dark Ages',
    superEra: 'Primordial Epoch',
    headline: 'A vast, silent sea of drifting hydrogen.',
    summary:
      'As the fiery glow fades into darkness, the universe turns pitch black. No stars shine anywhere yet — only immense, invisible clouds of hydrogen and helium slowly pulled together by gravity.',
    wonderNote: 'For 200 million years, there was not a single point of starlight in the entire sky.',
    dominantLabel: 'Dominant Structure',
    dominantForm: 'Primordial Hydrogen Clouds',
    dominantIcon: 'plasma',
    definingTrait: 'Total darkness while gravity quietly gathers the seeds of future stars',
    accentHex: '#8d9bb5',
  },
  {
    id: 'uni-cosmic-dawn',
    tab: 'universe',
    startYearsAgo: 13_600_000_000,
    endYearsAgo: 13_200_000_000,
    eraName: 'Cosmic Dawn',
    superEra: 'Stelliferous Era',
    headline: 'The first giant stars shatter the dark.',
    summary:
      'Deep inside dense gas clouds, gravity crushes hydrogen until nuclear fire ignites. These first blue-white stars are monsters — hundreds of times bigger than our Sun — burning bright and exploding quickly to scatter the first heavy elements.',
    wonderNote: 'Those exploding first stars cooked the carbon, oxygen, and iron needed to make rocky planets.',
    dominantLabel: 'Dominant Structure',
    dominantForm: 'First Blue Supergiant Stars',
    dominantIcon: 'first-star',
    definingTrait: 'First starlight illuminates the cosmos and creates heavy elements',
    accentHex: '#7eb8ff',
  },
  {
    id: 'uni-first-galaxies',
    tab: 'universe',
    startYearsAgo: 13_200_000_000,
    endYearsAgo: 9_000_000_000,
    eraName: 'Age of Galaxies & Cosmic Noon',
    superEra: 'Stelliferous Era',
    headline: 'Billions of swirling cities of stars assemble.',
    summary:
      'Small star clusters collide and merge into majestic spiral galaxies, including a young Milky Way. Around 10 billion years ago — "Cosmic Noon" — the universe builds new stars ten times faster than it does today.',
    wonderNote: 'Today, there are roughly two trillion galaxies, each holding tens of billions of stars.',
    dominantLabel: 'Dominant Structure',
    dominantForm: 'Merging Spiral Galaxies',
    dominantIcon: 'galaxy',
    definingTrait: 'Peak star formation and the birth of our own Milky Way galaxy',
    accentHex: '#e6b96a',
  },
  {
    id: 'uni-solar-birth',
    tab: 'universe',
    startYearsAgo: 9_000_000_000,
    endYearsAgo: 4_540_000_000,
    eraName: 'Birth of Our Solar System',
    superEra: 'Galactic Maturity',
    headline: 'From recycled stardust, our Sun ignites.',
    summary:
      'Over four billion quiet years, galaxies mature and spread across expanding space. Then, 4.6 billion years ago, a cloud of stardust in one calm arm of the Milky Way collapses into a glowing disk — lighting our Sun and spinning rocky worlds around it.',
    wonderNote: 'Two-thirds of the universe’s entire history had already passed before Earth existed.',
    dominantLabel: 'Dominant Structure',
    dominantForm: 'Young Sun & Protoplanetary Disk',
    dominantIcon: 'solar-system',
    definingTrait: 'Recycled supernova dust forms our Sun and the planets',
    accentHex: '#f0a65b',
  },
  {
    id: 'uni-living-cosmos',
    tab: 'universe',
    startYearsAgo: 4_540_000_000,
    endYearsAgo: 0,
    eraName: 'The Expanding Cosmos',
    superEra: 'Present Cosmic Era',
    headline: 'A vast universe — and one living pale blue dot.',
    summary:
      'Galaxies drift ever farther apart as dark energy accelerates the expansion of space. Somewhere along an ordinary spiral arm of the Milky Way, one small blue planet quietly awakens with oceans, forests, and minds that look back up at the stars.',
    wonderNote: 'The observable universe now spans 93 billion light-years — zoom into Life on Earth to see our corner.',
    dominantLabel: 'Dominant Structure',
    dominantForm: '2 Trillion Galaxies in Expanding Space',
    dominantIcon: 'cosmos',
    definingTrait: 'Accelerating cosmic expansion and the quiet emergence of life on Earth',
    accentHex: '#63b5d6',
  },

  // =========================================================================
  // TAB 2: TIMELINE OF LIFE ON EARTH (4.54B years ago -> Present)
  // =========================================================================
  {
    id: 'life-hadean',
    tab: 'life',
    startYearsAgo: 4_540_000_000,
    endYearsAgo: 3_950_000_000,
    eraName: 'Hadean Eon',
    superEra: 'Molten Earth',
    headline: 'A glowing ball of lava slowly cools.',
    summary:
      'Newborn Earth is a violent, fiery world pounded by asteroids — one massive collision blasts away rock that forms our Moon. Over hundreds of millions of years, steam condenses into rain that falls for millennia, creating the first oceans.',
    wonderNote: 'Earth spent its first half-billion years completely lifeless, cooling under an orange sky.',
    dominantLabel: 'Dominant Life Form',
    dominantForm: 'None yet — Molten Rock & Steam',
    dominantIcon: 'volcano',
    definingTrait: 'Magma oceans harden, the Moon forms, and the first liquid seas appear',
    accentHex: '#e8764a',
  },
  {
    id: 'life-archean',
    tab: 'life',
    startYearsAgo: 3_950_000_000,
    endYearsAgo: 2_450_000_000,
    eraName: 'Archean Eon',
    superEra: 'Dawn of Life',
    headline: 'Tiny invisible cells spark life in dark seas.',
    summary:
      'Around warm underwater volcanic vents, chemistry crosses a miraculous threshold: the first microscopic cells begin copying themselves. For over a billion years, Earth is a quiet, green-tinted ocean world ruled entirely by bacteria.',
    wonderNote: 'If Earth’s history were a 24-hour day, life began by 4:00 AM — and stayed microscopic until 8:30 PM.',
    dominantLabel: 'Dominant Life Form',
    dominantForm: 'Single-Celled Microbes (Bacteria & Archaea)',
    dominantIcon: 'microbe',
    definingTrait: 'The origin of DNA, living cells, and the first seafloor microbial reefs',
    accentHex: '#4fa88d',
  },
  {
    id: 'life-oxygen',
    tab: 'life',
    startYearsAgo: 2_450_000_000,
    endYearsAgo: 1_800_000_000,
    eraName: 'Great Oxidation Event',
    superEra: 'Proterozoic Eon',
    headline: 'Sunlight-eating microbes fill the sky with oxygen.',
    summary:
      'Blue-green bacteria learn to drink sunlight and breathe out oxygen. That fresh gas rusts the iron in the oceans — turning the seas deep blue — and transforms Earth’s air into the breathable atmosphere that makes animals possible.',
    wonderNote: 'Oxygen was actually toxic to most early microbes, triggering Earth’s very first ecological revolution.',
    dominantLabel: 'Dominant Life Form',
    dominantForm: 'Photosynthetic Cyanobacteria',
    dominantIcon: 'cyanobacteria',
    definingTrait: 'Photosynthesis fills the oceans and sky with life-giving oxygen',
    accentHex: '#52b8c4',
  },
  {
    id: 'life-eukaryotes',
    tab: 'life',
    startYearsAgo: 1_800_000_000,
    endYearsAgo: 720_000_000,
    eraName: 'Rise of Complex Cells',
    superEra: 'Proterozoic Eon',
    headline: 'Simple cells team up to build complex life.',
    summary:
      'In a rare partnership, one microbe swallows another and both survive — creating complex cells with internal powerhouses. Still microscopic, these new cells invent sexual reproduction and lay the blueprint for every plant, mushroom, and animal.',
    wonderNote: 'This stretch lasted a billion years, quietly assembling the toolkit for multicellular bodies.',
    dominantLabel: 'Dominant Life Form',
    dominantForm: 'Complex Single Cells & Early Algae',
    dominantIcon: 'eukaryote',
    definingTrait: 'Cells gain nuclei and energy engines, unlocking future multicellular life',
    accentHex: '#4f9e8e',
  },
  {
    id: 'life-snowball',
    tab: 'life',
    startYearsAgo: 720_000_000,
    endYearsAgo: 541_000_000,
    eraName: 'Snowball Earth & First Animals',
    superEra: 'Cryogenian & Ediacaran',
    headline: 'Ice locks the whole planet — then soft life blooms.',
    summary:
      'Runaway ice sheets freeze Earth nearly from pole to equator, turning the world into a glistening white sphere. When volcanoes finally melt the ice, nutrient-rich seas burst with Earth’s first soft-bodied multicellular creatures.',
    wonderNote: 'Every living animal on Earth descends from hardy ancestors that survived beneath the global ice.',
    dominantLabel: 'Dominant Life Form',
    dominantForm: 'Soft-Bodied Sea Fronds & Jelly-Like Animals',
    dominantIcon: 'ice',
    definingTrait: 'Global glaciation followed by the very first visible, soft-bodied animals',
    accentHex: '#8bc9e8',
  },
  {
    id: 'life-cambrian',
    tab: 'life',
    startYearsAgo: 541_000_000,
    endYearsAgo: 380_000_000,
    eraName: 'Cambrian & Early Seas',
    superEra: 'Paleozoic Era',
    headline: 'Eyes, shells, and fish erupt across warm oceans.',
    summary:
      'In a sudden creative burst, ocean life invents eyes, legs, shells, jaws, and backbones. Armored trilobites crawl across vibrant coral reefs while the first fish patrol the water — and tiny green mosses take their very first steps onto dry rock.',
    wonderNote: 'Almost every major animal body plan alive today — including our own spine — appeared right here.',
    dominantLabel: 'Dominant Life Form',
    dominantForm: 'Trilobites, Armored Fish & Reef Creatures',
    dominantIcon: 'trilobite',
    definingTrait: 'Evolution of eyes, skeletons, predators, and the first fish',
    accentHex: '#4ec4a8',
  },
  {
    id: 'life-forests',
    tab: 'life',
    startYearsAgo: 380_000_000,
    endYearsAgo: 252_000_000,
    eraName: 'Age of Forests & Pangaea',
    superEra: 'Late Paleozoic Era',
    headline: 'Towering forests turn the continents green.',
    summary:
      'Plants grow tall trunks and deep roots, blanketing the supercontinent Pangaea in swampy rainforests. Oxygen climbs higher than ever before, letting dragonflies grow as wide as hawks while four-legged creatures climb out of the water onto land.',
    wonderNote: 'This era ended with the "Great Dying" — massive volcanic eruptions that wiped out 9 in 10 sea species.',
    dominantLabel: 'Dominant Life Form',
    dominantForm: 'Giant Amphibians, Early Reptiles & Swamp Forests',
    dominantIcon: 'fern-amphibian',
    definingTrait: 'Life conquers dry land with vast green forests and walking vertebrates',
    accentHex: '#59b56a',
  },
  {
    id: 'life-dinosaurs',
    tab: 'life',
    startYearsAgo: 252_000_000,
    endYearsAgo: 67_000_000,
    eraName: 'Age of Dinosaurs',
    superEra: 'Mesozoic Era',
    headline: 'Dinosaurs rule a warm, lush world for 180 million years.',
    summary:
      'As Pangaea splits apart to open the Atlantic Ocean, dinosaurs grow into the largest creatures ever to walk on land. Overhead, feathered dinosaurs take flight as the first birds, while the first flowers brighten the landscape and tiny furry mammals hide in the shadows.',
    wonderNote: 'More time separated Stegosaurus from T. rex than separates T. rex from us today.',
    dominantLabel: 'Dominant Life Form',
    dominantForm: 'Dinosaurs, Marine Reptiles & Early Birds',
    dominantIcon: 'dinosaur',
    definingTrait: 'Giant reptiles dominate every continent while flowers and birds appear',
    accentHex: '#80c46c',
  },
  {
    id: 'life-asteroid',
    tab: 'life',
    startYearsAgo: 67_000_000,
    endYearsAgo: 64_000_000,
    eraName: 'The Chicxulub Impact',
    superEra: 'Cretaceous–Paleogene Boundary',
    headline: 'A mountain-sized asteroid changes Earth in a single day.',
    summary:
      'A rock six miles wide slams into the coast of Mexico at twenty times the speed of a rifle bullet. Dust and soot shroud the sky in a long winter, ending the reign of non-bird dinosaurs and clearing the stage for small surviving mammals.',
    wonderNote: 'Without that single afternoon 66 million years ago, human beings would likely never have evolved.',
    dominantLabel: 'Dominant Life Form',
    dominantForm: 'Surviving Birds, Crocodiles & Burrowing Mammals',
    dominantIcon: 'asteroid',
    definingTrait: 'Sudden mass extinction clears ecological niches across the planet',
    accentHex: '#d96259',
  },
  {
    id: 'life-mammals',
    tab: 'life',
    startYearsAgo: 64_000_000,
    endYearsAgo: 0,
    eraName: 'Age of Mammals',
    superEra: 'Cenozoic Era',
    headline: 'Mammals bloom across grasslands, oceans, and skies.',
    summary:
      'Warm-blooded mammals expand into every corner of the globe — becoming whales in the sea, bats in the night sky, and elephants on sunlit savannas. Continents slide into their modern places, ice ages pulse at the poles, and in Africa, apes stand upright.',
    wonderNote: 'All of human history sits in the final 0.007% of Earth’s life — zoom into Humanity to step inside.',
    dominantLabel: 'Dominant Life Form',
    dominantForm: 'Mammals, Songbirds & Flowering Forests',
    dominantIcon: 'mammal',
    definingTrait: 'Warm-blooded mammals, vast grasslands, pulsing Ice Ages, and early humans',
    accentHex: '#58c4a8',
  },

  // =========================================================================
  // TAB 3: TIMELINE OF HUMANITY (300,000 years ago -> Present)
  // =========================================================================
  {
    id: 'hum-origins',
    tab: 'humanity',
    startYearsAgo: 300_000,
    endYearsAgo: 120_000,
    eraName: 'Dawn of Homo sapiens',
    superEra: 'Early Paleolithic',
    headline: 'Our earliest ancestors gather around fire in Africa.',
    summary:
      'Across the savannas and coasts of Africa, the first modern humans emerge — physically just like us. Living in close-knit bands of a few dozen, they craft fine stone blades, cook over campfires, and share the planet with cousins like the Neanderthals.',
    wonderNote: 'For over 95% of our species’ existence, every human lived by hunting, gathering, and walking.',
    dominantLabel: 'Dominant Life Form',
    dominantForm: 'Homo sapiens (alongside Neanderthals & Denisovans)',
    dominantIcon: 'early-human',
    definingTrait: 'Complex language, controlled fire, cooperative families, and stone tools',
    accentHex: '#eb8a5a',
  },
  {
    id: 'hum-migration',
    tab: 'humanity',
    startYearsAgo: 120_000,
    endYearsAgo: 45_000,
    eraName: 'Out of Africa',
    superEra: 'Middle Paleolithic',
    headline: 'Small bands walk across the edges of the world.',
    summary:
      'Following coastlines, rivers, and shifting rains, waves of families venture out of Africa into the Middle East and across Asia. Using rafts, they cross open ocean to reach Australia 50,000 years ago — a staggering feat of courage and curiosity.',
    wonderNote: 'Every person alive outside Africa today traces back to a tiny group of travelers who made this journey.',
    dominantLabel: 'Dominant Life Form',
    dominantForm: 'Homo sapiens (journeying beyond Africa into Asia & beyond)',
    dominantIcon: 'migration',
    definingTrait: 'The great human migration across Asia, Australia, and into Europe',
    accentHex: '#e69d5a',
  },
  {
    id: 'hum-ice-age-art',
    tab: 'humanity',
    startYearsAgo: 45_000,
    endYearsAgo: 11_700,
    eraName: 'Ice Age & First Art',
    superEra: 'Upper Paleolithic',
    headline: 'Storytellers paint wild horses by flickering torchlight.',
    summary:
      'Even as mile-thick Ice Age glaciers blanket northern Europe and North America, human imagination blossoms. People carve bone flutes, paint breathtaking animals deep inside caves, befriend the first dogs, and walk across a frozen land bridge into the Americas.',
    wonderNote: 'By the end of the Ice Age, humans had reached every habitable continent on Earth on foot.',
    dominantLabel: 'Dominant Life Form',
    dominantForm: 'Homo sapiens (now the sole human species)',
    dominantIcon: 'campfire',
    definingTrait: 'Cave art, music, tailored clothing, domesticated dogs, and global settlement',
    accentHex: '#8fb8d6',
  },
  {
    id: 'hum-farming',
    tab: 'humanity',
    startYearsAgo: 11_700,
    endYearsAgo: 5_300,
    eraName: 'The Neolithic Revolution',
    superEra: 'Dawn of Farming',
    headline: 'As the climate warms, humans plant the first seeds.',
    summary:
      'When the Ice Age melts into a gentle, stable climate, communities in the Middle East, China, Africa, and the Americas independently learn to plant grain and raise herds. For the first time, families settle in permanent villages and store food for winter.',
    wonderNote: 'Farming multiplied the number of people Earth could feed — kicking off a thousandfold population rise.',
    dominantLabel: 'Dominant Life Form',
    dominantForm: 'Homo sapiens (early farmers & villagers)',
    dominantIcon: 'wheat',
    definingTrait: 'Agriculture, permanent homes, pottery, and the first settled communities',
    accentHex: '#d9b562',
  },
  {
    id: 'hum-civilizations',
    tab: 'humanity',
    startYearsAgo: 5_300,
    endYearsAgo: 1_500,
    eraName: 'Writing & Ancient Worlds',
    superEra: 'Bronze & Classical Ages',
    headline: 'Clay tablets let human memory outlive a single lifetime.',
    summary:
      'Along great river valleys, villages grow into bustling cities with laws, libraries, and astronomy. The invention of writing means wisdom no longer vanishes when an elder dies — ideas begin stacking from one generation to the next across connected trade routes.',
    wonderNote: 'All of recorded human history fits inside just the last 2% of our species’ time on Earth.',
    dominantLabel: 'Dominant Life Form',
    dominantForm: 'Homo sapiens (city builders & traders)',
    dominantIcon: 'scroll',
    definingTrait: 'Writing, cities, bronze & iron tools, mathematics, and overland trade',
    accentHex: '#e39c64',
  },
  {
    id: 'hum-global',
    tab: 'humanity',
    startYearsAgo: 1_500,
    endYearsAgo: 250,
    eraName: 'Printing & Global Voyages',
    superEra: 'Medieval to Scientific Age',
    headline: 'Sailing ships and printed books link every continent.',
    summary:
      'For the first time since the Ice Age, the separated halves of the human family reconnect across the oceans. Printing presses spread books to millions, telescopes reveal moons around Jupiter, and the scientific method unlocks how nature works.',
    wonderNote: 'Ideas that once took centuries to cross a continent began traveling in months.',
    dominantLabel: 'Dominant Life Form',
    dominantForm: 'Homo sapiens (navigators & scientists)',
    dominantIcon: 'compass',
    definingTrait: 'Global ocean voyages, the printing press, and the birth of modern science',
    accentHex: '#e88b5a',
  },
  {
    id: 'hum-connected',
    tab: 'humanity',
    startYearsAgo: 250,
    endYearsAgo: 0,
    eraName: 'The Connected Age',
    superEra: 'Industrial to Present Day',
    headline: 'Eight billion people illuminate the night side of Earth.',
    summary:
      'In the blink of a geological eye, humanity harnesses steam, electricity, medicine, flight, and instant global communication. Seen from space, our cities trace constellations of warm light across the planet — a single species now holding the stewardship of a 4.5-billion-year-old living world.',
    wonderNote: 'On the Cosmic Calendar, the entire last 250 years happened in the final half-second before midnight.',
    dominantLabel: 'Dominant Life Form',
    dominantForm: 'Homo sapiens (a planetary civilization)',
    dominantIcon: 'globe-light',
    definingTrait: 'Modern medicine, electricity, spaceflight, and a globally connected world',
    accentHex: '#f2a666',
  },
];

export const MILESTONES: Milestone[] = [
  // Universe
  { id: 'm-bb', tab: 'universe', yearsAgo: 13_800_000_000, label: 'The Big Bang', shortLabel: 'Big Bang' },
  { id: 'm-stars', tab: 'universe', yearsAgo: 13_600_000_000, label: 'First Stars Ignite', shortLabel: 'First Stars' },
  { id: 'm-mw', tab: 'universe', yearsAgo: 13_200_000_000, label: 'Milky Way Forms', shortLabel: 'Milky Way' },
  { id: 'm-noon', tab: 'universe', yearsAgo: 10_000_000_000, label: 'Cosmic Noon (Peak Star Birth)', shortLabel: 'Cosmic Noon' },
  { id: 'm-sun', tab: 'universe', yearsAgo: 4_600_000_000, label: 'Our Sun Ignites', shortLabel: 'Our Sun' },
  { id: 'm-earth', tab: 'universe', yearsAgo: 4_540_000_000, label: 'Earth Forms', shortLabel: 'Earth Born' },
  { id: 'm-now-u', tab: 'universe', yearsAgo: 0, label: 'Today (13.8B yrs)', shortLabel: 'Today' },

  // Life on Earth
  { id: 'm-molten', tab: 'life', yearsAgo: 4_540_000_000, label: 'Earth Forms', shortLabel: 'Molten Earth' },
  { id: 'm-life', tab: 'life', yearsAgo: 3_800_000_000, label: 'First Microscopic Life', shortLabel: 'First Life' },
  { id: 'm-o2', tab: 'life', yearsAgo: 2_400_000_000, label: 'Great Oxidation', shortLabel: 'Oxygen Sky' },
  { id: 'm-snow', tab: 'life', yearsAgo: 700_000_000, label: 'Snowball Earth', shortLabel: 'Snowball' },
  { id: 'm-camb', tab: 'life', yearsAgo: 541_000_000, label: 'Cambrian Explosion', shortLabel: 'Cambrian' },
  { id: 'm-ord', tab: 'life', yearsAgo: 444_000_000, label: 'Ordovician Extinction', shortLabel: 'Ordovician', isExtinction: true },
  { id: 'm-dev', tab: 'life', yearsAgo: 372_000_000, label: 'Late Devonian Extinction', shortLabel: 'Devonian', isExtinction: true },
  { id: 'm-perm', tab: 'life', yearsAgo: 252_000_000, label: 'The Great Dying (Permian)', shortLabel: 'Great Dying', isExtinction: true },
  { id: 'm-tri', tab: 'life', yearsAgo: 201_000_000, label: 'Triassic Extinction', shortLabel: 'Triassic', isExtinction: true },
  { id: 'm-dino', tab: 'life', yearsAgo: 150_000_000, label: 'Peak Dinosaurs', shortLabel: 'Dinosaurs' },
  { id: 'm-ast', tab: 'life', yearsAgo: 66_000_000, label: 'Chicxulub Asteroid', shortLabel: 'Asteroid', isExtinction: true },
  { id: 'm-now-l', tab: 'life', yearsAgo: 0, label: 'Today', shortLabel: 'Today' },

  // Humanity
  { id: 'm-hs', tab: 'humanity', yearsAgo: 300_000, label: 'First Homo sapiens', shortLabel: 'First Humans' },
  { id: 'm-ooa', tab: 'humanity', yearsAgo: 70_000, label: 'Out of Africa', shortLabel: 'Out of Africa' },
  { id: 'm-art', tab: 'humanity', yearsAgo: 40_000, label: 'First Cave Art', shortLabel: 'Cave Art' },
  { id: 'm-farm', tab: 'humanity', yearsAgo: 11_700, label: 'Dawn of Farming', shortLabel: 'Farming' },
  { id: 'm-write', tab: 'humanity', yearsAgo: 5_300, label: 'First Writing', shortLabel: 'Writing' },
  { id: 'm-print', tab: 'humanity', yearsAgo: 526, label: 'Printing & Voyages', shortLabel: '1500 CE' },
  { id: 'm-now-h', tab: 'humanity', yearsAgo: 0, label: 'Today', shortLabel: 'Today' },
];

export function getStoryPhase(tab: TabId, yearsAgo: number): StoryPhase {
  const tabPhases = STORY_PHASES.filter((p) => p.tab === tab);
  // Iterate newest -> oldest so exact boundary timestamps (e.g. Farming at 11,700)
  // land inside the new era beginning at that turning point.
  for (let i = tabPhases.length - 1; i >= 0; i--) {
    const phase = tabPhases[i];
    if (yearsAgo <= phase.startYearsAgo && yearsAgo >= phase.endYearsAgo) {
      return phase;
    }
  }
  return yearsAgo > tabPhases[0].startYearsAgo ? tabPhases[0] : tabPhases[tabPhases.length - 1];
}

// =========================================================================
// CONTINUOUS SCIENTIFIC DATA SERIES (ordered oldest -> newest)
// =========================================================================

export const STARS_SERIES: DataPoint[] = [
  { yearsAgo: 13_800_000_000, value: 0 },
  { yearsAgo: 13_650_000_000, value: 0 },
  { yearsAgo: 13_550_000_000, value: 1e18 },
  { yearsAgo: 13_200_000_000, value: 8e20 },
  { yearsAgo: 12_000_000_000, value: 1.8e22 },
  { yearsAgo: 10_000_000_000, value: 8.5e22 },
  { yearsAgo: 7_500_000_000, value: 1.4e23 },
  { yearsAgo: 4_540_000_000, value: 1.75e23 },
  { yearsAgo: 1_000_000_000, value: 1.95e23 },
  { yearsAgo: 0, value: 2.0e23 },
];

export const GALAXIES_SERIES: DataPoint[] = [
  { yearsAgo: 13_800_000_000, value: 0 },
  { yearsAgo: 13_600_000_000, value: 0 },
  { yearsAgo: 13_400_000_000, value: 2e9 },
  { yearsAgo: 13_000_000_000, value: 8e10 },
  { yearsAgo: 12_000_000_000, value: 4.5e11 },
  { yearsAgo: 10_000_000_000, value: 1.2e12 },
  { yearsAgo: 7_000_000_000, value: 1.7e12 },
  { yearsAgo: 4_540_000_000, value: 1.9e12 },
  { yearsAgo: 0, value: 2.0e12 },
];

export const COSMIC_TEMP_SERIES: DataPoint[] = [
  { yearsAgo: 13_800_000_000, value: 1e10 },
  { yearsAgo: 13_799_620_000, value: 3000 },
  { yearsAgo: 13_600_000_000, value: 60 },
  { yearsAgo: 13_000_000_000, value: 22 },
  { yearsAgo: 11_000_000_000, value: 9 },
  { yearsAgo: 8_000_000_000, value: 5.1 },
  { yearsAgo: 4_540_000_000, value: 3.7 },
  { yearsAgo: 0, value: 2.725 },
];

export const DIAMETER_SERIES: DataPoint[] = [
  { yearsAgo: 13_800_000_000, value: 0.001 },
  { yearsAgo: 13_799_620_000, value: 0.084 },
  { yearsAgo: 13_600_000_000, value: 4.2 },
  { yearsAgo: 12_000_000_000, value: 20 },
  { yearsAgo: 9_000_000_000, value: 42 },
  { yearsAgo: 4_540_000_000, value: 68 },
  { yearsAgo: 0, value: 93 },
];

export const SPECIES_SERIES: DataPoint[] = [
  { yearsAgo: 4_540_000_000, value: 0 },
  { yearsAgo: 4_000_000_000, value: 0 },
  { yearsAgo: 3_800_000_000, value: 150 },
  { yearsAgo: 3_000_000_000, value: 2_500 },
  { yearsAgo: 2_400_000_000, value: 8_000 },
  { yearsAgo: 1_500_000_000, value: 25_000 },
  { yearsAgo: 800_000_000, value: 55_000 },
  { yearsAgo: 700_000_000, value: 18_000 },     // Snowball Earth dip
  { yearsAgo: 580_000_000, value: 70_000 },
  { yearsAgo: 541_000_000, value: 260_000 },    // Cambrian Explosion
  { yearsAgo: 455_000_000, value: 920_000 },
  { yearsAgo: 444_000_000, value: 410_000 },    // 1. Ordovician Extinction
  { yearsAgo: 390_000_000, value: 1_450_000 },
  { yearsAgo: 372_000_000, value: 780_000 },    // 2. Late Devonian Extinction
  { yearsAgo: 270_000_000, value: 2_300_000 },
  { yearsAgo: 252_000_000, value: 320_000 },    // 3. Permian Great Dying
  { yearsAgo: 215_000_000, value: 2_200_000 },
  { yearsAgo: 201_000_000, value: 1_150_000 },  // 4. Triassic Extinction
  { yearsAgo: 145_000_000, value: 3_600_000 },
  { yearsAgo: 72_000_000, value: 5_100_000 },
  { yearsAgo: 66_000_000, value: 1_600_000 },   // 5. Chicxulub Asteroid Extinction
  { yearsAgo: 45_000_000, value: 4_900_000 },
  { yearsAgo: 15_000_000, value: 7_400_000 },
  { yearsAgo: 0, value: 8_700_000 },
];

export const OXYGEN_SERIES: DataPoint[] = [
  { yearsAgo: 4_540_000_000, value: 0 },
  { yearsAgo: 2_600_000_000, value: 0.05 },
  { yearsAgo: 2_350_000_000, value: 2.2 },
  { yearsAgo: 1_800_000_000, value: 2.8 },
  { yearsAgo: 850_000_000, value: 4.5 },
  { yearsAgo: 600_000_000, value: 11 },
  { yearsAgo: 541_000_000, value: 14 },
  { yearsAgo: 420_000_000, value: 18 },
  { yearsAgo: 310_000_000, value: 32 }, // Carboniferous forest oxygen peak
  { yearsAgo: 250_000_000, value: 15 },
  { yearsAgo: 150_000_000, value: 22 },
  { yearsAgo: 80_000_000, value: 25 },
  { yearsAgo: 0, value: 21 },
];

export const EARTH_TEMP_SERIES: DataPoint[] = [
  { yearsAgo: 4_540_000_000, value: 900 },
  { yearsAgo: 4_100_000_000, value: 120 },
  { yearsAgo: 3_800_000_000, value: 60 },
  { yearsAgo: 2_500_000_000, value: 25 },
  { yearsAgo: 900_000_000, value: 19 },
  { yearsAgo: 750_000_000, value: 16 },
  { yearsAgo: 700_000_000, value: -35 },
  { yearsAgo: 635_000_000, value: -28 },
  { yearsAgo: 600_000_000, value: 19 },
  { yearsAgo: 541_000_000, value: 22 },
  { yearsAgo: 300_000_000, value: 14 },
  { yearsAgo: 100_000_000, value: 24 },
  { yearsAgo: 20_000, value: 10 },
  { yearsAgo: 0, value: 15 },
];

export const POPULATION_SERIES: DataPoint[] = [
  { yearsAgo: 300_000, value: 15_000 },
  { yearsAgo: 200_000, value: 45_000 },
  { yearsAgo: 120_000, value: 90_000 },
  { yearsAgo: 73_000, value: 40_000 },
  { yearsAgo: 50_000, value: 400_000 },
  { yearsAgo: 30_000, value: 1_200_000 },
  { yearsAgo: 15_000, value: 3_000_000 },
  { yearsAgo: 11_700, value: 4_500_000 },
  { yearsAgo: 8_000, value: 12_000_000 },
  { yearsAgo: 5_300, value: 45_000_000 },
  { yearsAgo: 3_000, value: 115_000_000 },
  { yearsAgo: 2_026, value: 220_000_000 }, // 1 CE
  { yearsAgo: 1_026, value: 295_000_000 }, // 1000 CE
  { yearsAgo: 526, value: 450_000_000 },   // 1500 CE
  { yearsAgo: 226, value: 1_000_000_000 }, // 1800 CE
  { yearsAgo: 100, value: 2_000_000_000 }, // 1926 CE
  { yearsAgo: 50, value: 4_100_000_000 },  // 1976 CE
  { yearsAgo: 0, value: 8_200_000_000 },   // Today
];

export const CONTINENTS_SERIES: DataPoint[] = [
  { yearsAgo: 300_000, value: 1 },
  { yearsAgo: 95_000, value: 1 },
  { yearsAgo: 70_000, value: 2 },
  { yearsAgo: 50_000, value: 3 },
  { yearsAgo: 42_000, value: 4 },
  { yearsAgo: 18_000, value: 5 },
  { yearsAgo: 14_000, value: 6 },
  { yearsAgo: 0, value: 6 },
];

export const REACH_SERIES: DataPoint[] = [
  { yearsAgo: 300_000, value: 4 },
  { yearsAgo: 150_000, value: 9 },
  { yearsAgo: 70_000, value: 18 },
  { yearsAgo: 40_000, value: 34 },
  { yearsAgo: 15_000, value: 48 },
  { yearsAgo: 11_700, value: 58 },
  { yearsAgo: 5_300, value: 70 },
  { yearsAgo: 2_026, value: 79 },
  { yearsAgo: 526, value: 88 },
  { yearsAgo: 226, value: 94 },
  { yearsAgo: 0, value: 100 },
];

export function interpolateSeries(series: DataPoint[], yearsAgo: number, logSpace = false): number {
  if (yearsAgo >= series[0].yearsAgo) return series[0].value;
  if (yearsAgo <= series[series.length - 1].yearsAgo) return series[series.length - 1].value;

  for (let i = 0; i < series.length - 1; i++) {
    const a = series[i];
    const b = series[i + 1];
    if (yearsAgo <= a.yearsAgo && yearsAgo >= b.yearsAgo) {
      const span = a.yearsAgo - b.yearsAgo;
      const t = span > 0 ? (a.yearsAgo - yearsAgo) / span : 0;

      if (logSpace && a.value > 0 && b.value > 0) {
        const logA = Math.log10(a.value);
        const logB = Math.log10(b.value);
        return Math.pow(10, logA + (logB - logA) * t);
      }
      return a.value + (b.value - a.value) * t;
    }
  }
  return series[series.length - 1].value;
}

export function getMetricsAt(yearsAgo: number): CosmicMetrics {
  return {
    stars: interpolateSeries(STARS_SERIES, yearsAgo, false),
    galaxies: interpolateSeries(GALAXIES_SERIES, yearsAgo, false),
    temperatureK: interpolateSeries(COSMIC_TEMP_SERIES, yearsAgo, true),
    diameterBillionLy: interpolateSeries(DIAMETER_SERIES, yearsAgo, false),
    species: interpolateSeries(SPECIES_SERIES, yearsAgo, false),
    oxygenPct: interpolateSeries(OXYGEN_SERIES, yearsAgo, false),
    earthTempC: interpolateSeries(EARTH_TEMP_SERIES, yearsAgo, false),
    humanPopulation: interpolateSeries(POPULATION_SERIES, yearsAgo, true),
    continentsSettled: Math.round(interpolateSeries(CONTINENTS_SERIES, yearsAgo, false)),
    globalReachPct: interpolateSeries(REACH_SERIES, yearsAgo, false),
  };
}
