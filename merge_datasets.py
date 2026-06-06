from pathlib import Path
import shutil


ROOT = Path(__file__).resolve().parent
OUTPUT_ROOT = ROOT / "dataset_final"

DATASETS = [
    {
        "name": "DATASET1",
        "prefix": "waste",
        "root": ROOT / "DATASET1",
        "class_map": {0: 1},
        "splits": ["train", "valid", "test"],
    },
    {
        "name": "DATASET2",
        "prefix": "pothole",
        "root": ROOT / "DATASET2",
        "class_map": {0: 0},
        "splits": ["train", "valid"],
    },
]

FINAL_YAML = """path: dataset_final
train: train/images
val: valid/images
test: test/images

nc: 2
names:
  0: pothole
  1: waste
"""

IMAGE_EXTENSIONS = {".jpg", ".jpeg", ".png", ".bmp", ".webp"}


def ensure_output_dirs() -> None:
    for split in ("train", "valid", "test"):
        (OUTPUT_ROOT / split / "images").mkdir(parents=True, exist_ok=True)
        (OUTPUT_ROOT / split / "labels").mkdir(parents=True, exist_ok=True)


def clear_existing_output() -> None:
    for split in ("train", "valid", "test"):
        for kind in ("images", "labels"):
            target = OUTPUT_ROOT / split / kind
            if not target.exists():
                continue
            for item in target.iterdir():
                if item.is_file():
                    item.unlink()


def remap_label_file(source: Path, destination: Path, class_map: dict[int, int]) -> None:
    lines_out = []
    with source.open("r", encoding="utf-8") as handle:
        for raw_line in handle:
            stripped = raw_line.strip()
            if not stripped:
                continue
            parts = stripped.split()
            class_id = int(parts[0])
            if class_id not in class_map:
                raise ValueError(f"Unexpected class id {class_id} in {source}")
            parts[0] = str(class_map[class_id])
            lines_out.append(" ".join(parts))

    destination.write_text("\n".join(lines_out) + ("\n" if lines_out else ""), encoding="utf-8")


def merge_split(dataset: dict, split: str) -> tuple[int, int]:
    images_dir = dataset["root"] / split / "images"
    labels_dir = dataset["root"] / split / "labels"

    if not images_dir.exists() or not labels_dir.exists():
        return 0, 0

    copied_images = 0
    copied_labels = 0

    for image_path in sorted(images_dir.iterdir()):
        if not image_path.is_file() or image_path.suffix.lower() not in IMAGE_EXTENSIONS:
            continue

        new_stem = f"{dataset['prefix']}_{image_path.stem}"
        output_image = OUTPUT_ROOT / split / "images" / f"{new_stem}{image_path.suffix.lower()}"
        shutil.copy2(image_path, output_image)
        copied_images += 1

        label_path = labels_dir / f"{image_path.stem}.txt"
        if not label_path.exists():
            print(f"Missing label for image: {image_path}")
            continue

        output_label = OUTPUT_ROOT / split / "labels" / f"{new_stem}.txt"
        remap_label_file(label_path, output_label, dataset["class_map"])
        copied_labels += 1

    return copied_images, copied_labels


def write_final_yaml() -> None:
    (OUTPUT_ROOT / "data.yaml").write_text(FINAL_YAML, encoding="utf-8")


def main() -> None:
    ensure_output_dirs()
    clear_existing_output()

    print("Merging datasets into dataset_final...")
    for dataset in DATASETS:
        print(f"\n{dataset['name']}")
        for split in dataset["splits"]:
            image_count, label_count = merge_split(dataset, split)
            if image_count == 0 and label_count == 0:
                print(f"  {split}: skipped (folder not found)")
                continue
            print(f"  {split}: {image_count} images, {label_count} labels")

    write_final_yaml()
    print("\nFinished.")
    print(f"Final config: {OUTPUT_ROOT / 'data.yaml'}")


if __name__ == "__main__":
    main()
