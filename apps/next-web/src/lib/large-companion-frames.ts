// Native model units at a 13° camera pitch for large swimmers and 19° for other giants.
// Measured at 12 Hz across all mesh vertices, with additional samples of blended clips.
// Each envelope includes all horizontal facings and excludes cancelled root travel.
// Followed models use the widest/tallest individual pose and a body-centered origin.
// Portrait rectangles bound all nontransparent pixels in the league's square still images.
export type LargeCompanionFrame = {
  follow?: true
  radius: number
  above: number
  below: number
  portrait: readonly [left: number, top: number, right: number, bottom: number]
}

const frames: Readonly<Partial<Record<string, LargeCompanionFrame>>> = {
  "cobalion": { radius: 1.9851, above: 3.0475, below: 0.51599, portrait: [0.22852, 0.12109, 0.77344, 0.98438] },
  "dialga": { radius: 4.3499, above: 6.3126, below: 1.2376, portrait: [0.0625, 0.023438, 0.9375, 0.98438] },
  "dragonair": { radius: 2.5492, above: 2.205, below: 1.0189, portrait: [0.10156, 0.12109, 0.89844, 0.98438] },
  "dragonite": { radius: 2.1462, above: 2.9104, below: 0.57518, portrait: [0.13086, 0.025391, 0.87305, 0.98438] },
  "entei": { radius: 2.4137, above: 3.0663, below: 0.74131, portrait: [0.091797, 0.12109, 0.9082, 0.98438] },
  "feraligatr": { radius: 1.8923, above: 2.535, below: 0.4707, portrait: [0.076172, 0.023438, 0.92578, 0.98438] },
  "flygon": { radius: 2.7275, above: 3.447, below: 1.5204, portrait: [0.021484, 0.13867, 0.98047, 0.86523] },
  "giratina": { radius: 4.8596, above: 5.5765, below: 1.1302, portrait: [0.021484, 0.21094, 0.97656, 0.98438] },
  "golem": { radius: 1.1442, above: 1.6027, below: 0.42351, portrait: [0.074219, 0.18555, 0.92969, 0.98438] },
  "groudon": { radius: 3.6093, above: 4.5749, below: 0.81961, portrait: [0.027344, 0.31445, 0.97656, 0.98438] },
  "gyarados": { radius: 4.0005, above: 2.5144, below: 3.5865, portrait: [0.076172, 0.021484, 0.92383, 0.98242] },
  "heatran": { radius: 2.2883, above: 2.1404, below: 0.73663, portrait: [0.021484, 0.41602, 0.98047, 0.98438] },
  "ho-oh": { radius: 7.7078, above: 9.8875, below: 1.2524, portrait: [0.068359, 0.019531, 0.93555, 0.98242] },
  "kyogre": { radius: 3.7824, above: 2.0269, below: 2.3437, portrait: [0.017578, 0.28125, 0.98242, 0.7207] },
  "kyurem": { radius: 3.5201, above: 3.9328, below: 0.94201, portrait: [0.017578, 0.11133, 0.98047, 0.98438] },
  "lapras": { radius: 2.0805, above: 1.4335, below: 1.7595, portrait: [0.068359, 0.13867, 0.92969, 0.98438] },
  "latios": { radius: 2.4269, above: 2.8239, below: 0.5408, portrait: [0.019531, 0.17578, 0.98242, 0.82227] },
  "lugia": { radius: 8.6044, above: 10.492, below: 2.2401, portrait: [0.021484, 0.125, 0.97852, 0.87305] },
  "metagross": { radius: 1.9609, above: 3.0201, below: 0.58091, portrait: [0.068359, 0.42773, 0.93164, 0.98438] },
  "mewtwo": { follow: true, radius: 1.8959, above: 2.2769, below: 0.41943, portrait: [0.15039, 0.12109, 0.85547, 0.98438] },
  "moltres": { radius: 3.1472, above: 5.1663, below: 0.71208, portrait: [0.011719, 0.26563, 0.98828, 0.73633] },
  "onix": { radius: 433.09, above: 560.27, below: 140.02, portrait: [0.037109, 0.021484, 0.96484, 0.97852] },
  "palkia": { radius: 4.1891, above: 5.7835, below: 1.0042, portrait: [0.017578, 0.085938, 0.98047, 0.98438] },
  "rayquaza": { follow: true, radius: 5.117, above: 6.6075, below: 2.7375, portrait: [0.017578, 0.066406, 0.98047, 0.93359] },
  "regigigas": { radius: 3.5273, above: 4.554, below: 0.76174, portrait: [0.017578, 0.33203, 0.98242, 0.98438] },
  "reshiram": { radius: 3.7681, above: 5.4737, below: 1.4026, portrait: [0.052734, 0.027344, 0.94922, 0.98438] },
  "serperior": { radius: 1.5378, above: 1.3539, below: 0.46129, portrait: [0.15625, 0.068359, 0.8457, 0.93359] },
  "snorlax": { radius: 1.5526, above: 2.1732, below: 0.37129, portrait: [0.070313, 0.29883, 0.93164, 0.98438] },
  "steelix": { radius: 477.77, above: 582.86, below: 153.08, portrait: [0.017578, 0.10156, 0.98047, 0.90234] },
  "suicune": { follow: true, radius: 3.5618, above: 2.2937, below: 2.2937, portrait: [0.072266, 0.1582, 0.92773, 0.98438] },
  "terrakion": { radius: 1.7245, above: 2.0975, below: 0.51067, portrait: [0.064453, 0.25195, 0.93164, 0.98438] },
  "torterra": { radius: 1.8085, above: 2.3079, below: 0.46894, portrait: [0.070313, 0.18359, 0.93164, 0.98438] },
  "tyranitar": { radius: 1.6229, above: 2.2015, below: 0.45329, portrait: [0.087891, 0.11914, 0.91211, 0.98438] },
  "venusaur": { radius: 1.7299, above: 2.6211, below: 0.52125, portrait: [0.066406, 0.32813, 0.92969, 0.98438] },
  "virizion": { radius: 1.3024, above: 2.7468, below: 0.24451, portrait: [0.16602, 0.12109, 0.83594, 0.98438] },
  "zekrom": { radius: 3.4417, above: 4.465, below: 0.73046, portrait: [0.13867, 0.029297, 0.86328, 0.98438] },
}

export function largeCompanionFrame(model: string) {
  const slug = model.slice(model.lastIndexOf("/") + 1, -".glb".length)
  return frames[slug]
}
