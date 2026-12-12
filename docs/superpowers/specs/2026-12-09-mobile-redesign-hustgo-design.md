# Thiết kế lại app mobile: HUSTgo

Ngày: 2026-12-09 · Phạm vi: `mobile/` (Expo SDK 58, khách hàng và tài xế), thêm một phần nhỏ ở `services/shipment-service` và `fe_dispatcher`.

## 1. Mục đích và lý do

App mobile chạy được nhưng trông như đồ án trường học. Người xem chính là **hội đồng chấm đồ án**. Mục tiêu là khi họ cầm điện thoại, app trông và cảm giác như một sản phẩm giao hàng thật, gọn gàng và chuyên nghiệp, theo tinh thần **Grab / Giao Hàng Nhanh**. App không cần đủ chức năng như sản phẩm thật, nhưng **không được lộ dấu hiệu demo**.

Những dấu hiệu demo hiện tại (sẽ bị loại bỏ):

- Màn đăng nhập có ô **"Server"** (`http://localhost:8080`).
- Giao diện tiếng Anh trong khi dữ liệu là tiếng Việt; có chỗ hiện mã thô như `CUSTOMER_UNAVAILABLE`.
- Tên "Logistics Mobile" / "RelayOps", icon và màn khởi động mặc định của Expo.
- Giao diện thô: thẻ trắng, nút xanh, ô đếm số; không có khung xương khi tải, màn rỗng hay chuyển động.

## 2. Mục tiêu, không làm, và điều phải tránh

**Mục tiêu**

1. Nhận diện thương hiệu riêng: tên **HUSTgo**, màu xanh dương đậm, logo chữ, icon và màn khởi động.
2. Toàn bộ giao diện bằng **tiếng Việt**, kể cả lý do thất bại, trạng thái và thông báo lỗi.
3. Bố cục chuẩn app giao hàng cho cả hai vai trò (mục 5).
4. Các chi tiết của app thật: khung xương khi tải, màn rỗng có minh họa, rung nhẹ khi xác nhận, chuyển cảnh mượt, kéo để làm mới, định dạng tiền và giờ kiểu Việt Nam.
5. Số liệu thống kê của tài xế **đúng**, kể cả khi đơn thất bại được giao lại cho tài xế khác (mục 7).

**Không làm (lần này)**

- Không thêm dịch vụ mới (đặt xe, đồ ăn). Tên được chọn để sau này mở rộng được, nhưng app chỉ có giao hàng.
- Không thêm điểm lấy hàng do khách nhập: backend luôn lấy hàng ở kho cố định.
- Không làm chế độ tối, không làm đa ngôn ngữ.
- Không đổi luồng nghiệp vụ hay API, trừ endpoint thống kê ở mục 7.

**Điều phải tránh (làm vậy là thất bại dù code chạy được)**

- **Trông như nhái Grab hay GHN**: không dùng màu xanh lá của Grab, cam của GHN, hay logo, hình minh họa của họ.
- **Ô hoặc nút bấm vào không làm gì**, ví dụ "Đặt xe – sắp ra mắt". Hội đồng bấm thử sẽ thấy ngay là demo.
- **Còn sót chữ tiếng Anh** hoặc mã kỹ thuật ở bất kỳ màn nào người dùng nhìn thấy.
- **Làm hỏng luồng đang chạy**: đăng nhập, tạo đơn, hủy đơn, theo dõi đơn, bật/tắt nhận đơn, lấy hàng, giao, thất bại, chia sẻ vị trí, cảnh báo đơn mới.

## 3. Ràng buộc

- **Demo bằng Expo Go** trên điện thoại thật, nối Wi-Fi tới backend trên laptop. Mọi thứ phải chạy trong Expo Go, không cần build native.
  - Hệ quả: **icon app và màn khởi động native không hiện trong Expo Go**, vì Expo Go dùng icon của chính nó. Vẫn cập nhật `app.json` và ảnh trong `assets/` cho bản build sau này, nhưng phải có thêm **màn khởi động bằng JS** (logo HUSTgo trên nền xanh, hiện khi app đang khôi phục phiên đăng nhập) để hội đồng thấy thương hiệu ngay khi mở app.
