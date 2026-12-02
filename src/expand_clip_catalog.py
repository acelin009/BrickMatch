"""Incrementally extend BrickMatch's existing CLIP catalogue.

Save this file as BrickMatch/src/expand_clip_catalog.py. Stop FastAPI before
running an expansion or recovery. Run --help for options. This script does
not change PostgreSQL, lego_cleaned.csv, or the metadata feature matrix.
"""

from __future__ import annotations

import argparse
import hashlib
import importlib.metadata
import json
import os
import re
import shutil
import sys
import time
from contextlib import contextmanager
from datetime import datetime, timezone
from io import BytesIO
from pathlib import Path
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen
from uuid import uuid4
from zipfile import BadZipFile

import numpy as np
import pandas as pd
from PIL import Image


MODEL_NAME = "openai/clip-vit-base-patch32"
DIMENSION = 512
CATALOG = Path("data/processed/clip_catalog.csv")
EMBEDDINGS = Path("models/clip_embeddings.npy")
INDEX = Path("models/lego_faiss.index")
MANIFEST = Path("models/clip_catalog_manifest.json")
ARTIFACTS = (CATALOG, EMBEDDINGS, INDEX, MANIFEST)
PENDING = Path("models/clip_install_pending.json")
REQUIRED_COLUMNS = {"set_num", "name", "theme_name", "year", "num_parts", "img_url"}
EXCLUDED_THEMES = {
    "service packs", "supplemental", "gear", "accessories",
    "replacement parts", "parts packs", "pick a brick",
}
EXCLUDED_NAMES = re.compile(
    r"Connector Pegs|Replacement Parts|Spare Parts|Parts Pack|Service Pack|Bulk Bricks",
    re.IGNORECASE,
)


def digest(path: Path) -> str:
    result = hashlib.sha256()
    with path.open("rb") as stream:
        for chunk in iter(lambda: stream.read(1024 * 1024), b""):
            result.update(chunk)
    return result.hexdigest()


def write_json(path: Path, value) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(path.name + ".tmp")
    with temporary.open("w", encoding="utf-8") as stream:
        json.dump(value, stream, indent=2, ensure_ascii=False)
        stream.write("\n")
        stream.flush()
        os.fsync(stream.fileno())
    os.replace(temporary, path)


def read_catalog(path: Path) -> pd.DataFrame:
    if not path.is_file():
        raise ValueError(f"Required file is missing: {path}")
    # Read cells as text so optional columns do not change old values when new
    # blank cells would otherwise change pandas' inferred numeric dtypes.
    frame = pd.read_csv(path, dtype=str, keep_default_na=False)
    missing = REQUIRED_COLUMNS - set(frame.columns)
    if missing:
        raise ValueError(f"{path.name} is missing columns: {sorted(missing)}")
    ids = frame["set_num"].astype(str)
    if ids.duplicated().any() or ids.eq("").any() or ids.ne(ids.str.strip()).any():
        raise ValueError(f"{path.name} has duplicate, empty, or padded set numbers.")
    for column in ("year", "num_parts"):
        values = pd.to_numeric(frame[column], errors="coerce").to_numpy(dtype=float)
        if not np.isfinite(values).all() or not np.equal(values, np.floor(values)).all():
            raise ValueError(f"{path.name} has invalid integer values in {column}.")
    return frame


def validate_vectors(vectors: np.ndarray, count: int) -> None:
    if vectors.dtype != np.float32 or vectors.shape != (count, DIMENSION):
        raise ValueError(f"Expected float32 vectors of shape ({count}, 512); got "
                         f"{vectors.dtype}, {vectors.shape}.")
    if not np.isfinite(vectors).all():
        raise ValueError("Embeddings contain NaN or infinity.")
    norms = np.linalg.norm(vectors, axis=1)
    if not np.allclose(norms, 1.0, atol=1e-4, rtol=0):
        raise ValueError("Embeddings are not unit-normalized. Stop and inspect the old files.")


