package com.logistics.notification.consumer;

import com.logistics.notification.entity.Notification;
import com.logistics.notification.repository.InboxEventRepository;
import com.logistics.notification.repository.NotificationRepository;
import io.quarkus.mailer.Mail;
import io.quarkus.mailer.MockMailbox;
import io.quarkus.test.junit.QuarkusTest;
import io.quarkus.test.junit.QuarkusTestProfile;
import io.quarkus.test.junit.TestProfile;
import jakarta.inject.Inject;
import jakarta.transaction.Transactional;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;

/** With delivery mode EMAIL, a shipment event becomes an email to the customer's account address. */
@QuarkusTest
@TestProfile(EmailNotificationFlowTest.EmailMode.class)
class EmailNotificationFlowTest {

    public static class EmailMode implements QuarkusTestProfile {
        @Override
        public Map<String, String> getConfigOverrides() {
            return Map.of("notification.delivery.mode", "EMAIL");
        }
    }

    @Inject
    ShipmentNotificationConsumer consumer;

    @Inject
    MockMailbox mailbox;

    @Inject
    NotificationRepository notificationRepository;

    @Inject
    InboxEventRepository inboxEventRepository;

    @BeforeEach
    @Transactional
    void setUp() {
        mailbox.clear();
        notificationRepository.deleteAll();
        inboxEventRepository.deleteAll();
        consumer.setBackpressureController(null);
    }

    private String deliveredEvent(String eventId, String customerId) {
        return "{\"eventId\":\"" + eventId + "\",\"eventType\":\"ORDER_DELIVERED\",\"aggregateId\":\"ord-mail-1\","
                + "\"payload\":{\"orderId\":\"ord-mail-1\",\"orderNumber\":\"ORD-MAIL-1\",\"customerId\":\"" + customerId + "\","
                + "\"recipientName\":\"Nguyen Van An\",\"recipientPhone\":\"0912345678\","
                + "\"deliveryAddress\":\"12 Hàng Bài, Hoàn Kiếm\",\"status\":\"DELIVERED\"}}";
    }

    @Test
    @DisplayName("ORDER_DELIVERED is emailed to the customer and recorded as SENT on channel EMAIL")
    void deliveredOrderIsEmailed() {
        String eventId = "evt-mail-" + UUID.randomUUID();

        Notification result = consumer.processEvent(deliveredEvent(eventId, "cust-email-1"));

        List<Mail> sent = mailbox.getMailsSentTo("customer@logistics.com");
        assertThat(sent).hasSize(1);
        assertThat(sent.get(0).getSubject()).contains("ORD-MAIL-1");
        assertThat(sent.get(0).getText()).contains("Nguyen Van An");

        assertThat(result.getStatus()).isEqualTo("SENT");
        assertThat(result.getChannel()).isEqualTo("EMAIL");
        assertThat(result.getRecipient()).isEqualTo("customer@logistics.com");
    }

    @Test
    @DisplayName("A customer without an email gets no mail and a FAILED notification kept for retry")
    void unknownCustomerIsKeptForRetry() {
        String eventId = "evt-mail-" + UUID.randomUUID();

        Notification result = consumer.processEvent(deliveredEvent(eventId, "cust-without-email"));

        assertThat(mailbox.getTotalMessagesSent()).isZero();
        assertThat(result.getStatus()).isEqualTo("FAILED");
        assertThat(result.getErrorMessage()).contains("No email address");
    }
}