- **Laptop yếu** (8 GB RAM, thường quá tải). Không thêm thư viện nặng; giữ Metro nhẹ.
- Giữ nguyên các test hiện có (jest, `tsc --noEmit`, `expo lint`) và thêm test cho logic mới.
- Bản đồ: `react-native-maps` (Apple Maps trên iOS, Google trên Android), tuyến đường OSRM, địa chỉ Nominatim, tất cả miễn phí, không cần key. Giữ nguyên.

## 4. Các cách triển khai đã cân nhắc

| Cách | Đánh đổi | Kết luận |
|---|---|---|
| **1. Tự xây bộ giao diện trên StyleSheet hiện có** (token + khoảng 15 thành phần), làm lại từng màn | Kiểm soát hoàn toàn để giống mockup; không rủi ro tương thích SDK 58; phải tự viết nhiều thành phần hơn | **Chọn** |
| 2. Thư viện giao diện (React Native Paper, gluestack, Tamagui) | Có sẵn thành phần; Paper ra kiểu Material trông như "app mẫu"; Tamagui/gluestack cài đặt nặng, rủi ro với Expo Go trên SDK mới | Loại |
| 3. NativeWind (Tailwind) | Nhanh nếu quen Tailwind; phải đổi cấu hình Babel/Metro, sửa style mọi file, cũng rủi ro SDK 58 | Loại |

Người dùng để tôi quyết phần kỹ thuật; cách 1 là quyết định của tôi.

Tiếng Việt viết thẳng trong code, không dùng thư viện i18n, vì app chỉ có một ngôn ngữ (quyết định của tôi).

## 5. Thiết kế đã thống nhất với người dùng

Mockup tham chiếu (lưu trong `.superpowers/brainstorm/79372-1796830627/content/`, không commit): `visual-direction.html` (phương án A), `brand-name-v4.html`, `driver-home-v2.html`.

### 5.1 Thương hiệu

- **Tên:** `HUSTgo` (HUST + go), viết đúng chữ hoa và thường như vậy. Sau này mở rộng thành HUSTgo Express / Ride / Food; hiện chỉ dùng "HUSTgo".
- **Màu:** phương án A, xanh dương đậm.
  - Chính: `#1D5BD8`.
  - Phần đầu màn hình chuyển dần từ `#0B2A6B` sang `#1D5BD8`.
  - Nền `#F5F6F8`, thẻ trắng bo góc lớn (16–18), bóng rất nhẹ, ít viền.
- **Logo:** chữ "HUSTgo" đậm, màu trắng trên nền xanh; ô vuông bo góc chứa chữ "H" làm biểu tượng (icon app).
- **Đổi tên app desktop** (`fe_dispatcher`: màn đăng nhập và thanh bên) từ "RelayOps" thành "HUSTgo" để đồng bộ. Đây là đề xuất của tôi, người dùng chưa phản đối.

### 5.2 Khách hàng: màn chính (đã duyệt, theo mockup A)

- Phần đầu màu xanh: "Xin chào 👋" và tên người dùng, nút chuông bên phải (xem mục 6 về nút chuông).
- **Thẻ "Gửi hàng ngay" nổi** đè lên mép dưới phần đầu. Chỉ có ô **"Giao đến đâu?"** và nút "Tạo đơn giao hàng"; bấm vào thì mở form tạo đơn.
  - Mockup có dòng điểm lấy hàng; dòng này **bỏ đi** vì backend không cho chọn điểm lấy (đã báo người dùng).
- **"Đơn đang giao"** (có link "Xem tất cả" sang tab Đơn hàng). Mỗi thẻ gồm:
  - Mã đơn và nhãn trạng thái.
  - "→ địa chỉ giao".
  - Thanh tiến độ theo trạng thái.
  - Tên tài xế khi đã có.
- Thanh tab: **Trang chủ · Đơn hàng · Tài khoản**.

### 5.3 Tài xế: màn "Chuyến" (đã duyệt, theo `driver-home-v2.html`)

