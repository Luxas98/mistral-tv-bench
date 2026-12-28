# Mistral TV Bench

A dependency-free interactive 3D concept viewer for a 190 × 40 × 50 cm TV bench. The model includes an open PS5 bay, an open storage bay, a recessed back, short removable legs, a wall-mounted TV, and four selectable door studies.

## Live page

[Open the interactive TV bench viewer](https://luxas98.github.io/mistral-tv-bench/).

## Door visualisations

- **Dual wire mesh:** the original pair of 33 × 40 cm bypass panels.
- **Single wire mesh:** one 64 × 40 cm panel that slides left or right and parks over the selected side bay.
- **Kerf-cut wood mesh:** an expanded lattice concept with 30 diamond cells, fine wooden strands, and a solid one-piece border.
- **Hand-drilled wood:** a one-piece wooden concept with fifteen 60 mm holes.

The wooden patterns are illustrative only, not fabrication-ready cutting files. The kerf-cut lattice represents an expanded stretchable mesh; its strength, stability, and actual stretch require a physical prototype.

## Run locally

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000` in a modern browser. No installation or build step is required.

## Controls

- Choose a door visualisation above the 3D view.
- For single-panel variants, choose left or right slide direction; the panel closes before changing direction.
- Drag to orbit; scroll or pinch to zoom.
- Use the door slider or **Open door(s)** button to animate the panels.
- Choose isometric, front, or side camera presets.
- Enable auto-rotate or reset the camera at any time.
- With the canvas focused, use arrow keys to orbit, `+` / `-` to zoom, and `0` to reset.

## Concept assumptions

The carcass uses the original 190 × 40 × 50 cm dimensions and 18 mm boards. All door and frame outlines are square, and the bench and track remain straight and rectangular. Single panels travel 62.5 cm on a full-width surface-mounted track. The tracks add depth beyond the 40 cm carcass, and an open single panel covers the selected side bay. Final structure, hardware clearances, ventilation, joinery, pattern spacing, and construction dimensions must be verified before fabrication. Kerf-cut mesh is particularly sensitive to strand width, cut spacing, material direction, and repeated stretching.

## Checks

```sh
npm run check
npm test
```

The tests cover projection, box geometry, square and rounded outline geometry, door travel, track sizing, pattern boundaries, variant controls, and carcass dimensions. The viewer uses native Canvas, Pointer Events, and Resize Observer APIs with no runtime packages or external assets.