def load_bundle(root: Path):
    import faiss

    if (root / MANIFEST).exists():
        manifest = json.loads((root / MANIFEST).read_text(encoding="utf-8"))
        recorded = manifest.get("artifact_sha256", {})
        for relative in (CATALOG, EMBEDDINGS, INDEX):
            if recorded.get(relative.as_posix()) != digest(root / relative):
                raise ValueError(f"{relative} differs from the recorded catalogue manifest. "
                                 "Inspect the files before expanding them.")
    frame = read_catalog(root / CATALOG)
    if frame.empty or "image_path" not in frame:
        raise ValueError("The existing CLIP catalogue must contain rows and image_path.")
    vectors = np.load(root / EMBEDDINGS, allow_pickle=False)
    validate_vectors(vectors, len(frame))
    index = faiss.read_index(str(root / INDEX))
    if not isinstance(index, faiss.IndexFlatIP):
        raise ValueError("This upgrade expects the existing FAISS IndexFlatIP index.")
    if index.d != DIMENSION or index.ntotal != len(frame):
        raise ValueError("Catalogue, embeddings, and FAISS index have different sizes.")
    for start in range(0, len(frame), 2048):
        count = min(2048, len(frame) - start)
        reconstructed = index.reconstruct_n(start, count)
        if not np.array_equal(reconstructed, vectors[start:start + count]):
            raise ValueError("FAISS vectors do not match the .npy rows. Do not append yet.")
    return frame, vectors


def select_candidates(full: pd.DataFrame, old: pd.DataFrame, args) -> pd.DataFrame:
    theme = full["theme_name"].astype(str).str.casefold()
    names = full["name"].astype(str)
    mask = (
        ~theme.isin(EXCLUDED_THEMES)
        & ~names.str.contains(EXCLUDED_NAMES, na=False)
        & (pd.to_numeric(full["year"]) >= args.min_year)
        & (pd.to_numeric(full["num_parts"]) >= args.min_parts)
        & full["img_url"].astype(str).str.match(r"^https?://", case=False)
    )
    candidates = full.loc[mask].copy()
    if args.query:
        searchable = (candidates["name"].astype(str) + " "
                      + candidates["set_num"].astype(str) + " "
                      + candidates["theme_name"].astype(str)).str.casefold()
        for word in args.query.casefold().split():
            candidates = candidates.loc[searchable.loc[candidates.index].str.contains(
                word, regex=False, na=False)]
    if args.set_num:
        requested = set(args.set_num)
        candidates = candidates[candidates["set_num"].isin(requested)]
        known = set(candidates["set_num"])
        missing = requested - known
        if missing:
            raise ValueError("Requested IDs are absent or fail the filters: "
                             + ", ".join(sorted(missing)))
    candidates = candidates[~candidates["set_num"].isin(old["set_num"])]
    candidates = candidates.assign(_year=pd.to_numeric(candidates["year"]))
    return candidates.sort_values(["_year", "set_num"], ascending=[False, True],
                                  kind="stable").drop(columns="_year").head(args.add)


@contextmanager
def writer_lock(root: Path):
    """OS releases this lock even if the process is terminated."""
    path = root / "models/clip_expansion.lock"
    path.parent.mkdir(parents=True, exist_ok=True)
    stream = path.open("a+b")
    acquired = False
    try:
        stream.seek(0, 2)
        if stream.tell() == 0:
            stream.write(b"0")
            stream.flush()
        stream.seek(0)
        try:
            if os.name == "nt":
                import msvcrt
                msvcrt.locking(stream.fileno(), msvcrt.LK_NBLCK, 1)
            else:
                import fcntl
                fcntl.flock(stream.fileno(), fcntl.LOCK_EX | fcntl.LOCK_NB)
            acquired = True
        except OSError as error:
            raise ValueError("Another catalogue expansion is already running.") from error
        yield
    finally:
        if acquired:
            stream.seek(0)
            if os.name == "nt":
                import msvcrt
                msvcrt.locking(stream.fileno(), msvcrt.LK_UNLCK, 1)
            else:
                import fcntl
                fcntl.flock(stream.fileno(), fcntl.LOCK_UN)
        stream.close()


