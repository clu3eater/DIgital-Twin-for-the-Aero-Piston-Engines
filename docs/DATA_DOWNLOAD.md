# Getting ASTRA's data

The code, and the trained models the twin loads at runtime (`data/models/`), come
with the repository. The larger data sets are attached to a **GitHub Release**
rather than stored in git, so cloning stays fast and nothing depends on Git LFS
storage.

Release: **`data-update3`** on this repository (Releases, on the right of the
repository page).

| File | What it is | Unzip into |
|---|---|---|
| `astra-models.zip` (8 MB) | Every trained model the twin loads (`data/models/`): the statistical tier with its per-condition limits, the fault namer, the Tier-3 network and its edge graph, the RUL network, the survival head. The same files come with the clone through Git LFS; use this when LFS cannot fetch them | repository root |
| `astra-console-dist.zip` (13 MB) | The operator console, already built (`layer5_viz/gcs_console/dist/`). Use it when Node.js is not installed | repository root |
| `astra-data-synthetic.zip` (975 MB) | The simulated run-to-failure fleet the models are trained and evaluated on (`data/synthetic/`) | the repository folder |
| `astra-data-synthetic-hazard.zip` (444 MB) | The hazard-scenario data set (`data/synthetic_hazard/`) | the repository folder |
| `astra-data-benchmarks.zip` (24 MB) | NASA C-MAPSS turbofan benchmark and its paper (`data/benchmarks/`) | the repository folder |
| `2days.tar.gz` (1.1 GB) | NGAFID "2 days" flight-data benchmark, as published | `data/benchmarks/ngafid/` (extract there) |
| `astra-data-runtime.zip` (36 MB) | Recorded flights, flight history, audit log, training logs, aircraft and asset registers | the repository folder |
| `astra-models-backups.zip` (7 MB) | Earlier trained models, kept for comparison | the repository folder |
| `astra-docs-extra.zip` (213 MB) | Rotax manuals, promo video and stills, older material | the repository folder |

Every zip holds paths relative to the repository root (`data/...`), so unzipping
into the repository folder puts each file where the code expects it.

## Quickest way (GitHub CLI)

```bash
cd ASTRA
gh release download data-update3 --dir release_data
# then unzip each file into the repository folder, for example:
unzip release_data/astra-data-synthetic.zip -d .
mkdir -p data/benchmarks/ngafid && tar -xzf release_data/2days.tar.gz -C data/benchmarks/ngafid
```

On Windows PowerShell, `Expand-Archive release_data\astra-data-synthetic.zip -DestinationPath .`
does the same for each zip.

## What is deliberately NOT included

`data/keys/` -- the station's signing keys, audit key and user password store.
They are never shared. A fresh copy creates its own on first run, with one
account per role and random passwords written to
`data/keys/FIRST_RUN_CREDENTIALS.txt`.

`data/twin_state/` -- the saved life of the local engine. A fresh copy starts
the engine as-new.


## Real engine data: NASA ACES (Altus II UAV, Rotax 912)

Real flight logs of a Rotax 912 (the same family as the 915 iS) in the Altus II UAV,
2002, 1 sample per second. Used only to check the physics model against a real engine
(`scripts/eval_aces_realdata.py`); it has no labelled faults and nothing is trained on it.

1. Create a free NASA Earthdata account: <https://urs.earthdata.nasa.gov>.
2. Download the 15 `aces1am_2002_DDD.tar` files of collection
   [C1977826980-GHRC_DAAC](https://search.earthdata.nasa.gov/search/granules?p=C1977826980-GHRC_DAAC)
   into `data/external/aces/` (git-ignored; about 1 GB). Day 233 is listed but not served.
3. `python scripts/aces_extract.py` then `python scripts/eval_aces_realdata.py`.
