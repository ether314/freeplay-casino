# Table-cover captures

`mines.png` is the captured board of the Mines game, the input for the Mines lobby cover (`assets/tables/cover-mines.webp`). The gate's informational `table-covers` line rebuilds the cover from it.

Reproduce the capture (a seeded play, so the same hand every time):

```bash
node tools/assets/table-covers.cjs <out dir> --only mines
```

Rebuild the cover from a capture (the script writes into `assets/tables/` unless it is run on a directory that holds only the capture you mean):

```bash
python3 -I tools/assets/table-covers.py <dir holding mines.png>
```

Byte check: a second capture of Mines is byte-identical to `mines.png` (checked 2026-12-16 with `cmp`).

Only Mines is committed here. The other table-cover games' captures are not kept in the repo (see `docs/lanes/art.md`, queue 215 (3)).