def snapshot(root: Path) -> dict:
    return {str(path.as_posix()): digest(root / path) if (root / path).exists() else None
            for path in ARTIFACTS}


def recover_pending(root: Path) -> bool:
    marker = root / PENDING
    if not marker.exists():
        return False
    receipt = json.loads(marker.read_text(encoding="utf-8"))
    backup = (root / receipt["backup"]).resolve()
    if not backup.is_relative_to((root / "models/catalog_backups").resolve()):
        raise ValueError("Recovery backup is outside the expected folder.")
    expected = receipt["original"]
    if set(expected) != {p.as_posix() for p in ARTIFACTS}:
        raise ValueError("Recovery marker has an unexpected artifact list.")
    for relative, expected_hash in expected.items():
        if expected_hash is not None and digest(backup / relative) != expected_hash:
            raise ValueError(f"Backup validation failed for {relative}. Keep FastAPI stopped.")
    print("Restoring the complete previous catalogue from its backup...")
    for relative, expected_hash in expected.items():
        target = root / relative
        if expected_hash is None:
            target.unlink(missing_ok=True)
        else:
            temporary = target.with_name(target.name + ".recovering")
            shutil.copy2(backup / relative, temporary)
            os.replace(temporary, target)
    load_bundle(root)
    if snapshot(root) != expected:
        raise ValueError("Recovery checksum failed. Keep FastAPI stopped.")
    marker.unlink()
    print("Previous catalogue restored and validated.")
    return True


def existing_image(root: Path, row) -> Path | None:
    raw = str(row.get("image_path", "")).replace("\\", "/")
    candidates = [root / "data/images" / f"{row['set_num']}.jpg"]
    if raw:
        path = Path(raw)
        candidates.insert(0, path if path.is_absolute() else root / path)
    for path in candidates:
        if path.is_file():
            try:
                with Image.open(path) as picture:
                    picture.load()
                return path
            except (OSError, ValueError, Image.DecompressionBombError):
                pass
    return None


def download_image(root: Path, row, pause: float) -> Path:
    set_num = str(row["set_num"])
    if not re.fullmatch(r"[A-Za-z0-9][A-Za-z0-9_.-]*", set_num):
        raise ValueError("Set number cannot be used as an image filename.")
    target = root / "data/images" / f"{set_num}.jpg"
    if target.exists():
        try:
            with Image.open(target) as picture:
                picture.load()
            return target
        except (OSError, ValueError, Image.DecompressionBombError):
            pass
    target.parent.mkdir(parents=True, exist_ok=True)
    temporary = target.with_name(target.name + ".downloading")
    request = Request(str(row["img_url"]), headers={"User-Agent": "BrickMatch/1.0"})
    try:
        for attempt in range(3):
            time.sleep(pause)
            try:
                with urlopen(request, timeout=30) as response:
                    data = response.read(20 * 1024 * 1024 + 1)
                if len(data) > 20 * 1024 * 1024:
                    raise ValueError("Image exceeds the 20 MiB download limit.")
                with Image.open(BytesIO(data)) as original:
                    picture = original.convert("RGB")
                    picture.thumbnail((512, 512))
                    picture.save(temporary, format="JPEG")
                    picture.close()
                os.replace(temporary, target)
                return target
            except HTTPError as error:
                if error.code == 429 and attempt == 2:
                    raise RuntimeError("Image server rate limit persists. Retry the expansion later; "
                                       "completed checkpoints have been kept.") from error
                if error.code not in {429, 500, 502, 503, 504} or attempt == 2:
                    raise
                retry_after = error.headers.get("Retry-After", "")
                if retry_after and not retry_after.isdigit():
                    # Do not guess or ignore an HTTP-date retry instruction.
                    raise RuntimeError("Server asked to retry later; rerun the expansion later.") from error
                delay = max(2 ** (attempt + 1), int(retry_after or 0))
                if delay > 60:
                    raise RuntimeError("Server asked to wait more than a minute; retry the expansion later.") from error
                time.sleep(delay)
            except (URLError, TimeoutError):
                if attempt == 2:
                    raise
                time.sleep(2 ** (attempt + 1))
    finally:
        temporary.unlink(missing_ok=True)
    raise RuntimeError("Image download did not complete.")


