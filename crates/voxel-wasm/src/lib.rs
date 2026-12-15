//! Voxel Frontier wasm
#[no_mangle]
pub extern "C" fn chunk_size() -> u32 {
    voxel_core::CHUNK_SIZE
}

// One allocation per worker. The worker exits after copying the bytes.
#[no_mangle]
pub extern "C" fn generate(seed: u32, wide: u32) -> *const u8 {
    if wide == 1 {
        return voxel_terrain::expedition(seed).leak().as_ptr();
    }
    voxel_terrain::generate(seed).leak().as_ptr()
}

// Worker retains the terrain allocation for incremental remeshing.
#[no_mangle]
pub unsafe extern "C" fn mesh(ptr: *const u8, chunk: usize, width: usize) -> *mut u32 {
    let mut v = voxel_mesh::faces(std::slice::from_raw_parts(ptr, width * width * 48), chunk);
    v.push(v.len() as u32);
    v.rotate_right(1);
    Box::into_raw(v.into_boxed_slice()) as *mut u32
}
#[no_mangle]
pub unsafe extern "C" fn free_mesh(ptr: *mut u32) {
    drop(Box::from_raw(std::ptr::slice_from_raw_parts_mut(
        ptr,
        *ptr as usize + 1,
    )));
}
