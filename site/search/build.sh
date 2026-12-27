#!/bin/bash
# Makes engine.wasm, the search without its text. Only needed after a change in src/; needs Rust with the wasm32-unknown-unknown target.
set -e; cd "$(dirname "$0")"; export CARGO_TARGET_DIR="${CARGO_TARGET_DIR:-${TMPDIR:-/tmp}/wiki-search-target}"
RUSTFLAGS="-C target-feature=+simd128 -C link-arg=-zstack-size=65536" cargo build --release --target wasm32-unknown-unknown
cp "$CARGO_TARGET_DIR/wasm32-unknown-unknown/release/wiki_search.wasm" engine.wasm; ls -l engine.wasm
