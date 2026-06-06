from ultralytics import YOLO

def main():
    model = YOLO("runs/detect/pothole_waste_v1/weights/best.pt")

    metrics = model.val(
        data="dataset_final/data.yaml",
        split="test",
        conf=0.25,
        iou=0.5,
        workers=0,
        plots=True
    )

    print("\n" + "═"*50)
    print("  FINAL EVALUATION RESULTS")
    print("═"*50)
    print(f"  mAP@0.5        : {metrics.box.map50:.4f}  {'✅' if metrics.box.map50 >= 0.70 else '⏳'}")
    print(f"  mAP@0.5:0.95   : {metrics.box.map:.4f}")
    print(f"  Precision      : {metrics.box.mp:.4f}")
    print(f"  Recall         : {metrics.box.mr:.4f}")
    print("─"*50)
    print("  Per-Class Breakdown:")
    class_names = ["pothole", "waste"]
    for i, name in enumerate(class_names):
        if i < len(metrics.box.ap50):
            ap = metrics.box.ap50[i]
            print(f"  {name:<12} : AP@0.5 = {ap:.4f}  {'✅' if ap >= 0.70 else '⏳'}")
        else:
            print(f"  {name:<12} : AP@0.5 = N/A  ⚠️  (no images of this class in test set)")
    print("═"*50)

if __name__ == "__main__":
    main()
    
    
    
    
    
    