class ClipEncoder:
    def __init__(self, root: Path, device: str, processor_mode: str):
        import torch
        from transformers import CLIPModel, CLIPProcessor

        self.torch = torch
        self.device = ("cuda" if torch.cuda.is_available() else "cpu") if device == "auto" else device
        if self.device == "cuda" and not torch.cuda.is_available():
            raise ValueError("CUDA is unavailable. Use --device cpu or --device auto.")
        previous = {}
        if (root / MANIFEST).exists():
            previous = json.loads((root / MANIFEST).read_text(encoding="utf-8"))
        revision = previous.get("encoder", {}).get("revision")
        if previous and previous.get("encoder", {}).get("model") != MODEL_NAME:
            raise ValueError("The recorded encoder does not match this script's CLIP model.")
        print(f"Loading {MODEL_NAME} on {self.device}...")
        self.model = CLIPModel.from_pretrained(MODEL_NAME, revision=revision).to(self.device).float()
        self.model.eval()
        if self.model.config.projection_dim != DIMENSION:
            raise ValueError("The loaded CLIP model does not project to 512 dimensions.")
        revision = getattr(self.model.config, "_commit_hash", None) or revision
        processor_args = {"revision": revision}
        if processor_mode != "auto":
            processor_args["use_fast"] = processor_mode == "fast"
        self.processor = CLIPProcessor.from_pretrained(MODEL_NAME, **processor_args)
        versions = {}
        for package in ("torch", "transformers", "Pillow", "numpy"):
            versions[package] = importlib.metadata.version(package)
        self.identity = {
            "model": MODEL_NAME,
            "revision": revision,
            "image_processor_class": type(self.processor.image_processor).__name__,
            "image_processor": self.processor.image_processor.to_dict(),
            "versions": versions,
            "dimension": DIMENSION,
            "precision": "float32",
            "normalization": "L2",
            "download_preprocessing": "RGB; thumbnail 512x512; Pillow default JPEG; reopen JPEG",
            "extraction": "vision_model.pooler_output -> visual_projection -> L2",
        }
        encoded = json.dumps(self.identity, sort_keys=True, default=str).encode("utf-8")
        self.identity = json.loads(encoded)
        self.key = hashlib.sha256(encoded).hexdigest()[:24]

    def encode(self, paths: list[Path]) -> np.ndarray:
        images = []
        try:
            for path in paths:
                with Image.open(path) as original:
                    images.append(original.convert("RGB"))
            inputs = self.processor(images=images, return_tensors="pt")
            with self.torch.inference_mode():
                # Use the projection explicitly: the raw vision pooler has 768 values.
                vision = self.model.vision_model(
                    pixel_values=inputs["pixel_values"].to(self.device), return_dict=True)
                projected = self.model.visual_projection(vision.pooler_output)
                features = self.torch.nn.functional.normalize(projected.float(), p=2, dim=-1)
            vectors = np.ascontiguousarray(features.cpu().numpy(), dtype=np.float32)
            validate_vectors(vectors, len(paths))
            return vectors
        finally:
            for image in images:
                image.close()


