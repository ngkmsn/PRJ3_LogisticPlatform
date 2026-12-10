# HUSTgo Mobile Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Restyle the Expo mobile app (customer and driver) into a Vietnamese-language, branded product, HUSTgo. Also make the driver's history and stats come from the assignment history, so a reassigned failure is not lost.

**Architecture:**
- A token file and a rewritten component kit replace `src/components/ui.tsx`. Every screen is rebuilt on top of them.
- All user-facing copy and formatting lives in one Vietnamese copy module.
- One new read-only shipment-service endpoint, `my-deliveries`, serves driver history and stats.

**Tech Stack:** Expo SDK 58 (Expo Go), expo-router, TanStack Query, react-native-maps, jest. Quarkus 3.15 shipment-service with RestAssured `@QuarkusTest`.

**Spec:** `docs/superpowers/specs/2026-12-09-mobile-redesign-hustgo-design.md`

## Global Constraints

- **Brand name:** `HUSTgo`, exactly that casing.
- **Colors:**
  - Primary `#1D5BD8`.
  - Header gradient `#0B2A6B` → `#1D5BD8`.
  - Background `#F5F6F8`.
  - Cards white, radius 16–18.
- **Copy:** every user-visible string is Vietnamese. No raw codes such as `CUSTOMER_UNAVAILABLE`. Money is shown as `170.000 ₫`, date-time as `HH:mm · dd/MM`.
- **Expo Go only:** new dependencies must be Expo-Go-compatible SDK 58 packages. Allowed:
  - `expo-linear-gradient`
  - `expo-font`
  - `@expo-google-fonts/be-vietnam-pro`
  - `react-native-svg`

  Nothing else. Install with `npx expo install`.
- **No dead UI:** no "coming soon" tiles. Every button does something. If the bell feed cannot be built, remove the bell.
- **Keep every existing flow working:**
  - login, register, create order, cancel order, track
  - on/off duty
  - pickup, start transit, deliver, fail
  - location sharing, new-order alert
- **Login screens:** no "Server" field on login, register or account. The server URL lives only in the gear sheet on login.
- **Checks:** `npx tsc --noEmit`, `npx expo lint` and `npx jest` must pass after every task. Java builds use `JAVA_HOME=/Library/Java/JavaVirtualMachines/jdk-23.jdk/Contents/Home` and `mvn -o`.

## Review Focus

