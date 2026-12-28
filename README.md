# Mistral TV Bench

A dependency-free interactive 3D concept viewer for a 190 × 40 × 50 cm TV bench. The model includes an open PS5 bay, an open storage bay, a recessed back, short removable legs, a wall-mounted TV, and one dense kerf-cut wooden sliding door.

## Live page

[Open the interactive TV bench viewer](https://luxas98.github.io/mistral-tv-bench/).

## Door visualisation

The page keeps only the **kerf-cut wood mesh** concept: 74 fine slits in the solid top and bottom rails, 42 expanded diamond cells in the centre, 8 mm wooden strands, square outer corners, and a solid one-piece border. The rail slits make the kerf cuts visible rather than showing only a generic mesh.

This is illustrative only, not a fabrication-ready cutting file. Strength, stability, and actual stretch require a physical prototype.

## Run locally

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000` in a modern browser. No installation or build step is required.

## Controls

- Choose left or right slide direction; the panel closes before changing direction.
- Drag to orbit; scroll or pinch to zoom.
- Use the door slider or **Open door** button to animate the panel.
- Choose isometric, front, or side camera presets.
- Enable auto-rotate or reset the camera at any time.
- With the canvas focused, use arrow keys to orbit, `+` / `-` to zoom, and `0` to reset.

## Concept assumptions

The carcass uses the original 190 × 40 × 50 cm dimensions and 18 mm boards. The door and frame outlines are square, and the bench and track remain straight and rectangular. The panel travels 62.5 cm on a full-width surface-mounted track. The track adds depth beyond the 40 cm carcass, and an open panel covers the selected side bay. Final structure, hardware clearances, ventilation, joinery, strand width, cut spacing, and construction dimensions must be verified before fabrication. Kerf-cut mesh is particularly sensitive to material direction and repeated stretching.

## Checks

```sh
npm run check
npm test
```

The tests cover projection, box geometry, square and rounded outline geometry, door travel, track sizing, dense pattern boundaries, direction controls, and carcass dimensions. The viewer uses native Canvas, Pointer Events, and Resize Observer APIs with no runtime packages or external assets.