- Phần đầu màu xanh:
  - "Chào <họ tên>".
  - Trạng thái "Đang nhận đơn" / "Đang nghỉ" kèm công tắc.
  - 3 số liệu hôm nay: **số đơn đã giao, tiền thu hộ, tỷ lệ thành công**.
- **"Làm tiếp"**: đơn cần làm ngay nằm trên cùng, thẻ lớn gồm:
  - Bản đồ thu nhỏ với tuyến đường; ô "x km · y phút".
  - Mã đơn, số tiền thu hộ, nhãn trạng thái, địa chỉ cần đến (điểm lấy nếu chưa lấy hàng, địa chỉ giao nếu đã lấy).
  - 3 nút: **Gọi · Dẫn đường · <hành động kế tiếp>** ("Đã lấy hàng", "Bắt đầu giao", "Đã giao").
- Các đơn còn lại xếp bên dưới thành thẻ gọn.
- Chi tiết đơn vẫn có bản đồ lớn và chỉ đường từng bước (đã làm ở commit `328a4ae`).
- Thanh tab: **Chuyến · Lịch sử · Thống kê · Tôi**.
  - Mockup ghi tab thứ ba là "Thu nhập". Tôi đổi thành **"Thống kê"** vì hệ thống không có dữ liệu thu nhập của tài xế (cước, hoa hồng). Gọi là "Thu nhập" mà hiện tiền thu hộ sẽ gây hiểu sai. Đây là quyết định của tôi.

### 5.4 Ngôn ngữ

Toàn bộ chữ trên giao diện bằng tiếng Việt, gồm:
- Nhãn trạng thái đơn và chuyến.
- Lý do thất bại: `CUSTOMER_UNAVAILABLE` hiển thị thành "Khách không nghe máy / vắng nhà".
- Thông báo lỗi từ `client.ts`.
- Hộp thoại xác nhận, quyền vị trí (`app.json` → `locationWhenInUsePermission`).

Tiền hiển thị `170.000 ₫`; ngày giờ `HH:mm · dd/MM`.

### 5.5 Ô "Server"

Bỏ khỏi màn đăng nhập, đăng ký và tài khoản. Thay bằng **nút bánh răng nhỏ ở góc màn đăng nhập**, mở một tấm trượt "Cài đặt máy chủ". Giá trị mặc định lấy từ `EXPO_PUBLIC_API_BASE_URL`, như hiện nay. Khi demo vẫn đổi được IP mà người xem không thấy ô này.

## 6. Các màn còn lại (quyết định của tôi, theo cùng ngôn ngữ thiết kế)

- **Màn khởi động JS:** nền xanh đậm, logo HUSTgo giữa màn, hiện tới khi phiên đăng nhập được khôi phục (tối thiểu khoảng 600 ms để không nháy).
- **Đăng nhập:**
  - Phần đầu xanh có logo và slogan "Giao nhanh, đúng hẹn".
  - Thẻ trắng: ô "Tên đăng nhập", "Mật khẩu" (có nút hiện/ẩn), nút "Đăng nhập".
  - Link "Chưa có tài khoản? Đăng ký".
  - Nút bánh răng ở góc.
- **Đăng ký:** cùng kiểu với đăng nhập; ghi chú "Tài khoản tài xế do điều phối viên cấp".
- **Khách – tab Đơn hàng:** thanh lọc dạng chip (Tất cả, Đang tìm tài xế, Đang giao, Đã giao, Đã hủy), danh sách thẻ đơn, cuộn vô hạn, khung xương khi tải, màn rỗng có minh họa kèm nút "Tạo đơn đầu tiên".
- **Khách – chi tiết đơn:**
  - Đầu trang: mã đơn và trạng thái lớn.
  - **Dòng thời gian trạng thái** dọc, dựng từ `getOrderHistory` **theo đúng các sự kiện đã xảy ra**, không theo một danh sách bước cố định. Lý do: khi giao thất bại, order-service chuyển đơn từ IN_TRANSIT **ngược về CONFIRMED** (lý do "Giao hàng thất bại, chờ điều phối lại: …"), rồi về ASSIGNED khi có tài xế mới. Dòng thời gian phải hiện cả lần thất bại đó, kèm lý do tiếng Việt, rồi tiếp tục. Các bước chưa tới hiện mờ ở cuối.
  - Nhãn trạng thái `CONFIRMED`: "Đang sắp xếp giao lại" khi lịch sử có lần thất bại, và "Đã xác nhận" trong trường hợp khác.
  - Thanh tiến độ ở thẻ đơn trên màn chính theo **trạng thái hiện tại**, nên được phép lùi lại sau khi giao thất bại. Nút "Theo dõi tài xế" chỉ hiện khi đơn đang ở trạng thái đã lấy hàng hoặc đang giao.
  - Thẻ người nhận, thẻ hàng hóa và tổng tiền.
  - Nút "Theo dõi tài xế" khi đơn đang giao; nút "Hủy đơn" dạng chữ đỏ ở cuối khi còn hủy được.
