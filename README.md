# AI learning browser demos

ชุดตัวอย่างเล็กสำหรับเรียนรู้พื้นฐาน ML / computer vision — รันในเครื่องหรือเบราว์เซอร์ได้ง่าย

| โฟลเดอร์              | เนื้อหา |
|----------------------|---------|
| `ai-learn-lab/`      | จุด 2 มิติ + logistic regression / gradient descent (Python stdlib เซิร์ฟเวอร์) |
| `object-detection-lab/` | ตรวจจับวัตถุ COCO-SSD ด้วย TensorFlow.js ในเบราว์เซอร์ |

## รันอย่างไร

**AI Learn Lab**

```bash
cd ai-learn-lab
python3 app.py
```

เปิด http://127.0.0.1:8765/

**Object detection**

```bash
cd object-detection-lab
python3 serve.py
```

เปิด http://127.0.0.1:8780/ (ครั้งแรกต้องต่อเน็ตเพื่อโหลดโมเดล)

## Topics

ค้นหา repo นี้บน GitHub ได้จาก **Topics** เช่น `ai`, `machine-learning`, `tensorflow-js`, `object-detection`, `education`

## ขึ้น GitHub

ที่เครื่องนี้ยังไม่ได้ล็อกอิน GitHub CLI (`gh auth login`)

1. ล็อกอิน:

   ```bash
   gh auth login
   ```

2. จากโฟลเดอร์นี้ สร้าง repo **ชื่อแนะนำ** `ai-learning-browser-demos` (มีคำว่า AI), push และติด Topics:

   ```bash
   cd /Users/ake/Code/Playground/AI
   gh repo create ai-learning-browser-demos --public --source=. --remote=origin \
     --description "ไทย/EN demos: logistic regression UI + TF.js COCO object detection" \
     --push
   gh repo edit $(gh repo view --json nameWithOwner -q .nameWithOwner) \
     --add-topic ai --add-topic machine-learning --add-topic education \
     --add-topic browser --add-topic javascript --add-topic tensorflow-js \
     --add-topic python --add-topic computer-vision --add-topic object-detection
   ```

   (Topics ของ GitHub คือป้ายค้นหา `/topics/ai`; ไม่ใช่ git tag เสมอไป — ถ้าต้องการ **Git tag เวอร์ชัน** ใช้ `git tag -a v0.1.0 -m "first release"` แล้ว `git push --tags`)

ถ้ไม่ใช้ `gh` ให้สร้าง repo ว่างบนเว็บ GitHub (ชื่อเช่น `ai-learning-browser-demos`) แล้ว:

```bash
git remote add origin https://github.com/YOUR_USERNAME/ai-learning-browser-demos.git
git push -u origin main
```
จากหน้า repo → **About** gear → เพิ่ม Topics ให้เหมือนรายการด้านบน