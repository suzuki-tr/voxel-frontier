const N: usize = 96;
const LAYER: usize = N * N;
fn hash(x: usize, z: usize, seed: u32) -> u32 {
    let mut n = (x as u32 * 7919 + z as u32 * 104729) ^ seed;
    n = (n ^ (n >> 16)).wrapping_mul(0x7feb352d);
    n = (n ^ (n >> 15)).wrapping_mul(0x846ca68b);
    n ^ (n >> 16)
}
pub fn generate(seed: u32) -> Vec<u8> {
    let mut blocks = vec![0; LAYER * 48];
    let mut trees = vec![];
    let phase = (seed % 628) as f32 / 100.;
    for z in 0..N {
        for x in 0..N {
            let a = x as f32 - 48.;
            let b = z as f32 - 48.;
            let edge = (a.abs().max(b.abs()) - 36.).max(0.);
            let river = (a - 7. - (b * 0.16 + phase).sin() * 6.).abs();
            let hills = (a * 0.21 + phase).sin() * 2.
                + (b * 0.24).cos() * 1.5
                + ((a + b) * 0.11).sin() * 2.;
            let h = (11. + hills + (-b * 0.27).max(0.) - (10. - river).max(0.) * 1.25 - edge * 1.6)
                .clamp(2., 30.) as usize;
            let h = if a.abs() < 5. && (b - 19.).abs() < 5. {
                15
            } else {
                h
            };
            let i = z * N + x;
            for y in 0..=h.max(8) {
                blocks[i + y * LAYER] = if y > h {
                    8
                } else if y + 3 < h {
                    3
                } else if h <= 9 {
                    5
                } else if y < h {
                    2
                } else if h >= 22 {
                    10
                } else {
                    1
                };
            }
            let r = hash(x, z, seed);
            if h > 9 && h < 22 && (a.abs() > 5. || (b - 19.).abs() > 5.) {
                if r % 49 == 0 {
                    trees.push((i, h, r));
                } else if r % 13 == 0 {
                    blocks[i + (h + 1) * LAYER] = if r % 2 == 0 { 21 } else { 22 };
                }
            }
        }
    }
    for (i, h, r) in trees {
        let top = h + 4 + (r % 3) as usize;
        for y in h + 1..=top {
            blocks[i + y * LAYER] = 4;
        }
        for y in top - 1..=top + 1 {
            for z in 0..5 {
                for x in 0..5 {
                    let d = usize::abs_diff(x, 2) + usize::abs_diff(z, 2);
                    if d <= if y == top + 1 { 1 } else { 3 } {
                        let k = i + (z * N + x) + y * LAYER - 2 * N - 2;
                        if matches!(blocks[k], 0 | 21 | 22) {
                            blocks[k] = if r % 3 == 0 { 9 } else { 6 };
                        }
                    }
                }
            }
        }
    }
    blocks
}
#[test]
fn island() {
    for seed in 0..32 {
        let v = generate(seed);
        assert_eq!(v[67 * N + 48 + 15 * LAYER], 1);
        assert_eq!(v.len(), LAYER * 48);
    }
}
