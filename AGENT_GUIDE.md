# AGENT_GUIDE.md — Playbook thêm dự án ESP32 mới

Tài liệu này là quy trình chuẩn để AI Agent (hoặc chủ dự án) thêm một dự án ESP32 mới vào Hub một cách tự động, an toàn và khớp 100% giữa 3D ↔ Code ↔ Bảng Pinout ↔ File `.zip`.

## 1. Cấu trúc thư mục mỗi dự án

Mỗi dự án nằm tại `content/projects/<slug>/`:

```text
content/projects/<slug>/
├── project.json          # Metadata, bố trí tọa độ mm, dây nối, codeRefs, interactions, và khối `en` (tùy chọn)
├── article.mdx           # Bài viết kỹ thuật tiếng Việt
├── article.en.mdx        # Bài viết kỹ thuật tiếng Anh (tùy chọn, fallback về article.mdx)
└── firmware/             # Mã nguồn gốc (Single Source of Truth -> web & .zip)
    ├── CMakeLists.txt
    └── main/
        ├── app_main.cpp
        └── wifipass.example.h
```

## 2. Vệ sinh bảo mật (Bắt buộc trước khi đưa firmware vào repo)

1. Tuyệt đối **không** copy các thư mục `build/`, `managed_components/`, file `sdkconfig`, `wifipass.h`, `secrets.h`, `.env`.
2. Nếu firmware có cấu hình Wi-Fi/MQTT nhạy cảm:
   - Đổi tên thành `wifipass.example.h` và thay toàn bộ chuỗi thật bằng placeholder bắt đầu bằng `YOUR_` (ví dụ `#define WIFI_PASSWORD "YOUR_WIFI_PASSWORD"`).
   - Trong code C++, dùng `#if __has_include("wifipass.h")` để ưu tiên file local (đã gitignore) và fallback sang `wifipass.example.h`.
3. `npm run validate:projects` sẽ tự động fail build nếu phát hiện file hoặc mật khẩu thật.

## 3. Quy ước hệ tọa độ & linh kiện 3D (`src/hardware/parts/registry.ts`)

- Toàn bộ tọa độ trong `project.json` và `registry.ts` dùng **milimet (`mm`)** thực tế (bên trong Three.js nhân hệ số `MM_TO_UNIT = 0.1`, tức `1 unit = 10 mm`).
- **Quy tắc Pivot:** tâm mặt đáy linh kiện nằm ở `Y = 0`, cổng USB / mặt chính hướng `+Z`.
- Nếu dự án cần linh kiện mới chưa có trong `PARTS_REGISTRY`:
  1. Thêm definition vào `src/hardware/parts/registry.ts` với `dimensionsMm`, `pins` (`posMm`, `normal`, `kind`).
  2. Thêm mesh procedural tương ứng vào `src/hardware/parts/procedural/` và đăng ký trong `src/hardware/parts/PartRenderer.tsx`.
  3. (Tùy chọn) Khi có file `.glb` thật từ Blender/GrabCAD, nén bằng `./scripts/optimize-model.sh in.glb public/models/<part>.glb` (ngân sách `<= 350 KB`), rồi khai báo `model: { glbPath, scale, offsetMm, movableNodes }` trong `registry.ts` để giữ nguyên 100% tọa độ chân pin.

## 4. Quy tắc viết `project.json`

1. **`parts[]`**: Đặt các linh kiện tách nhau ít nhất `40–80 mm` trên trục `X`/`Z` (`positionMm: [x, 0, z]`) để dây không chồng chéo.
2. **`wires[]`**:
   - Tên `part` và `pin` phải khớp chính xác với `instanceId` và key trong `PARTS_REGISTRY[partId].pins`.
   - **Dây tín hiệu** (`gpio`, `pwm`, `touch`, `i2c`, `spi`, `uart`): **BẮT BUỘC** có `codeRefs[]`. Ưu tiên `symbol` hoặc `range` để không cần sửa firmware gốc; chỉ dùng `anchor` (`// @wire:<tag>`) khi cần gom khối logic phức tạp.
   - **Dây nguồn** (`5v`, `3v3`, `gnd`): có thể bỏ trống `codeRefs`, nhưng **BẮT BUỘC** ghi `powerNote` giải thích dòng tải / tụ lọc / mass chung.
3. **`interactions[]`** (tùy chọn):
   - `kind: "toggle"` cho nút nhấn / cảm ứng / relay (`target: { part, prop }`).
   - `kind: "slider"` cho servo / dimmer (`min`, `max`, `default`, `presets`).

## 5. Checklist xác minh bắt buộc (Chạy tới khi Exit 0)

Sau khi tạo xong project mới, Agent phải chạy lần lượt:

```bash
npm run validate:projects
npm run build:zips
npm test
npm run typecheck
npm run build
```

Sau khi sửa cấu trúc code trong `src/`, cập nhật knowledge graph bằng:

```bash
/opt/miniconda3/bin/graphify update . --force
```
