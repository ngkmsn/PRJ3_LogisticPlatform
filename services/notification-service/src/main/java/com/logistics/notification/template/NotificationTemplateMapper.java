package com.logistics.notification.template;

import com.fasterxml.jackson.databind.JsonNode;
import com.logistics.notification.client.NotificationPlatformRequest;
import jakarta.enterprise.context.ApplicationScoped;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@ApplicationScoped
public class NotificationTemplateMapper {

    private static final Logger log = LoggerFactory.getLogger(NotificationTemplateMapper.class);

    public static final String EVENT_TYPE_ORDER_DELIVERED = "ORDER_DELIVERED";
    public static final String EVENT_TYPE_ORDER_FAILED = "ORDER_FAILED";
    public static final String EVENT_TYPE_DRIVER_ASSIGNED = "DRIVER_ASSIGNED";
    public static final String EVENT_TYPE_DRIVER_REASSIGNED = "DRIVER_REASSIGNED";
    public static final String EVENT_TYPE_ORDER_PICKED_UP = "ORDER_PICKED_UP";
    public static final String EVENT_TYPE_ORDER_IN_TRANSIT = "ORDER_IN_TRANSIT";
    public static final String EVENT_TYPE_ORDER_CANCELLED = "ORDER_CANCELLED";

    @org.eclipse.microprofile.config.inject.ConfigProperty(name = "notification.platform.preferred-channel", defaultValue = "PUSH")
    String preferredChannel = "PUSH";

    public NotificationTemplateMapper() {
    }

    public NotificationTemplateMapper(String preferredChannel) {
        this.preferredChannel = preferredChannel;
    }

    public NotificationPlatformRequest mapEventToPlatformRequest(String eventType, String aggregateId, JsonNode payload) {
        if (eventType == null || payload == null) {
            return null;
        }

        String orderNumber = payload.hasNonNull("orderNumber") ? payload.get("orderNumber").asText() : aggregateId;
        String customerId = payload.hasNonNull("customerId") ? payload.get("customerId").asText() : "customer";
        String recipientName = payload.hasNonNull("recipientName") ? payload.get("recipientName").asText() : "Quý khách";
        String recipientPhone = payload.hasNonNull("recipientPhone") ? payload.get("recipientPhone").asText() : "";
        String deliveryAddress = payload.hasNonNull("deliveryAddress") ? payload.get("deliveryAddress").asText() : "";
        // Customers see the driver's name when the event carries one, never the internal user id.
        String driverId = payload.hasNonNull("driverName") && !payload.get("driverName").asText().isBlank()
                ? payload.get("driverName").asText().trim() : "";

        // Channel & Recipient determination:
        // Notification Platform uses Firebase FCM for channel 'PUSH' targeting userId (customerId/driverId)
        // or Fallbacks to SMS/EMAIL
        String channel;
        String recipient;

        if ("PUSH".equalsIgnoreCase(preferredChannel)) {
            channel = "PUSH";
            recipient = (customerId != null && !customerId.isBlank()) ? customerId.trim() : recipientPhone.trim();
        } else if ("SMS".equalsIgnoreCase(preferredChannel) && !recipientPhone.isBlank()) {
            channel = "SMS";
            recipient = recipientPhone.trim();
        } else if ("EMAIL".equalsIgnoreCase(preferredChannel)) {
            channel = "EMAIL";
            recipient = customerId.trim();
        } else {
            // Default fallback
            recipient = (!recipientPhone.isBlank()) ? recipientPhone.trim() : customerId.trim();
            channel = (!recipientPhone.isBlank()) ? "SMS" : "EMAIL";
        }

        String subject;
        String content;
        String priority;

        switch (eventType) {
            case EVENT_TYPE_ORDER_DELIVERED:
                subject = "Đơn hàng " + orderNumber + " đã được giao thành công";
                content = String.format("Chào %s, đơn hàng %s đã được %s giao thành công đến địa chỉ %s. Cảm ơn quý khách!",
                        recipientName, orderNumber, driverLabel(driverId), deliveryAddress);
                priority = "NORMAL";
                break;

            case EVENT_TYPE_ORDER_FAILED:
                String failureReason = payload.hasNonNull("failureReason") ? payload.get("failureReason").asText() : "Không xác định";
                subject = "Thông báo giao hàng không thành công - Đơn hàng " + orderNumber;
                content = String.format("Chào %s, đơn hàng %s chưa thể giao thành công do: %s. Bộ phận CSKH sẽ sớm liên hệ hỗ trợ quý khách.",
                        recipientName, orderNumber, failureReason);
                priority = "HIGH";
                break;

            case EVENT_TYPE_DRIVER_ASSIGNED:
                subject = "Tài xế đã nhận giao đơn hàng " + orderNumber;
                content = String.format("Chào %s, %s đã nhận giao đơn hàng %s của quý khách.",
                        recipientName, driverLabel(driverId), orderNumber);
                priority = "NORMAL";
                break;

            case EVENT_TYPE_ORDER_PICKED_UP:
                subject = "Đơn hàng " + orderNumber + " đã được lấy";
                content = String.format("Chào %s, đơn hàng %s đã được %s lấy và đang được xử lý.",
                        recipientName, orderNumber, driverLabel(driverId));
                priority = "NORMAL";
                break;

            case EVENT_TYPE_ORDER_IN_TRANSIT:
                subject = "Đơn hàng " + orderNumber + " đang trên đường giao";
                content = String.format("Chào %s, %s đang trên đường giao đơn hàng %s tới địa chỉ: %s.",
                        recipientName, driverLabel(driverId), orderNumber, deliveryAddress);
                priority = "NORMAL";
                break;

            case EVENT_TYPE_DRIVER_REASSIGNED:
                String newDriverId = payload.hasNonNull("newDriverName") ? payload.get("newDriverName").asText().trim() : "";
                subject = "Cập nhật tài xế cho đơn hàng " + orderNumber;
                content = String.format("Chào %s, đơn hàng %s đã được chuyển giao cho %s.",
                        recipientName, orderNumber, newDriverId.isBlank() ? "tài xế mới" : "tài xế mới " + newDriverId);
                priority = "NORMAL";
                break;

            case EVENT_TYPE_ORDER_CANCELLED:
                String cancelReason = payload.hasNonNull("reason") ? payload.get("reason").asText() : "Khách hàng yêu cầu hủy";
                subject = "Đơn hàng " + orderNumber + " đã được hủy";
                content = String.format("Chào %s, đơn hàng %s đã được hủy thành công. Lý do: %s.",
                        recipientName, orderNumber, cancelReason);
                priority = "HIGH";
                break;

            default:
                log.info("Ignoring eventType '{}' as it does not require direct customer notification", eventType);
                return null;
        }

        return new NotificationPlatformRequest(recipient, channel, subject, content, priority);
    }

    /** "tài xế Nguyễn Văn B" when the name is known, otherwise just "tài xế". */
    private static String driverLabel(String driverName) {
        return driverName == null || driverName.isBlank() ? "tài xế" : "tài xế " + driverName;
    }
}
