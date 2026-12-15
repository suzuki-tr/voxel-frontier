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

// Expedition v1 has its own seed space. The archived island generator above
// continues to define all previously saved cell coordinates.
pub fn expedition(seed: u32) -> Vec<u8> {
    const W: usize = 192;
    const S: usize = W * W;
    let mut data = vec![0; 48 * S];
    let mut trees = vec![];
    let phase = (seed % 628) as f32 * 0.01;
    for z in 0..W {
        for x in 0..W {
            let i = x + W * z;
            let a = x as f32 - 96.;
            let b = z as f32 - 96.;
            let wave = (a * 0.09 + phase).sin() * 2.5
                + (b * 0.13).sin() * 2.
                + ((a + b) * 0.22 + phase).cos();
            let river = (a - 14. - (b * 0.075).sin() * 8.).abs();
            let ridge = (1. - ((b + 46. + (a * 0.08).sin() * 10.) / 29.).abs()).max(0.);
            let edge = (a.abs().max(b.abs()) - 79.).max(0.);
            let desert = a > 35. + (b * 0.11).sin() * 6. && b > -30.;
            let forest = a < -20. || b < -18.;
            let spawn = a.abs() <= 5. && (b - 19.).abs() <= 5.;
            let h = if spawn {
                15
            } else {
                (15. + wave + ridge * (19. + (a * 0.17).cos() * 4.)
                    - (11. - river).max(0.) * 1.45
                    - edge * 1.2)
                    .clamp(2., 37.) as usize
            };
            let h = if (a + 9.).abs() < 10. && (b + 8.).abs() < 10. {
                h.max(13)
            } else {
                h
            };
            let cold = h >= 25 || b < -59.;
            let sand = desert || h <= 10;
            let rand = hash(x, z, seed);
            let tunnel = (a + 9. + (b * 0.14).sin() * 4.).abs();
            let tunnel_y = 7. + (b * 0.12).cos() * 2. + (1. - ((b - 10.) / 13.).abs()).max(0.) * 8.;
            let cross = (b - 12. * (a * 0.09 + phase).sin()).abs();
            let chamber = (a + 9.).powi(2) + (b + 8.).powi(2);
            for y in 0..=h.max(8) {
                let v = y as f32;
                let carved = y >= 2
                    && !spawn
                    && h > 10
                    && (tunnel * tunnel + (v - tunnel_y).powi(2) < 10.
                        || cross * cross + (v - 6.).powi(2) < 8.
                        || chamber + 2. * (v - 7.).powi(2) < 78.);
                let ore = hash(x + y * 193, z, seed ^ 839);
                data[i + y * S] = if y > h {
                    8
                } else if carved {
                    0
                } else if y == h {
                    if cold {
                        10
                    } else if sand {
                        5
                    } else {
                        1
                    }
                } else if y + 3 > h {
                    if sand {
                        5
                    } else {
                        2
                    }
                } else if y > 0 && ore % 31 == 0 {
                    120 + ((ore / 31) % if y < 8 { 4 } else { 2 }) as u8
                } else {
                    3
                };
            }
            if h > 10 && !sand && !spawn && data[i + h * S] != 0 && h < 34 {
                if rand % if forest { 31 } else { 107 } == 0 {
                    trees.push((i, h, cold, rand));
                } else if !cold && rand % 24 == 0 {
                    data[i + (h + 1) * S] = 21 + (rand % 2) as u8;
                }
            }
        }
    }
    for (i, h, cold, r) in trees {
        let top = h + 4 + (r % 3) as usize;
        for y in h + 1..=top {
            data[i + S * y] = 4;
        }
        for y in top - 2..=top + 2 {
            for z in 0..5 {
                for x in 0..5 {
                    let k = i + y * S + (z * W + x) - 2 * W - 2;
                    let dist = x.abs_diff(2) + z.abs_diff(2);
                    let width = if cold {
                        top + 2 - y
                    } else {
                        4 - y.abs_diff(top) * 2
                    };
                    if dist <= width && data[k] == 0 {
                        data[k] = if cold && dist == width {
                            10
                        } else if !cold && r % 5 == 0 {
                            9
                        } else {
                            6
                        }
                    }
                }
            }
        }
    }
    data
}
#[test]
fn expedition_layout() {
    for seed in [0, 42, u32::MAX] {
        let v = expedition(seed);
        assert_eq!(v.len(), 192 * 192 * 48);
        assert_eq!(v[96 + 115 * 192 + 15 * 192 * 192], 1);
        for id in [5, 6, 8, 10, 120, 121, 122, 123] {
            assert!(v.contains(&id));
        }
        assert!(v[..192 * 192].iter().all(|b| *b != 0));
        assert_eq!(v[87 + 88 * 192 + 7 * 192 * 192], 0);
    }
}
