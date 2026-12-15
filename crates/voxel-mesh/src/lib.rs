// Pack block type, face direction and cell index for the renderer.
pub fn faces(data: &[u8], chunk: usize) -> Vec<u32> {
    let mut out = vec![];
    let x0 = chunk % 6 * 16;
    let z0 = chunk / 6 * 16;
    for y in 0..48 {
        for z in z0..z0 + 16 {
            for x in x0..x0 + 16 {
                let i = y * 9216 + z * 96 + x;
                let id = data[i];
                if id == 0 {
                    continue;
                }
                let walls = [x == 95, x == 0, y == 47, y == 0, z == 95, z == 0];
                for (face, delta) in [1, -1, 9216, -9216, 96, -96].iter().enumerate() {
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
                    {
                        out.push((id as u32) << 24 | (face as u32) << 20 | i as u32);
                    }
                }
            }
        }
    }
    out
}