1. **Failed delivery that is then reassigned.** The customer timeline shows "Giao không thành công" plus the reason, then "Đang sắp xếp giao lại", then the new driver. The old driver's history and stats still count the failure. Tests: Task 1 `reassignedFailureStaysWithOldDriver`; Task 5 `buildTimeline` "failure then reassignment".
2. **Driver with several active orders.** "Làm tiếp" picks the order to do first: IN_TRANSIT before PICKED_UP before ASSIGNED, and older `assignedAt` first within a group. Test: Task 6 `pickNextOrder`.
3. **Unknown status or reason code coming from the backend.** Show a neutral Vietnamese fallback ("Không rõ"), never the raw code. Tests: Task 2 `statusLabel` and `failureReasonLabel` fallback cases.
4. **Server unreachable or HTTP 5xx.** Show a Vietnamese message, not an English one. Test: Task 2 `client.test.ts` updated expectations.
5. **Empty data (a new customer or a new driver).** Every list shows an empty state with a working action, and stats show "—" instead of NaN. Tests: Task 6 `computeDriverStats` empty case; Task 3 `EmptyState` used in all lists (checked in Task 7's walkthrough).

---

### Task 1: `my-deliveries` endpoint (shipment-service)

**Files:**
- Create: `services/shipment-service/src/main/java/com/logistics/shipment/dto/DriverDeliveryDto.java`
- Modify: `.../repository/AssignmentHistoryRepository.java` (add a query by driver and action types)
- Modify: `.../service/AssignmentService.java` and `.../service/DefaultAssignmentService.java` (add `getDriverDeliveries`)
- Modify: `.../controller/AssignmentController.java` and `.../controller/ApiShipmentAssignmentResource.java` (add `GET /my-deliveries`, next to `/my-orders`)
- Test: `services/shipment-service/src/test/java/com/logistics/shipment/controller/DriverDeliveriesControllerTest.java`

**Interfaces:**
- Produces HTTP: `GET /api/shipments/assignments/my-deliveries?page=0&size=20&outcome=DELIVERED|FAILED`. It returns `ApiResponse<PagedResponse<DriverDeliveryDto>>`, newest `finishedAt` first. DRIVER role only; any other role gets 403.
- `DriverDeliveryDto` fields:
  - `orderId`, `orderNumber`, `deliveryAddress`
  - `outcome` (`"DELIVERED"` | `"FAILED"`)
  - `finishedAt`, `pickedUpAt` (Instant, nullable)
  - `totalAmount` (BigDecimal)
  - `failureReason`, `failureNotes` (nullable)
- `PagedResponse<DriverDeliveryDto> getDriverDeliveries(String authHeader, int page, int size, String outcome)`
- Rules:
  - **Rows:** `assignment_history` rows with `action_type` `DELIVER` or `DELIVERY_FAILED` and `new_driver_id` equal to the caller's driver profile id. Resolve the profile the same way `getDriverAssignedOrders` does (`resolveAuthenticatedDriver` + `driverClient`).
  - **`pickedUpAt`:** the latest `PICKUP` row of the same order and the same driver before that row.
  - **`orderNumber`, `deliveryAddress`, `totalAmount`:** from `assignments`, matched by `order_id`.
  - **Failure reason:** for `DELIVERY_FAILED`, split `reason` at the first `" - "` into `failureReason` (code) and `failureNotes`.

- [ ] **Step 1: Write the failing tests.**
  Copy the token setup from `DriverOrdersControllerTest` (`jwtTokenProvider.generateToken`, driver1/driver2/customer). Persist the `Assignment` and `AssignmentHistory` rows directly.
  - `deliveredOrderIsListed`: one DELIVER row for driver1. Expect `data.content[0].outcome == "DELIVERED"`, the `pickedUpAt` of the PICKUP row, and `totalAmount == 150000`.
  - `reassignedFailureStaysWithOldDriver`:
    - History: driver1 PICKUP, then driver1 `DELIVERY_FAILED` with reason `"CUSTOMER_UNAVAILABLE - Khach khong nghe may"`, then REASSIGN to driver2, then driver2 DELIVER. The assignment row now has `driverId = driver2`.
    - driver1 gets 1 row: `outcome FAILED`, `failureReason "CUSTOMER_UNAVAILABLE"`, `failureNotes "Khach khong nghe may"`.
    - driver2 gets 1 row: `outcome DELIVERED`.
  - `outcomeFilter`: `?outcome=FAILED` returns only failures.
  - `customerIsForbidden`: customer token → 403.
- [ ] **Step 2: Run and see them fail (404).**
  `JAVA_HOME=… mvn -o -q test -pl services/shipment-service -am -Dsurefire.failIfNoSpecifiedTests=false -Dtest=DriverDeliveriesControllerTest`
- [ ] **Step 3: Implement the DTO, repository query, service method and the two resource methods.** Use the signatures and rules above. Paginate in the service over the filtered list; the row counts per driver are small.
- [ ] **Step 4: Run the test class, then the existing `DriverOrdersControllerTest` and `AssignmentHistoryControllerTest`.** All must pass.
- [ ] **Step 5: Hot-swap and check live.**
  - Run `mvn -o -q -DskipTests package -pl services/shipment-service -am`.
  - `docker cp services/shipment-service/target/quarkus-app/. logistics-shipment-service:/app/`, then `docker restart logistics-shipment-service`.
  - `curl` as `driver` must list order `be2ca3ab…` as FAILED.
- [ ] **Step 6: Commit.** Message: `feat(shipment): my-deliveries endpoint from assignment history`.

### Task 2: Theme tokens, Vietnamese copy and formatting

**Files:**
- Create: `mobile/src/theme/tokens.ts`
- Create: `mobile/src/copy/vi.ts`
- Test: `mobile/src/copy/vi.test.ts`
- Modify: `mobile/src/api/client.ts` and `mobile/src/api/client.test.ts`
- Modify: `mobile/app.json` (`expo.name: "HUSTgo"`, `slug` unchanged, Vietnamese `locationWhenInUsePermission`)
- Modify: `mobile/src/app/_layout.tsx` (load Be Vietnam Pro 400/500/600/700 with `useFonts`; fall back to system fonts if loading fails)

**Interfaces (produced):**
- `tokens.ts` exports:
  - `color = { primary: '#1D5BD8', primaryDark: '#0B2A6B', primarySoft: '#E6EEFC', bg: '#F5F6F8', card: '#FFFFFF', text: '#1A1F2B', muted: '#7A8394', border: '#ECEEF2', danger: '#E5484D', dangerSoft: '#FDECEC', success: '#22A06B', successSoft: '#E3F5EC', warning: '#9A6400', warningSoft: '#FFF4E0' }`
  - `space` (4, 8, 12, 16, 20, 24), `radius = { sm: 10, md: 14, lg: 18, pill: 999 }`
  - `font = { regular, medium, semibold, bold }`, the family names, with `undefined` as fallback
  - `shadow.card`
- `vi.ts` exports:
  - `ORDER_STATUS_LABEL: Record<OrderStatus, string>`:
    - PENDING "Đang tìm tài xế"
    - CONFIRMED "Đã xác nhận"
    - ASSIGNED "Đã có tài xế"
    - PICKED_UP "Đã lấy hàng"
    - IN_TRANSIT "Đang giao"
    - DELIVERED "Đã giao"
    - CANCELLED "Đã hủy"
  - `ASSIGNMENT_STATUS_LABEL: Record<AssignmentStatus, string>`: ASSIGNED "Chờ lấy hàng", PICKED_UP "Đã lấy hàng", IN_TRANSIT "Đang giao", DELIVERED "Đã giao", FAILED "Giao thất bại", CANCELLED "Đã hủy". Every other `AssignmentStatus` member also gets a Vietnamese label.
  - `statusLabel(status: string, kind: 'order' | 'assignment', opts?: { redelivering?: boolean }): string`. CONFIRMED with `redelivering` gives "Đang sắp xếp giao lại". An unknown status gives "Không rõ".
  - `FAILURE_REASONS: { code: string; label: string }[]`:
    - CUSTOMER_UNAVAILABLE "Khách không nghe máy / vắng nhà"
    - WRONG_ADDRESS "Sai địa chỉ"
    - CUSTOMER_REFUSED "Khách từ chối nhận"
    - DAMAGED_PACKAGE "Hàng bị hư hỏng"
  - `failureReasonLabel(code?: string | null): string`. An unknown code gives "Lý do khác"; null gives "".
  - `formatMoney(v): string` gives `"170.000 ₫"`, or `"—"` for null.
  - `formatTime(iso): string` gives `"HH:mm · dd/MM"`, or `"—"` for null.
  - `formatShortMoney(v): string` gives `"520K"` / `"1,2Tr"`, for the stats tiles.
- `client.ts` errors:
  - unreachable: `"Không kết nối được máy chủ. Kiểm tra mạng rồi thử lại."`
  - 502/503/504: `"Hệ thống đang bận, vui lòng thử lại sau ít phút."`
  - other failures without a message: `"Có lỗi xảy ra (mã <status>)."`

- [ ] **Step 1: Write `vi.test.ts`.**
  - `formatMoney(170000) === '170.000 ₫'`, `formatMoney(null) === '—'`.
  - `formatTime` of a local Date at 14:05 on 9 Dec gives `'14:05 · 09/12'`.
  - `statusLabel('CONFIRMED','order',{redelivering:true}) === 'Đang sắp xếp giao lại'`.
  - `statusLabel('WEIRD','order') === 'Không rõ'`.
  - `failureReasonLabel('WRONG_ADDRESS') === 'Sai địa chỉ'`, `failureReasonLabel('X') === 'Lý do khác'`.
  - `formatShortMoney(520000) === '520K'`, `formatShortMoney(1250000) === '1,2Tr'`.
- [ ] **Step 2: Update `client.test.ts` expectations** to the three Vietnamese messages. Run jest and confirm it fails.
- [ ] **Step 3: Implement `tokens.ts`, `vi.ts` and the `client.ts` messages.** Install the font packages and `expo-linear-gradient` and `react-native-svg` with `npx expo install`. Load fonts in `_layout.tsx`.
- [ ] **Step 4: Run `tsc`, lint and jest.** All must pass.
- [ ] **Step 5: Commit.** Message: `feat(mobile): HUSTgo tokens, Vietnamese copy and formats`.

### Task 3: Component kit

**Files:**
- Rewrite: `mobile/src/components/ui.tsx`
- Create:
  - `mobile/src/components/GradientHeader.tsx`
  - `mobile/src/components/Skeleton.tsx`
  - `mobile/src/components/EmptyState.tsx`
  - `mobile/src/components/Timeline.tsx`
  - `mobile/src/components/Sheet.tsx`
  - `mobile/src/components/ProgressBar.tsx`
  - `mobile/src/components/Avatar.tsx`
  - `mobile/src/components/Logo.tsx`
- Modify: `FilterChips.tsx`, `PagedList.tsx` (skeleton while loading, `EmptyState` for empty lists), `tabIcon.tsx`
- Test: `mobile/src/components/progress.test.ts`

**Interfaces (produced):**
- `ui.tsx` keeps every export name it has today, so screens compile between tasks: `Screen`, `Card`, `Button`, `Field`, `ErrorText`, `Muted`, `Loading`, `StatusBadge`, `Row`, `styles`, `colors`.
  - `colors` re-exports `color` from tokens.
  - `formatMoney` and `formatDateTime` re-export from `copy/vi`. `formatDateTime` becomes an alias of `formatTime`.
  - `STATUS_LABELS` is removed; its 3 importers switch to `statusLabel`.
- Prop changes and additions:
  - `Button`: new `variant: 'primary' | 'secondary' | 'danger' | 'ghost'`, `icon?: IoniconName`, and `haptic?: boolean`, defaulting to true for primary.
  - `StatusBadge`: `{ status: string; kind: 'order' | 'assignment'; redelivering?: boolean }`.
  - `Field`: adds `secure?: boolean`, which shows an eye toggle.
  - `SectionTitle`: `({ title, action?: { label, onPress } })`.
- New components:
  - `GradientHeader`: `({ children, style? })`. Gradient `primaryDark` → `primary`, includes the top safe-area inset.
  - `Skeleton`: `({ width, height, radius? })` with a pulsing opacity, plus `SkeletonList({ count })`.
  - `EmptyState`: `({ icon: IoniconName, title, message?, action?: { label, onPress } })`.
  - `Timeline`: `({ items: TimelineItem[] })`, with `TimelineItem = { key; title; detail?; time?; state: 'done' | 'current' | 'failed' | 'upcoming' }`.
  - `Sheet`: `({ visible, onClose, title, children })`, a Modal sliding up from the bottom.
  - `ProgressBar`: `({ value: number /*0..1*/ })`.
  - `Avatar`: `({ name: string, size? })`, showing the initials.
  - `Logo`: `({ size?: 'sm' | 'lg', tone?: 'light' | 'dark' })`, the "H" tile plus the "HUSTgo" wordmark.
- `progress.ts` (in components): `orderProgress(status: OrderStatus): number`:
  - PENDING 0.15, CONFIRMED 0.25, ASSIGNED 0.4, PICKED_UP 0.6, IN_TRANSIT 0.8, DELIVERED 1, CANCELLED 0.

- [ ] **Step 1: Write `progress.test.ts`** covering those values.
- [ ] **Step 2: Run it and see it fail.**
- [ ] **Step 3: Implement the kit.**
  - Cards: white, radius 18, `shadow.card`, no border.
  - Primary button: height 50, radius 14.
  - Haptics through the existing `expo-haptics`.
- [ ] **Step 4: Run `tsc`, lint and jest.** The app must still open in Expo Go with the old screens on the new kit.
- [ ] **Step 5: Commit.** Message: `feat(mobile): HUSTgo component kit`.

### Task 4: Brand entry: splash, login, register, server sheet, desktop rename

**Files:**
- Create: `mobile/src/components/BrandSplash.tsx`, `mobile/src/features/ServerSettingsSheet.tsx`
- Modify: `mobile/src/app/_layout.tsx` (show `BrandSplash` until the auth session is ready, at least 600 ms), `mobile/src/app/login.tsx`, `mobile/src/app/register.tsx`
- Modify: `mobile/assets/icon.png`, `splash-icon.png`, `android-icon-foreground.png` (the "H" tile on `#1D5BD8`), `app.json` (splash backgroundColor `#0B2A6B`, adaptive icon backgroundColor `#1D5BD8`)
- Modify: `fe_dispatcher/src/auth/LoginPage.tsx`, `fe_dispatcher/src/components/AppShell.tsx` ("RelayOps" → "HUSTgo")

**Interfaces:**
- Consumes: `Logo`, `GradientHeader`, `Field`, `Button`, `Sheet` from Task 3; `useAuth()` (`serverUrl`, `login`) as today.
- Produces: `ServerSettingsSheet({ visible, onClose, value, onSave(url: string) })`.

- [ ] **Step 1: Build the screens.**
  - **Login:**
    - Gradient top with `Logo size="lg" tone="light"`, slogan "Giao nhanh, đúng hẹn", and a gear icon top-right that opens the sheet.
    - White card with fields "Tên đăng nhập" and "Mật khẩu" (`secure`), and the button "Đăng nhập".
    - Link "Chưa có tài khoản? Đăng ký".
  - **Register:** same structure. Fields "Tên đăng nhập", "Email", "Mật khẩu"; note "Tài khoản tài xế do điều phối viên cấp."
  - **Server field:** removed from both screens. `login(username, password, server)` keeps receiving the server from the sheet's saved value.
- [ ] **Step 2: Generate the PNG icons.**
  - Prefer a small throwaway script outside the repo (Python PIL if available, otherwise `qlmanage`/`sips` from an SVG).
  - Sizes: 1024×1024 icon, 1024×1024 foreground.
  - Commit only the PNGs.
- [ ] **Step 3: Rename in `fe_dispatcher`.** Run `pnpm -s typecheck && pnpm -s test` there.
- [ ] **Step 4: Run `tsc`, lint and jest in mobile.** Log in on the phone through Expo Go. Change the server from the gear sheet and confirm login still works.
- [ ] **Step 5: Commit.** Message: `feat: HUSTgo brand entry (splash, login, register, server sheet)`.

### Task 5: Customer screens

**Files:**
- Modify:
  - `mobile/src/app/customer/(tabs)/_layout.tsx` (tabs: Trang chủ, Đơn hàng, Tài khoản)
  - `(tabs)/index.tsx`, `(tabs)/orders.tsx`, `(tabs)/account.tsx`
  - `customer/order/[id].tsx`, `customer/track/[id].tsx`, `customer/new.tsx`
  - `components/OrderCard.tsx`
- Create: `mobile/src/features/orderTimeline.ts` + test, `mobile/src/features/ActivitySheet.tsx`
- Modify: `features/rules.ts` copy (validation messages in Vietnamese) + `rules.test.ts`

**Interfaces:**
- Produces `buildTimeline(history: OrderStatusHistoryDto[], current: OrderStatus): TimelineItem[]`:
  - Each history row becomes one `done` item, oldest first: title `statusLabel(newStatus)`, time `formatTime(createdAt)`.
  - A row IN_TRANSIT → CONFIRMED is a `failed` item titled "Giao không thành công". Its detail is `failureReasonLabel(code)`, where the code is the text after `": "` in the reason, cut at the first space or `" - "`.
  - The CONFIRMED item right after it is titled "Đang sắp xếp giao lại".
  - The last item is `current` unless the order is DELIVERED or CANCELLED.
  - Then come `upcoming` items for the remaining forward steps (Đã có tài xế, Đã lấy hàng, Đang giao, Đã giao) after the current status, except when CANCELLED.
- Produces `isRedelivering(history): boolean`: true when the latest row is IN_TRANSIT → CONFIRMED (feeds `StatusBadge redelivering`).
- Rules for the home and orders screens:
  - **"Đơn đang giao" on home:** orders whose status is not DELIVERED or CANCELLED, at most 3.
  - **Driver name:** from `getOrderTracking` for orders in ASSIGNED/PICKED_UP/IN_TRANSIT (at most 3 calls, `refetchInterval` 30 s). Missing name → "Đang tìm tài xế".
  - **Orders tab chips:** Tất cả / Đang tìm tài xế (PENDING) / Đang giao (IN_TRANSIT) / Đã giao (DELIVERED) / Đã hủy (CANCELLED).
- **Bell:**
  - Opens `ActivitySheet`: the last 10 status changes across the customer's 5 most recent orders (`getOrderHistory` for each), each showing "mã đơn · nhãn · giờ".
  - If this needs more than those 5 calls or makes the home screen slow (over about 2 s on the phone), remove the bell instead (spec §6).

- [ ] **Step 1: Write `orderTimeline.test.ts`.**
  - "happy path": PENDING → ASSIGNED → PICKED_UP gives 3 done/current items plus 2 upcoming.
  - "failure then reassignment": history … IN_TRANSIT → CONFIRMED (reason `"Giao hàng thất bại, chờ điều phối lại: CUSTOMER_UNAVAILABLE - Khach khong nghe"`) → ASSIGNED, with current ASSIGNED.
    - Expect a `failed` item with detail "Khách không nghe máy / vắng nhà".
    - The next item is "Đang sắp xếp giao lại".
    - The last done item is "Đã có tài xế" (`current`).
  - "cancelled": no upcoming items.
  - `isRedelivering` true and false cases.
- [ ] **Step 2: Run it and see it fail.**
- [ ] **Step 3: Implement the helpers, then rebuild the screens** as described in spec §5.2 and §6. The "Giao đến đâu?" field on home navigates to `/customer/new` with the address prefilled (`params.address`). The create form's sticky bottom bar shows the total and "Tạo đơn".
- [ ] **Step 4: Run `tsc`, lint and jest.** On the phone as `customer`: create an order, see it on home, open the detail timeline, cancel a PENDING order, track an in-transit order, open the bell.
- [ ] **Step 5: Commit.** Message: `feat(mobile): HUSTgo customer screens`.

### Task 6: Driver screens and stats from `my-deliveries`

**Files:**
- Modify:
  - `mobile/src/app/driver/(tabs)/_layout.tsx` (tabs: Chuyến, Lịch sử, Thống kê, Tôi)
  - `(tabs)/index.tsx`, `(tabs)/history.tsx`, `(tabs)/stats.tsx`, `(tabs)/account.tsx`
  - `driver/order/[id].tsx`
  - `components/DriverOrderCard.tsx`, `components/DailyBars.tsx` (Vietnamese labels), `components/RouteMap.tsx` (Vietnamese)
  - `features/NewOrderAlert.tsx` (Vietnamese, brand colors)
  - `features/rules.ts` (`nextDriverAction` labels: "Đã lấy hàng", "Bắt đầu giao", "Đã giao")
- Modify: `mobile/src/features/driverStats.ts` + test; `mobile/src/api/endpoints.ts` + `types.ts`
- Create: `mobile/src/features/nextOrder.ts` + test, `mobile/src/components/MiniRouteMap.tsx`

**Interfaces:**
- Consumes: `GET my-deliveries` from Task 1. Add to the API layer:
  - `DriverDeliveryDto` type mirroring Task 1.
  - `listMyDeliveries(page, size, outcome?)`.
  - `listAllMyDeliveries()` (pages of 100, capped at 10 pages).
- Produces `pickNextOrder(orders: DriverOrderDto[]): { next: DriverOrderDto | null; rest: DriverOrderDto[] }`. Order: IN_TRANSIT, then PICKED_UP, then ASSIGNED; ties broken by older `assignedAt` first.
- Changes `computeDriverStats(deliveries: DriverDeliveryDto[], now?: Date): DriverStats`:
  - Same `DriverStats` shape as today.
  - Each delivery is bucketed by `finishedAt` and `outcome`.
  - Pickup-to-door times under 30 s, or with no `pickedUpAt`, are skipped.
  - `collected` sums only DELIVERED.
  - `allTime` counts all rows.
- `MiniRouteMap({ orderId })`: a non-interactive `MapView` 120 px high, with the route polyline and an "x km · y phút" chip. It reuses the `getOrderDirections` query key `['driver-directions', orderId]` from `RouteMap`. It is shown only when `showsRoute(status)`; otherwise a static card shows the pickup address.

- [ ] **Step 1: Write and update the tests.**
  - `nextOrder.test.ts`: the mixed-status ordering, the tie on `assignedAt`, and an empty list giving `{ next: null, rest: [] }`.
  - `driverStats.test.ts`: move the fixtures to `DriverDeliveryDto`, then add:
    - "reassigned failure still counts": a FAILED row gives `week.failed === 1` and `successRate` 0.5 with one delivered.
    - "seeded instant pickup ignored": `pickedUpAt === finishedAt` is excluded from `avgDeliveryMinutes`.
    - "empty": `successRate` and `avgDeliveryMinutes` are null.
- [ ] **Step 2: Run them and see them fail.**
- [ ] **Step 3: Implement the helpers and API functions.** Then rebuild the screens per spec §5.3 and §6:
  - **Header:** "Chào <fullName>", the "Đang nhận đơn"/"Đang nghỉ" switch, and 3 tiles from `computeDriverStats(...).today` (delivered, `formatShortMoney(collected)`, success rate or "—").
  - **"Làm tiếp":** the `next` card with `MiniRouteMap` and the buttons Gọi / Dẫn đường (`mapsUrl(navigationTarget)`) / the `nextDriverAction` label, then the `rest` as compact cards.
  - **History:** uses `listMyDeliveries` through `PagedList`, with chips Tất cả/Đã giao/Thất bại.
  - **Failure-reason picker:** moves into `Sheet`.
  - **Primary action on order detail:** sticky at the bottom.
- [ ] **Step 4: Run `tsc`, lint and jest.** On the phone as `driver`:
  - toggle duty
  - the new-order alert
  - pickup → transit → deliver on order `ORD-…2096FA`
  - fail one order with a reason
  - history shows both results; the stats header and Thống kê tab agree
- [ ] **Step 5: Commit.** Message: `feat(mobile): HUSTgo driver screens; stats and history from my-deliveries`.

### Task 7: Finish: copy sweep, walkthrough, PR

**Files:** any screen with stray English; `docs/screenshots/mobile/*.png`

- [ ] **Step 1: Copy sweep.**
  - Run `grep -rnE "['\">][A-Z][a-z]+ [a-z]+" mobile/src --include=*.tsx | grep -v test` and review every hit.
  - Translate any user-visible English. Code identifiers, `HUSTgo` and proper nouns stay.
  - Expected: no user-visible English remains.
- [ ] **Step 2: Full checks.**
  - mobile: `npx tsc --noEmit && npx expo lint && npx jest`
  - Java: `mvn -o -q test -pl services/shipment-service -am`, run in the background since it is long
  - `fe_dispatcher`: `pnpm -s typecheck && pnpm -s test`
- [ ] **Step 3: Phone walkthrough of both roles** covering every flow in Global Constraints. Ask the user for screenshots of these screens:
  - login
  - customer home, order detail timeline, create order
  - driver Chuyến, order detail with map, history, Thống kê

  Save them under `docs/screenshots/mobile/`.
- [ ] **Step 4: Commit, push as ngkmsn and open a PR to `main`** with the screenshots in the body.