- **Khách – theo dõi tài xế:** bản đồ toàn màn, tấm trượt dưới có tên tài xế, trạng thái, "cập nhật x phút trước" và cảnh báo khi vị trí cũ.
- **Khách – tạo đơn:**
  - Form chia nhóm: "Người nhận" (tên, số điện thoại, địa chỉ), "Hàng hóa" (tên, số lượng, đơn giá), "Ghi chú".
  - Ô tóm tắt tổng tiền; nút "Tạo đơn" dính đáy màn.
  - Thành công thì chuyển sang chi tiết đơn.
- **Tài khoản (khách và tài xế):**
  - Phần đầu có ảnh đại diện chữ cái đầu, tên, vai trò.
  - Nhóm thông tin; với tài xế thêm nhóm "Phương tiện" (loại xe, biển số).
  - Nút "Đăng xuất".
  - Dòng "HUSTgo phiên bản 1.0.0" ở cuối.
- **Tài xế – Lịch sử:** danh sách **các lần giao đã kết thúc** của tài xế, lấy từ endpoint `my-deliveries` (mục 7), không phải `my-orders`.
  - Lý do: khi đơn thất bại được giao lại, `my-orders` của tài xế cũ không còn đơn đó. Lịch sử dùng `my-orders` thì sẽ lệch với tab Thống kê. Đây là quyết định của tôi.
  - Chip lọc: **Tất cả · Đã giao · Thất bại**. Đơn đang làm đã có ở tab Chuyến nên không lặp lại ở đây.
  - Mỗi thẻ: mã đơn, địa chỉ giao, giờ kết thúc, số tiền, kèm lý do thất bại bằng tiếng Việt nếu có. Bấm vào thì mở chi tiết đơn chỉ khi đơn vẫn còn thuộc tài xế này.
  - Đơn bị khách hủy không có trong lịch sử.
- **Tài xế – Thống kê:** giữ cấu trúc màn hiện có (ô số liệu hôm nay, 7 ngày, biểu đồ cột giao được/thất bại, tổng) nhưng theo giao diện mới. Dữ liệu theo mục 7.
- **Tài xế – chi tiết đơn:** giao diện mới cho màn đã có. Nút hành động chính dính đáy. Chọn lý do thất bại trong một tấm trượt dưới, có 4 lý do tiếng Việt.
- **Cảnh báo đơn mới** (`NewOrderAlert`): banner trượt xuống từ trên, theo màu thương hiệu, chữ tiếng Việt.
- **Nút chuông** ở màn chính của khách: mở danh sách các thay đổi trạng thái gần đây của đơn mình, lấy từ lịch sử trạng thái các đơn gần nhất. Nút này không được để trống chức năng (xem "điều phải tránh"). Nếu việc này phình to, **bỏ hẳn nút chuông** thay vì để một nút vô dụng.

## 7. Sửa số liệu thống kê tài xế

**Vấn đề (đã kiểm chứng trong DB):** mỗi đơn có một bản ghi `assignments`. Khi dispatcher giao lại một đơn thất bại, bản ghi đó chuyển sang tài xế mới và xóa `failed_at`, nên tài xế cũ mất lần thất bại. Ví dụ đơn `be2ca3ab`: `driver` thất bại lúc 12:25, sau đó được giao lại cho Le Thi Ba. Kết quả là `driver` hiện tỷ lệ 100% thay vì 50%. Ngoài ra, dữ liệu mẫu ghi lấy hàng và giao cùng một giây, kéo thời gian "lấy hàng → giao" về 0.