def check_encoder_compatibility(root: Path, old, old_vectors, encoder) -> None:
    # A spot check detects common encoder/preprocessing mismatches; it is not
    # proof that every legacy catalogue row was originally labelled correctly.
    selected = []
    preferred = np.linspace(0, len(old) - 1, min(3, len(old)), dtype=int).tolist()
    fallback = np.linspace(0, len(old) - 1, min(30, len(old)), dtype=int).tolist()
    for idx in dict.fromkeys(preferred + fallback):
        path = existing_image(root, old.iloc[int(idx)])
        if path is not None:
            selected.append((int(idx), path))
        if len(selected) == 3:
            break
    if not selected:
        raise ValueError("No original local images were found for the encoder compatibility check.")
    fresh = encoder.encode([path for _, path in selected])
    stored = old_vectors[[idx for idx, _ in selected]]
    similarity = np.sum(fresh * stored, axis=1) / np.linalg.norm(stored, axis=1)
    print("Old-image compatibility check:", ", ".join(f"{value:.6f}" for value in similarity))
    if float(similarity.min()) < 0.999:
        raise ValueError("Encoder compatibility check failed. Nothing was installed. Use the "
                         "original environment/model and inspect image preprocessing; do not "
                         "lower the threshold to force an update.")


def read_checkpoint(path: Path, row, image_path: Path, key: str):
    if not path.exists():
        return None
    try:
        with np.load(path, allow_pickle=False) as data:
            if (str(data["key"].item()) != key
                    or str(data["set_num"].item()) != str(row["set_num"])
                    or str(data["url"].item()) != str(row["img_url"])
                    or str(data["image_hash"].item()) != digest(image_path)):
                return None
            # Metadata and vector are saved together; use the current metadata
            # after confirming this is still the same set and source image.
            recorded = json.loads(str(data["row"].item()))
            if recorded["set_num"] != str(row["set_num"]):
                return None
            vector = data["vector"].copy()
        if vector.shape != (DIMENSION,):
            return None
        validate_vectors(vector.reshape(1, -1), 1)
        return vector
    except (OSError, ValueError, KeyError, EOFError, BadZipFile):
        return None


