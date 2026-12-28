# Mistral TV Bench

A dependency-free interactive 3D concept viewer for a 190 × 40 × 50 cm TV bench. The model includes an open PS5 bay, an open storage bay, a recessed back, short removable legs, a wall-mounted TV, and two rounded bypass mesh doors.

## Run locally

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open `http://127.0.0.1:8000` in a modern browser. No installation or build step is required.

## Controls

- Drag to orbit; scroll or pinch to zoom.
- Use the door slider or **Open doors** button to animate the bypass panels.
- Choose isometric, front, or side camera presets.
- Enable auto-rotate or reset the camera at any time.
- With the canvas focused, use arrow keys to orbit, `+` / `-` to zoom, and `0` to reset.

## Concept assumptions

The carcass uses the original 190 × 40 × 50 cm dimensions and 18 mm boards. The two 33 × 40 cm door concepts have 40 mm corner radii and travel 31 cm outwards on surface-mounted bypass tracks. The tracks add depth beyond the 40 cm carcass; final hardware clearances, ventilation, joinery, and construction dimensions must be verified before fabrication.

## Checks

```sh
npm run check
npm test
```

The tests cover projection, box geometry, rounded outlines, door travel, and carcass dimensions. The viewer uses native Canvas, Pointer Events, and Resize Observer APIs with no runtime packages or external assets.