**Giải pháp:**

- **Endpoint mới** trong shipment-service: `GET /api/shipments/assignments/my-deliveries`, chỉ vai trò DRIVER.
  - Tài xế được xác định qua profile id, dùng `AssignedDriverCheck` hoặc cách tương đương.
  - Dữ liệu dựng từ `assignment_history`: các dòng `DELIVER` và `DELIVERY_FAILED` có `new_driver_id` là tài xế này.
  - Mỗi dòng trả về: `orderId`, `orderNumber`, `deliveryAddress`, `outcome` (`DELIVERED` / `FAILED`), `finishedAt`, `pickedUpAt` (dòng `PICKUP` gần nhất của cùng tài xế, cùng đơn, trước `finishedAt`), `totalAmount` (từ `assignments`), `failureReason`, `failureNotes`.
    - Với lần thất bại, cột `reason` của lịch sử có dạng `"CODE - ghi chú"` (dựng trong `DefaultAssignmentService`). Endpoint tách thành `failureReason` (mã) và `failureNotes`; app ánh xạ mã sang tiếng Việt.
  - Phân trang theo kiểu `Paged` hiện có (`page`, `size`, mới nhất trước), thêm tham số lọc tùy chọn `outcome`. Tab Thống kê lấy hết các trang (giới hạn 1.000 dòng) như hiện nay; tab Lịch sử dùng cuộn vô hạn.
  - Có test, gồm trường hợp đơn thất bại rồi được giao lại cho tài xế khác: tài xế cũ vẫn thấy lần thất bại, tài xế mới thấy lần giao của mình.
- **App:** `computeDriverStats` dùng dữ liệu này thay cho danh sách đơn hiện tại; chia ngày theo giờ địa phương của điện thoại như cũ.
- **Thời gian "lấy hàng → giao":** bỏ qua các lần dưới 30 giây (dữ liệu mẫu), và các lần thiếu `pickedUpAt`.
- **Tiền thu hộ:** chỉ cộng đơn giao thành công. Hệ thống chưa có hình thức trả trước, nên coi mọi đơn là thu tiền khi giao (COD).

## 8. Phần để người xây dựng tự quyết

- Bộ thành phần cụ thể, cách chia file và tên. Gợi ý: `src/theme/` cho token, `src/components/` cho thành phần.
- Hình minh họa màn rỗng: vẽ bằng `react-native-svg` nếu có sẵn trong Expo Go, hoặc ghép từ icon Ionicons; không dùng hình của Grab hay GHN.
- Font Be Vietnam Pro: nạp qua `@expo-google-fonts/be-vietnam-pro` và `expo-font`. Nếu không chạy được trong Expo Go thì dùng font hệ thống.
- Cách lấy tên tài xế cho thẻ đơn của khách: dùng `getOrderTracking` cho các đơn đang giao, giới hạn số lần gọi.
- Thứ tự "Làm tiếp" khi tài xế có nhiều đơn: ưu tiên đơn đang giao, rồi đơn đã lấy hàng, rồi đơn chờ lấy; trong cùng nhóm thì đơn được gán sớm hơn lên trước.

## 9. Kiểm tra hoàn thành

- `npx tsc --noEmit`, `npx expo lint` và `npx jest` sạch; có test mới cho phần định dạng, sắp xếp "Làm tiếp", ánh xạ trạng thái và lý do sang tiếng Việt, và `computeDriverStats` với dữ liệu mới.
- Test Java cho endpoint `my-deliveries`, gồm trường hợp đơn bị giao lại.
- Chạy trên điện thoại qua Expo Go cả hai vai trò, đi hết các luồng ở mục 2. Chụp màn hình các màn chính để đưa vào PR.
- Tìm toàn bộ chuỗi hiển thị còn tiếng Anh: không còn chữ tiếng Anh trên giao diện, trừ tên riêng và "HUSTgo".
