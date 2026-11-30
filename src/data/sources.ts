/**
 * Where the exercise prescriptions come from. Each exercise in `exercises.ts` lists the keys of the
 * sources it follows, shown in the app under "Sources". Keep these to published books, peer-reviewed
 * studies and established coaching bodies, and check a reference against the original before adding it.
 */

export const SOURCES = {
  lopez2012: {
    short: 'López-Rivera & González-Badillo 2012',
    full: 'López-Rivera E, González-Badillo JJ. The effects of two maximum grip strength training methods using the same effort duration and different edge depth on grip endurance in elite climbers. Sports Technology. 2012;5(3-4):100-110.',
  },
  lopez2019: {
    short: 'López-Rivera & González-Badillo 2019',
    full: 'López-Rivera E, González-Badillo JJ. Comparison of the effects of three hangboard strength and endurance training programs on grip endurance in sport climbers. Journal of Human Kinetics. 2019;66:183-195.',
  },
  medernach2015: {
    short: 'Medernach et al. 2015',
    full: 'Medernach JPJ, Kleinöder H, Lötzerich HHH. Fingerboard in competitive bouldering: training effects on grip strength and endurance. International Journal of Sports Medicine. 2015;36(8):633-637.',
  },
  levernier2019: {
    short: 'Levernier & Laffaye 2019',
    full: 'Levernier G, Laffaye G. Four weeks of finger grip training increases the rate of force development and the maximal force in elite and top world-ranking climbers. Journal of Strength and Conditioning Research. 2019;33(9).',
  },
  lattice: {
    short: 'Lattice Training',
    full: 'Lattice Training coaching articles and assessment protocols (latticetraining.com): max hangs, repeaters, warm-up structure, 4×4s, antagonist work.',
  },
  horst: {
    short: 'Hörst, Training for Climbing',
    full: 'Hörst EJ. Training for Climbing: The Definitive Guide to Improving Your Performance. 3rd ed. Falcon Guides; 2016.',
  },
  anderson: {
    short: "Anderson & Anderson, Rock Climber's Training Manual",
    full: "Anderson M, Anderson M. The Rock Climber's Training Manual: A Guide to Continuous Improvement. Fixed Pin Publishing; 2014.",
  },
  hague: {
    short: 'Hague & Hunter, The Self-Coached Climber',
    full: 'Hague D, Hunter D. The Self-Coached Climber: The Guide to Movement, Training, Performance. Stackpole Books; 2006.',
  },
  macleod: {
    short: 'MacLeod, 9 out of 10 Climbers Make the Same Mistakes',
    full: 'MacLeod D. 9 out of 10 Climbers Make the Same Mistakes: Navigation Through the Maze of Advice for the Self-Coached Climber. Rare Breed Productions; 2009.',
  },
  hochholzer: {
    short: 'Hochholzer & Schöffl, One Move Too Many',
    full: 'Hochholzer T, Schöffl V. One Move Too Many: How to Understand the Injuries and Overuse Syndromes of Rock Climbing. Lochner-Verlag; 2003 (and later editions).',
  },
} as const;

export type SourceKey = keyof typeof SOURCES;
