//! Voxel Frontier wasm
#[no_mangle]
pub extern "C" fn chunk_size() -> u32 {
    voxel_core::CHUNK_SIZE
}
