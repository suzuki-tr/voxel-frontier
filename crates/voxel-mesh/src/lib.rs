// Pack block type, face direction and cell index for the renderer.
pub fn faces(data: &[u8], chunk: usize) -> Vec<u32> {
    let w = if data.len() == 96 * 96 * 48 {
        96usize
    } else {
        192usize
    };
    let side = w / 16;
    let layer = w * w;
    let n = w as isize;
    let stride = layer as isize;
    let mut out = vec![];
    let x0 = chunk % side * 16;
    let z0 = chunk / side * 16;
    for y in 0..48 {
        for z in z0..z0 + 16 {
            for x in x0..x0 + 16 {
                let i = y * layer + z * w + x;
                let id = data[i];
                if id == 0 {
                    continue;
                }
                let walls = [x == w - 1, x == 0, y == 47, y == 0, z == w - 1, z == 0];
                for (face, delta) in [1, -1, stride, -stride, n, -n].iter().enumerate() {
                    if face == 3 && y == 0 {
                        continue;
                    }
                    let next = if walls[face] {
                        0
                    } else {
                        data[(i as isize + delta) as usize]
                    };
                    if next == 0
                        || (21..=52).contains(&next) && (next != id || id < 37)
                        || (next == 8 && id != 8)
                        || (21..=36).contains(&id)
                        || (124..=129).contains(&id)
                        || (132..=219).contains(&id) && id % 8 != 4 && id % 8 != 5
                        || (132..=139).contains(&id)
                        || (124..=129).contains(&next)
                        || (132..=139).contains(&next)
                        || (224..=235).contains(&id) || (224..=235).contains(&next)
                        || next >= 140 && next % 8 != 4 && next % 8 != 5
                        || matches!(next, 130 | 131 | 220 | 221) && next != id
                    {
                        out.push((id as u32) << 24 | (face as u32) << 21 | i as u32);
                    }
                }
            }
        }
    }
    out
}
