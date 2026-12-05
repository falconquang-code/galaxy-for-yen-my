# Thiên Hà Tình Yêu — Dành Riêng Cho Trịnh Yến My

Trang web quà tặng 3D & Motion Graphics tương tác xây dựng bằng **Vite + Three.js + GLSL Shaders + UnrealBloom + GSAP**, gồm 5 nhịp mở thiên hà chuẩn điện ảnh và 8 bức ảnh kỷ niệm độc nhất đã tự động lọc trùng lặp từ bộ ảnh gốc.

## Xem nhanh ngay không cần server

Mở trực tiếp file đơn [`dist/index.html`](./dist/index.html) (`~2.73 MB`, đã đóng gói nội tuyến CSS, JS và cả 8 ảnh `.webp`) trên Chrome, Cốc Cốc hoặc Edge.

## Chỉnh sửa lời nhắn & dựng lại

1. Sửa tiêu đề, lời nhắn và cụm chữ bay trong [`src/data/memories.js`](./src/data/memories.js).
2. Cài đặt gói và chạy xem trực tiếp hoặc build lại:
   ```powershell
   npm install
   npm run dev    # Xem trực tiếp tại http://localhost:5173
   npm run build  # Cập nhật lại file đơn dist/index.html
   ```

## Chia sẻ link online

- **Netlify Drop / Vercel**: kéo thả thư mục `dist/` hoặc kết nối trực tiếp repo này trên Vercel/Netlify để tạo link gửi tặng.
- **GitHub Pages**: nếu muốn bật GitHub Pages miễn phí, chuyển repo sang Public và chọn xuất bản thư mục `dist/` (hoặc dùng workflow deploy).