def write_checkpoint(path: Path, row, image_path: Path, vector, key: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(path.name + ".tmp")
    record = {str(k): (v.item() if isinstance(v, np.generic) else v) for k, v in row.items()}
    with temporary.open("wb") as stream:
        np.savez_compressed(stream, key=np.array(key), set_num=np.array(str(row["set_num"])),
                            url=np.array(str(row["img_url"])), image_hash=np.array(digest(image_path)),
                            row=np.array(json.dumps(record)), vector=vector)
        stream.flush()
        os.fsync(stream.fileno())
    os.replace(temporary, path)


def gather_additions(root: Path, candidates, encoder, batch_size: int, pause: float):
    cache = root / "models/clip_incremental_cache" / encoder.key
    records, vectors, failed = [], [], []
    reused = 0
    for start in range(0, len(candidates), batch_size):
        batch = candidates.iloc[start:start + batch_size]
        ready, missing = [], []
        for _, source in batch.iterrows():
            row = source.to_dict()
            try:
                path = download_image(root, row, pause)
            except (OSError, ValueError, Image.DecompressionBombError) as error:
                failed.append({"set_num": str(row["set_num"]), "error": str(error)[:300]})
                print(f"Skipped {row['set_num']}: {error}")
                continue
            row["image_path"] = path.relative_to(root).as_posix()
            checkpoint = cache / f"{row['set_num']}.npz"
            vector = read_checkpoint(checkpoint, row, path, encoder.key)
            entry = {"row": row, "path": path, "checkpoint": checkpoint, "vector": vector}
            ready.append(entry)
            if vector is None:
                missing.append(entry)
            else:
                reused += 1
        if missing:
            computed = encoder.encode([entry["path"] for entry in missing])
            for entry, vector in zip(missing, computed):
                write_checkpoint(entry["checkpoint"], entry["row"], entry["path"], vector, encoder.key)
                entry["vector"] = vector
        for entry in ready:
            records.append(entry["row"])
            vectors.append(entry["vector"])
        print(f"Processed {min(start + batch_size, len(candidates))}/{len(candidates)} candidates; "
              f"ready {len(records)}; reused checkpoints {reused}; skipped {len(failed)}")
    matrix = np.stack(vectors).astype(np.float32) if vectors else np.empty((0, DIMENSION), np.float32)
    return records, matrix, failed, reused


def install_bundle(root: Path, old, old_vectors, records, added_vectors,
                   original_snapshot: dict, encoder_identity: dict, failed: list) -> Path:
    import faiss

    run_id = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ") + "_" + uuid4().hex[:8]
    stage = root / "models/clip_incremental_runs" / run_id
    backup = root / "models/catalog_backups" / run_id
    for relative in ARTIFACTS:
        (stage / relative).parent.mkdir(parents=True, exist_ok=True)
    additions = pd.DataFrame(records).reindex(columns=old.columns, fill_value="")
    combined = pd.concat([old, additions], ignore_index=True)
    matrix = np.ascontiguousarray(np.vstack([old_vectors, added_vectors]), dtype=np.float32)
    if combined["set_num"].duplicated().any():
        raise ValueError("Duplicate set number detected before publication.")
    validate_vectors(matrix, len(combined))
    combined.to_csv(stage / CATALOG, index=False)
    np.save(stage / EMBEDDINGS, matrix, allow_pickle=False)
    index = faiss.IndexFlatIP(DIMENSION)
    index.add(matrix)
    faiss.write_index(index, str(stage / INDEX))
    reread, rebuilt = load_bundle(stage)
    pd.testing.assert_frame_equal(reread.iloc[:len(old)].reset_index(drop=True), old,
                                  check_dtype=False, check_exact=False, rtol=1e-14, atol=0)
    if not np.array_equal(rebuilt[:len(old_vectors)], old_vectors):
        raise ValueError("Original embeddings were changed. Nothing was installed.")
    write_json(stage / MANIFEST, {
        "schema_version": 1, "encoder": encoder_identity, "run": run_id,
        "previous_rows": len(old), "added_rows": len(records), "total_rows": len(combined),
        "added_set_numbers": [str(row["set_num"]) for row in records], "skipped": failed,
        "artifact_sha256": {p.as_posix(): digest(stage / p) for p in (CATALOG, EMBEDDINGS, INDEX)},
    })
    if snapshot(root) != original_snapshot:
        raise ValueError("Existing artifacts changed while the script ran. Nothing was installed.")
    for relative in ARTIFACTS:
        source = root / relative
        if source.exists():
            destination = backup / relative
            destination.parent.mkdir(parents=True, exist_ok=True)
            shutil.copy2(source, destination)
    if snapshot(backup) != original_snapshot:
        raise ValueError("Backup checksum verification failed. Nothing was installed.")
    write_json(backup / "snapshot.json", original_snapshot)
    # Individual file replacements are atomic; the group is not. The marker
    # remains until all replacements validate, enabling recovery after a crash.
    write_json(root / PENDING, {
        "backup": backup.relative_to(root).as_posix(), "original": original_snapshot,
    })
    try:
        for relative in ARTIFACTS:
            os.replace(stage / relative, root / relative)
        load_bundle(root)
        for relative in ARTIFACTS:
            # The manifest is not self-hashed; the other artifact hashes are in it.
            if relative == MANIFEST:
                continue
            actual = digest(root / relative)
            expected = json.loads((root / MANIFEST).read_text(encoding="utf-8"))["artifact_sha256"][relative.as_posix()]
            if actual != expected:
                raise ValueError(f"Published checksum mismatch: {relative}")
        (root / PENDING).unlink()
    except BaseException:
        print("Installation interrupted; attempting to restore the previous catalogue.")
        recover_pending(root)
        raise
    return backup


def parse_args():
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--root", type=Path, default=Path(__file__).resolve().parents[1],
                        help="BrickMatch root; defaults to the parent of src/.")
    actions = parser.add_mutually_exclusive_group()
    actions.add_argument("--dry-run", action="store_true", help="Preview candidates without downloads or writes.")
    actions.add_argument("--check", action="store_true", help="Validate current catalogue, array and FAISS index only.")
    actions.add_argument("--recover", action="store_true", help="Restore a pending interrupted installation from backup.")
    parser.add_argument("--add", type=int, default=200, help="Maximum NEW candidate sets to attempt (default: 200).")
    parser.add_argument("--query", default="", help="Require every query word in name/theme/set number.")
    parser.add_argument("--set-num", action="append", default=[], help="Exact set ID; repeat to select several.")
    parser.add_argument("--min-year", type=int, default=2010)
    parser.add_argument("--min-parts", type=int, default=100)
    parser.add_argument("--batch-size", type=int, default=8)
    parser.add_argument("--pause", type=float, default=0.5, help="Seconds before image download attempts.")
    parser.add_argument("--device", choices=("auto", "cpu", "cuda"), default="auto")
    parser.add_argument("--processor", choices=("auto", "slow", "fast"), default="auto",
                        help="Keep auto unless matching a known original image processor.")
    args = parser.parse_args()
    if args.add < 1 or args.batch_size < 1 or args.min_parts < 0 or args.pause < 0:
        parser.error("add and batch-size must be positive; min-parts and pause cannot be negative.")
    return args


