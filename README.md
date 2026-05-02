# AI Learning — Object Detection

ตรวจจับวัตถุในภาพด้วย **COCO-SSD** และ **TensorFlow.js** ในเบราว์เซอร์ แสดงผลกรอบและชื่อคลาส (UI ไทย + ชื่ออังกฤษกำกับ) ใช้ฟอนต์ **Noto Sans Thai** / Noto Sans

## รัน

```bash
python3 serve.py
```

เปิด http://127.0.0.1:8780/ (ครั้งแรกต้องต่ออินเทอร์เน็ตเพื่อโหลดโมเดลจาก CDN)

โปรเจ็กต์นี้ใช้ไลบรารี Python มาตรฐานอย่างเดียวใน `serve.py` — ไฟล์ `requirements.txt` ระบุว่าไม่บังคับติดตั้งแพ็กเกจเพิ่ม

## Repo กับโฟลเดอร์อื่นในเครื่อง

ถ้ามี **`ai-learn-lab/`** อยู่ข้างๆ (`logistic regression` แบบจุด 2 มิติ) โฟลเดอร์นั้นถูก **ignore** ไม่เข้ามาใน repo นี้ — เก็บเป็น demo แยกในเครื่องได้

## Topics (แนะนำบน GitHub)

`ai` `machine-learning` `education` `browser` `javascript` `tensorflow-js` `python` `computer-vision` `object-detection` `coco-ssd`

## Git tag เวอร์ชัน

```bash
git tag -a v0.1.0 -m "first release"
git push origin v0.1.0
```

## ผูกกับ GitHub

```bash
git remote add origin https://github.com/YOUR_USERNAME/ai-learning-object-detection.git
# หรือ git remote set-url origin …
git push -u origin main
```
