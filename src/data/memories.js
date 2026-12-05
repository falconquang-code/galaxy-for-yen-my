/**
 * Dữ liệu cá nhân hóa cho trang web Thiên Hà Tình Yêu — Trịnh Yến My.
 * Bạn có thể chỉnh sửa tiêu đề, lời nhắn và các dòng chữ bay quanh thiên hà ngay tại file này.
 */

import photo01 from "../assets/photos/memory-01.webp";
import photo02 from "../assets/photos/memory-02.webp";
import photo03 from "../assets/photos/memory-03.webp";
import photo04 from "../assets/photos/memory-04.webp";
import photo05 from "../assets/photos/memory-05.webp";
import photo06 from "../assets/photos/memory-06.webp";
import photo07 from "../assets/photos/memory-07.webp";
import photo08 from "../assets/photos/memory-08.webp";

export const GALAXY_CONFIG = {
  recipientName: "Trịnh Yến My",
  eyebrow: "DÀNH RIÊNG CHO TRỊNH YẾN MY",
  introTitleLine1: "Thiên Hà Tình Yêu",
  introTitleLine2: "Dành Riêng Cho Em",
  introSubtitle: "MỘT VŨ TRỤ NHỎ LƯU GIỮ NHỮNG KHOẢNH KHẮC CỦA HAI TA",
  introCta: "BƯỚC VÀO VŨ TRỤ CỦA CHÚNG TA",
  introPortrait: photo01,
  introPortraitAlt: "Trịnh Yến My mỉm cười dịu dàng",
  hudLabel: "Trịnh Yến My • My Universe",
  hudHint: "Kéo để xoay thiên hà • Cuộn để thu phóng • Chạm vào ảnh để mở kỷ niệm",
};

/**
 * 8 bức ảnh kỷ niệm độc nhất (đã tự động lọc bỏ 7 ảnh chụp liên tiếp trùng lặp từ thư mục gốc).
 * Tất cả giữ nguyên tỷ lệ dọc 3:4 để hiển thị sắc nét và tự nhiên.
 */
export const MEMORIES = [
  {
    id: 1,
    image: photo01,
    texture: photo01,
    title: "Nụ Cười Làm Vũ Trụ Dừng Lại",
    message:
      "Chỉ cần một nụ cười dịu dàng của em thôi, cả bầu trời đêm trong anh đều sáng bừng lên.",
    tag: "My Sunshine",
  },
  {
    id: 2,
    image: photo02,
    texture: photo02,
    title: "Em Là Điều Đẹp Nhất",
    message:
      "Giữa hàng tỷ vì sao ngoài kia, ánh mắt của em vẫn luôn là nơi anh muốn ngắm nhìn lâu nhất.",
    tag: "Pure Magic",
  },
  {
    id: 3,
    image: photo03,
    texture: photo03,
    title: "Hai Đứa Mình & Chú Mèo Nhỏ",
    message:
      "Mỗi lần đứng cạnh em, ngay cả những khoảnh khắc bình dị nhất cũng hóa thành kỷ niệm vô giá.",
    tag: "Us Together",
  },
  {
    id: 4,
    image: photo04,
    texture: photo04,
    title: "Bình Yên Khi Em Tựa Vai",
    message:
      "Cảm ơn em vì đã luôn ở đây, dịu dàng nghiêng đầu tựa vào vai anh như thế — My safe place.",
    tag: "My Safe Place",
  },
  {
    id: 5,
    image: photo05,
    texture: photo05,
    title: "Cặp Đôi Tinh Nghịch",
    message:
      "Thích cách hai đứa mình chẳng cần phải hoàn hảo, chỉ cần ở bên nhau là đủ vui đến quên cả thời gian.",
    tag: "Little Joys",
  },
  {
    id: 6,
    image: photo06,
    texture: photo06,
    title: "My Favorite Person",
    message:
      "Từ lúc có em, thế giới của anh có thêm thật nhiều sắc màu ấm áp và những cái nắm tay thật chặt.",
    tag: "Always You",
  },
  {
    id: 7,
    image: photo07,
    texture: photo07,
    title: "Góc Nhỏ Của Hai Ta",
    message:
      "Dù nhìn từ góc độ nào trong vũ trụ này, anh vẫn luôn thấy em là người đáng yêu nhất trần đời.",
    tag: "Every Angle",
  },
  {
    id: 8,
    image: photo08,
    texture: photo08,
    title: "Mãi Bên Nhau, Yến My Nhé",
    message:
      "Không hứa những điều xa xôi, chỉ hứa mỗi ngày trôi qua đều thương em nhiều hơn ngày hôm qua — Forever & Always.",
    tag: "Forever & Always",
  },
];

/**
 * Các cụm chữ neon phát sáng quay quanh đĩa thiên hà (song ngữ Việt - Anh tinh tế).
 */
export const ORBIT_PHRASES = {
  innerRing: [
    "TRỊNH YẾN MY ♥",
    "MY UNIVERSE",
    "MÃI BÊN NHAU ∞",
    "EM LÀ ĐIỀU KỲ DIỆU",
    "MY EVERYTHING",
    "THƯƠNG EM RẤT NHIỀU",
  ],
  outerRing: [
    "FOREVER & ALWAYS",
    "BÌNH YÊN CỦA ANH",
    "ENDLESS LOVE ∞",
    "YÊU EM MỖI NGÀY",
    "SOULMATE ♥",
    "VŨ TRỤ CỦA HAI TA",
    "YOU ARE MY MAGIC",
    "CÙNG EM ĐI KHẮP THẾ GIAN",
  ],
};