def run(args) -> None:
    root = args.root.resolve()
    print("Project:", root)
    if args.recover:
        with writer_lock(root):
            if not recover_pending(root):
                print("No pending installation to recover.")
        return
    if (root / PENDING).exists():
        raise ValueError("An interrupted installation needs recovery. Keep FastAPI stopped and run "
                         "python src/expand_clip_catalog.py --recover first.")
    if args.check or args.dry_run:
        old, vectors = load_bundle(root)
        print(f"Validated: {len(old):,} catalogue rows, {len(vectors):,} embeddings, "
              f"{len(old):,} FAISS vectors; dimension {vectors.shape[1]}.")
        if args.check:
            return
        full = read_catalog(root / "data/processed/lego_cleaned.csv")
        candidates = select_candidates(full, old, args)
        print(f"New candidate sets selected: {len(candidates)} (maximum {args.add})")
        print(candidates[["set_num", "name", "theme_name", "year", "num_parts"]].head(20).to_string(index=False))
        print("Dry run only: no images downloaded and no files changed.")
        return
    with writer_lock(root):
        if (root / PENDING).exists():
            raise ValueError("A pending install needs --recover before expansion.")
        original = snapshot(root)
        old, old_vectors = load_bundle(root)
        full = read_catalog(root / "data/processed/lego_cleaned.csv")
        candidates = select_candidates(full, old, args)
        print(f"Existing indexed sets: {len(old):,}")
        print(f"New candidate sets selected: {len(candidates)} (maximum {args.add})")
        if candidates.empty:
            print("Nothing to add. Matching sets may already be indexed, filtered out, or absent from lego_cleaned.csv.")
            return
        print(candidates[["set_num", "name"]].head(10).to_string(index=False))
        encoder = ClipEncoder(root, args.device, args.processor)
        check_encoder_compatibility(root, old, old_vectors, encoder)
        records, added, failed, reused = gather_additions(root, candidates, encoder, args.batch_size, args.pause)
        if not records:
            raise ValueError("No new images could be embedded. Existing catalogue was not changed.")
        backup = install_bundle(root, old, old_vectors, records, added, original, encoder.identity, failed)
        print("\nCATALOGUE EXPANSION COMPLETE")
        print(f"Previous indexed sets: {len(old):,}")
        print(f"New sets added:        {len(records):,}")
        print(f"Total indexed sets:   {len(old) + len(records):,}")
        print(f"Skipped downloads:    {len(failed):,}")
        print(f"Checkpoints reused:   {reused:,}")
        print("Backup:", backup.relative_to(root))
        print("Restart FastAPI to reload the catalogue and clear search/PCA/session caches.")


if __name__ == "__main__":
    try:
        run(parse_args())
    except KeyboardInterrupt:
        print("\nStopped. Completed embedding checkpoints remain available for the next run.")
        print("If models/clip_install_pending.json exists, run --recover before restarting FastAPI.")
        sys.exit(130)
    except Exception as error:
        print(f"\nERROR: {error}", file=sys.stderr)
        print("If models/clip_install_pending.json exists, keep FastAPI stopped and run --recover.", file=sys.stderr)
        sys.exit(1)
