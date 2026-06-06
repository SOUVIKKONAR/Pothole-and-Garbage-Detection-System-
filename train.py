from ultralytics import YOLO
import time

epoch_times = []
epoch_start = None

def on_train_epoch_start(trainer):
    global epoch_start
    epoch_start = time.time()

def on_train_epoch_end(trainer):
    global epoch_start, epoch_times
    elapsed = time.time() - epoch_start
    epoch_times.append(elapsed)

    current_epoch = trainer.epoch + 1
    total_epochs = trainer.epochs
    remaining_epochs = total_epochs - current_epoch

    recent = epoch_times[-5:]
    avg_time = sum(recent) / len(recent)
    eta_seconds = avg_time * remaining_epochs

    def fmt(s):
        h, m, s = int(s//3600), int((s%3600)//60), int(s%60)
        return f"{h}h {m}m {s}s" if h > 0 else f"{m}m {s}s" if m > 0 else f"{s}s"

    m = trainer.metrics
    map50     = m.get("metrics/mAP50(B)",     None)
    map5095   = m.get("metrics/mAP50-95(B)",  None)
    precision = m.get("metrics/precision(B)", None)
    recall    = m.get("metrics/recall(B)",    None)
    box_loss  = m.get("train/box_loss",       None)
    cls_loss  = m.get("train/cls_loss",       None)

    print(f"\n{'═'*62}")
    print(f"  Epoch     : {current_epoch} / {total_epochs}")
    print(f"  Time      : {fmt(elapsed)}  |  Avg: {fmt(avg_time)}  |  ETA: {fmt(eta_seconds)}")
    print(f"{'─'*62}")

    if map50 is not None:
        print(f"  mAP@0.5        : {map50:.4f}  {'✅' if map50 >= 0.70 else '⏳'}")
        if map5095   is not None: print(f"  mAP@0.5:0.95   : {map5095:.4f}")
        if precision is not None: print(f"  Precision      : {precision:.4f}")
        if recall    is not None: print(f"  Recall         : {recall:.4f}")
        print(f"{'─'*62}")
        if box_loss  is not None: print(f"  Box Loss       : {box_loss:.4f}")
        if cls_loss  is not None: print(f"  Cls Loss       : {cls_loss:.4f}")
    else:
        print(f"  Accuracy metrics available from epoch 2 onwards")

    print(f"{'═'*62}\n")

def main():
    print("🚀 Starting GPU training on RTX 3070 Ti...")

    model = YOLO("yolov8s.pt")

    model.add_callback("on_train_epoch_start", on_train_epoch_start)
    model.add_callback("on_train_epoch_end",   on_train_epoch_end)

    model.train(
        data="dataset_final/data.yaml",
        epochs=200,
        imgsz=640,
        device=0,
        batch=16,
        workers=2,
        optimizer="AdamW",
        lr0=0.01,
        lrf=0.001,
        warmup_epochs=5,
        weight_decay=0.0005,
        patience=0,
        mosaic=1.0,
        fliplr=0.5,
        flipud=0.1,
        degrees=10.0,
        scale=0.5,
        hsv_h=0.015,
        hsv_s=0.7,
        hsv_v=0.4,
        project="runs/detect",
        name="pothole_waste_v1",      # ✅ matches new dataset
        save_period=10,
        val=True,
        plots=True,
    )

    print("\n✅ Training complete!")
    print("📁 Best weights: runs/detect/pothole_waste_v1/weights/best.pt")

if __name__ == "__main__":
    main()
    